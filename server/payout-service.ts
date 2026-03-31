import { db, pool } from "./db";
import { mixOrders } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { blockchainService } from "./blockchain/index";
import { broadcastOrderUpdate } from "./websocket";
import { decrypt, decryptJsonArray } from "./encryption";
import Decimal from "decimal.js";
import { getCurrency } from "../shared/currencies";

const POLL_INTERVAL_MS = 15_000;
const MAX_PAYOUT_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 10_000;

function log(message: string): void {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [payout] ${message}`);
}

function safeDecrypt(value: string): string {
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

function decryptDestinations(packed: string): string[] {
  try {
    return decryptJsonArray(packed);
  } catch {
    return [packed];
  }
}

interface PayoutTarget {
  address: string;
  amount: string;
}

class PayoutService {
  private interval: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private stats = {
    totalProcessed: 0,
    totalSucceeded: 0,
    totalFailed: 0,
    lastRunAt: null as number | null,
  };

  start(): void {
    if (this.interval) return;
    log("Payout service started");

    setTimeout(() => this.processPayouts(), 5000);

    this.interval = setInterval(() => {
      this.processPayouts();
    }, POLL_INTERVAL_MS);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    log("Payout service stopped");
  }

  getStats() {
    return { ...this.stats, running: this.running };
  }

  private async processPayouts(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.stats.lastRunAt = Date.now();

    try {
      const readyOrders = await this.getReadyOrders();
      if (readyOrders.length > 0) {
        log(`Found ${readyOrders.length} order(s) ready for payout`);
      }

      for (const order of readyOrders) {
        try {
          await this.processOrder(order);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          log(`Error processing payout for ${order.sessionCode}: ${message}`);
          await this.recordPayoutError(order.id, message, order.payoutAttempts + 1);
        }
      }

      const retryOrders = await this.getRetryOrders();
      if (retryOrders.length > 0) {
        log(`Found ${retryOrders.length} order(s) eligible for retry`);
      }

      for (const order of retryOrders) {
        try {
          await this.processOrder(order);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          log(`Retry failed for ${order.sessionCode}: ${message}`);
          await this.recordPayoutError(order.id, message, order.payoutAttempts + 1);
        }
      }
    } catch (err) {
      console.error("Payout processing error:", err);
    } finally {
      this.running = false;
    }
  }

  private async getReadyOrders() {
    const now = new Date();
    const results = await db
      .select()
      .from(mixOrders)
      .where(
        and(
          eq(mixOrders.status, "received"),
          sql`"payout_attempts" = 0`,
          sql`COALESCE(
            (SELECT dt.updated_at FROM deposit_transactions dt WHERE dt.order_id = mix_orders.id AND dt.confirmed = 'true' ORDER BY dt.updated_at DESC LIMIT 1),
            mix_orders.created_at
          ) + ("delay_minutes" || ' minutes')::interval <= ${now}`
        )
      );
    return results;
  }

  private async getRetryOrders() {
    const results = await db
      .select()
      .from(mixOrders)
      .where(
        and(
          eq(mixOrders.status, "sending"),
          sql`"payout_attempts" > 0 AND "payout_attempts" < ${MAX_PAYOUT_ATTEMPTS}`,
          sql`"payout_error" IS NOT NULL`,
          sql`"payout_started_at" + (${BASE_RETRY_DELAY_MS} * POWER(2, "payout_attempts" - 1) || ' milliseconds')::interval <= NOW()`
        )
      );
    return results;
  }

  private async processOrder(order: typeof mixOrders.$inferSelect): Promise<void> {
    const currency = order.currency;
    const config = getCurrency(currency);

    await db
      .update(mixOrders)
      .set({
        status: "mixing",
        payoutStartedAt: new Date(),
      })
      .where(eq(mixOrders.id, order.id));

    broadcastOrderUpdate(order.sessionCode, { ...order, status: "mixing" });
    log(`${order.sessionCode}: mixing phase started (${order.delayMinutes}min delay elapsed)`);

    const destinations = order.destinationAddresses as string[];
    let decryptedDestinations: string[];
    if (destinations.length === 1) {
      decryptedDestinations = decryptDestinations(destinations[0]);
    } else {
      decryptedDestinations = destinations.map(safeDecrypt);
    }

    const received = new Decimal(order.totalReceived || order.amount);
    const serviceFee = new Decimal(order.serviceFee);
    const networkFee = new Decimal(order.networkFee);
    const netAmount = received.minus(serviceFee).minus(networkFee);

    if (netAmount.lte(0)) {
      await this.recordPayoutError(order.id, "Net payout amount is zero or negative", MAX_PAYOUT_ATTEMPTS);
      return;
    }

    const targets = this.splitPayouts(decryptedDestinations, netAmount, config.decimals);
    log(`${order.sessionCode}: broadcasting ${targets.length} payout tx(s) totaling ${netAmount.toFixed(config.decimals)} ${config.symbol}`);

    await db
      .update(mixOrders)
      .set({ status: "sending" })
      .where(eq(mixOrders.id, order.id));
    broadcastOrderUpdate(order.sessionCode, { ...order, status: "sending" });

    if (currency === "xmr") {
      log(`${order.sessionCode}: XMR payouts require manual wallet-rpc broadcast — marking as sending`);
      await db
        .update(mixOrders)
        .set({
          status: "sending",
          payoutAttempts: order.payoutAttempts + 1,
          payoutError: "XMR requires manual payout via wallet-rpc",
          payoutStartedAt: new Date(),
        })
        .where(eq(mixOrders.id, order.id));
      this.stats.totalProcessed++;
      return;
    }

    const provider = blockchainService.getProvider(currency);

    const previouslySuccessful = (order.payoutTxHashes as Array<{ destination: string; txHash: string; amount: string }>) || [];
    const successfulAddresses = new Set(previouslySuccessful.map(tx => tx.destination));

    const txResults: Array<{ destination: string; txHash: string; amount: string }> = [...previouslySuccessful];
    let lastError: string | null = null;

    for (const target of targets) {
      if (successfulAddresses.has(target.address)) {
        log(`${order.sessionCode}: skipping ${target.address.slice(0, 12)}... (already paid)`);
        continue;
      }

      try {
        const signedTx = await this.constructTransaction(currency, target.address, target.amount);
        const result = await provider.broadcastTransaction(signedTx);

        if (result.success) {
          txResults.push({
            destination: target.address,
            txHash: result.txHash,
            amount: target.amount,
          });
          log(`${order.sessionCode}: tx ${result.txHash} → ${target.address.slice(0, 12)}... (${target.amount} ${config.symbol})`);
        } else {
          lastError = result.errorMessage || "Broadcast failed";
          log(`${order.sessionCode}: broadcast failed for ${target.address.slice(0, 12)}...: ${lastError}`);
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        log(`${order.sessionCode}: tx error for ${target.address.slice(0, 12)}...: ${lastError}`);
      }
    }

    const allSucceeded = txResults.length === targets.length;
    const attempts = order.payoutAttempts + 1;

    if (allSucceeded) {
      await db
        .update(mixOrders)
        .set({
          status: "completed",
          payoutTxHashes: txResults,
          payoutAttempts: attempts,
          payoutError: null,
          payoutCompletedAt: new Date(),
        })
        .where(eq(mixOrders.id, order.id));

      const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
      broadcastOrderUpdate(order.sessionCode, updated);

      if (order.webhookUrl) {
        try {
          const { deliverWebhook } = await import("./webhook-service");
          deliverWebhook(order.id, safeDecrypt(order.webhookUrl), {
            sessionCode: order.sessionCode,
            status: "completed",
            payoutTxHashes: txResults,
          });
        } catch {}
      }

      this.stats.totalSucceeded++;
      log(`${order.sessionCode}: payout completed (${txResults.length} txs)`);
    } else {
      const errorMsg = lastError || "Partial broadcast failure";

      if (attempts >= MAX_PAYOUT_ATTEMPTS) {
        await db
          .update(mixOrders)
          .set({
            status: "failed",
            payoutTxHashes: txResults.length > 0 ? txResults : undefined,
            payoutAttempts: attempts,
            payoutError: `Max attempts (${MAX_PAYOUT_ATTEMPTS}) reached: ${errorMsg}`,
            payoutStartedAt: new Date(),
          })
          .where(eq(mixOrders.id, order.id));

        const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
        broadcastOrderUpdate(order.sessionCode, updated);
        this.stats.totalFailed++;
        log(`${order.sessionCode}: payout FAILED after ${MAX_PAYOUT_ATTEMPTS} attempts`);
      } else {
        await db
          .update(mixOrders)
          .set({
            status: "sending",
            payoutTxHashes: txResults.length > 0 ? txResults : undefined,
            payoutAttempts: attempts,
            payoutError: errorMsg,
            payoutStartedAt: new Date(),
          })
          .where(eq(mixOrders.id, order.id));

        const retryDelay = (BASE_RETRY_DELAY_MS * Math.pow(2, attempts - 1)) / 1000;
        log(`${order.sessionCode}: attempt ${attempts}/${MAX_PAYOUT_ATTEMPTS} failed, retrying in ${retryDelay}s`);
      }
    }

    this.stats.totalProcessed++;
  }

  private splitPayouts(addresses: string[], totalAmount: Decimal, decimals: number): PayoutTarget[] {
    if (addresses.length === 0) return [];
    if (addresses.length === 1) {
      return [{ address: addresses[0], amount: totalAmount.toFixed(decimals) }];
    }

    const perAddress = totalAmount.div(addresses.length).toDecimalPlaces(decimals, Decimal.ROUND_DOWN);
    const targets: PayoutTarget[] = [];
    let allocated = new Decimal(0);

    for (let i = 0; i < addresses.length; i++) {
      if (i === addresses.length - 1) {
        const remaining = totalAmount.minus(allocated);
        targets.push({ address: addresses[i], amount: remaining.toFixed(decimals) });
      } else {
        targets.push({ address: addresses[i], amount: perAddress.toFixed(decimals) });
        allocated = allocated.plus(perAddress);
      }
    }

    return targets;
  }

  private async constructTransaction(currency: string, toAddress: string, amount: string): Promise<string> {
    const placeholder = JSON.stringify({
      currency,
      to: toAddress,
      amount,
      timestamp: Date.now(),
      note: "Transaction signing requires wallet private key integration. This is a structured placeholder for the broadcast layer.",
    });
    return Buffer.from(placeholder).toString("hex");
  }

  private async recordPayoutError(orderId: string, error: string, attempts: number): Promise<void> {
    const status = attempts >= MAX_PAYOUT_ATTEMPTS ? "failed" : "sending";
    await db
      .update(mixOrders)
      .set({
        status,
        payoutAttempts: attempts,
        payoutError: error,
        payoutStartedAt: new Date(),
      })
      .where(eq(mixOrders.id, orderId));

    if (status === "failed") {
      this.stats.totalFailed++;
    }
  }

  async manualCompletePayout(
    orderId: string,
    txHashes: Array<{ destination: string; txHash: string; amount: string }>
  ): Promise<void> {
    await db
      .update(mixOrders)
      .set({
        status: "completed",
        payoutTxHashes: txHashes,
        payoutCompletedAt: new Date(),
        payoutError: null,
      })
      .where(eq(mixOrders.id, orderId));
  }
}

export const payoutService = new PayoutService();
