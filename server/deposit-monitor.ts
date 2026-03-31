import { db, pool } from "./db";
import { mixOrders, stakes, depositTransactions, liquidityPool } from "@shared/schema";
import { eq, and, or, isNull } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";
import { blockchainService } from "./blockchain/index";
import { broadcastOrderUpdate } from "./websocket";
import { decrypt } from "./encryption";
import Decimal from "decimal.js";

const CONFIRMATION_REQUIREMENTS: Record<string, number> = {
  btc: 3,
  eth: 12,
  ltc: 6,
  sol: 1,
  xmr: 10,
  usdt: 12,
};

const POLL_INTERVAL_MS = 30_000;
const STALE_ORDER_HOURS = 72;

function log(message: string): void {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [deposit-monitor] ${message}`);
}

function safeDecrypt(value: string): string {
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

interface PendingDeposit {
  type: "order" | "stake";
  id: string;
  sessionCode: string;
  currency: string;
  expectedAmount: string;
  depositAddress: string;
}

export interface DepositMonitorStats {
  isRunning: boolean;
  lastPollTime: number | null;
  lastPollDurationMs: number | null;
  pendingOrderCount: number;
  pendingStakeCount: number;
  unconfirmedDepositCount: number;
  totalConfirmedDeposits: number;
  pollCount: number;
  errorCount: number;
  lastError: string | null;
}

class DepositMonitor {
  private interval: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private polling = false;
  private stats: DepositMonitorStats = {
    isRunning: false,
    lastPollTime: null,
    lastPollDurationMs: null,
    pendingOrderCount: 0,
    pendingStakeCount: 0,
    unconfirmedDepositCount: 0,
    totalConfirmedDeposits: 0,
    pollCount: 0,
    errorCount: 0,
    lastError: null,
  };

  start(): void {
    if (this.running) return;
    this.running = true;
    this.stats.isRunning = true;
    log("Deposit monitor started — polling every 30s");

    setTimeout(() => this.poll(), 5_000);

    this.interval = setInterval(() => this.poll(), POLL_INTERVAL_MS);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    this.running = false;
    this.stats.isRunning = false;
    log("Deposit monitor stopped");
  }

  getStats(): DepositMonitorStats {
    return { ...this.stats };
  }

  private async poll(): Promise<void> {
    if (this.polling) return;
    this.polling = true;
    const start = Date.now();

    try {
      const pendingDeposits = await this.getPendingDeposits();
      this.stats.pendingOrderCount = pendingDeposits.filter(d => d.type === "order").length;
      this.stats.pendingStakeCount = pendingDeposits.filter(d => d.type === "stake").length;

      const unconfirmed = await this.getUnconfirmedDeposits();
      this.stats.unconfirmedDepositCount = unconfirmed.length;

      for (const deposit of pendingDeposits) {
        await this.checkDeposit(deposit);
      }

      for (const depTx of unconfirmed) {
        await this.updateConfirmations(depTx);
      }

      this.stats.pollCount++;
      this.stats.lastPollTime = Date.now();
      this.stats.lastPollDurationMs = Date.now() - start;
    } catch (err) {
      this.stats.errorCount++;
      this.stats.lastError = err instanceof Error ? err.message : String(err);
      console.error("[deposit-monitor] Poll error:", err);
    } finally {
      this.polling = false;
    }
  }

  private async getPendingDeposits(): Promise<PendingDeposit[]> {
    const cutoff = new Date(Date.now() - STALE_ORDER_HOURS * 60 * 60 * 1000);
    const results: PendingDeposit[] = [];

    const pendingOrders = await db.select().from(mixOrders).where(
      and(eq(mixOrders.status, "pending"))
    );

    for (const order of pendingOrders) {
      if (new Date(order.createdAt) < cutoff) continue;
      const existingDepTx = await db.select().from(depositTransactions).where(
        and(eq(depositTransactions.orderId, order.id), eq(depositTransactions.confirmed, "false"))
      );
      if (existingDepTx.length > 0) continue;
      const confirmedDepTx = await db.select().from(depositTransactions).where(
        and(eq(depositTransactions.orderId, order.id), eq(depositTransactions.confirmed, "true"))
      );
      if (confirmedDepTx.length > 0) continue;

      results.push({
        type: "order",
        id: order.id,
        sessionCode: order.sessionCode,
        currency: order.currency,
        expectedAmount: order.amount,
        depositAddress: safeDecrypt(order.depositAddress),
      });
    }

    const pendingStakes = await db.select().from(stakes).where(
      eq(stakes.status, "pending")
    );

    for (const stake of pendingStakes) {
      if (new Date(stake.createdAt) < cutoff) continue;
      const existingDepTx = await db.select().from(depositTransactions).where(
        and(eq(depositTransactions.stakeId, stake.id), eq(depositTransactions.confirmed, "false"))
      );
      if (existingDepTx.length > 0) continue;
      const confirmedDepTx = await db.select().from(depositTransactions).where(
        and(eq(depositTransactions.stakeId, stake.id), eq(depositTransactions.confirmed, "true"))
      );
      if (confirmedDepTx.length > 0) continue;

      results.push({
        type: "stake",
        id: stake.id,
        sessionCode: stake.sessionCode,
        currency: stake.currency,
        expectedAmount: stake.amount,
        depositAddress: safeDecrypt(stake.depositAddress),
      });
    }

    return results;
  }

  private async getUnconfirmedDeposits(): Promise<schema.DepositTransaction[]> {
    return db.select().from(depositTransactions).where(
      eq(depositTransactions.confirmed, "false")
    );
  }

  private async checkDeposit(deposit: PendingDeposit): Promise<void> {
    const provider = blockchainService.getProvider(deposit.currency);
    if (!provider.supportsBalanceQuery) return;

    try {
      const balanceStr = await provider.getBalance(deposit.depositAddress);
      const balance = new Decimal(balanceStr);

      if (balance.lte(0)) return;

      const blockHeight = await provider.getBlockHeight();
      const requiredConfs = CONFIRMATION_REQUIREMENTS[deposit.currency] ?? 6;

      const insertData: Record<string, unknown> = {
        currency: deposit.currency,
        address: deposit.depositAddress,
        amountDetected: balance.toFixed(8),
        confirmations: 0,
        requiredConfirmations: requiredConfs,
        confirmed: "false",
        detectedAtBlock: blockHeight,
        updatedAt: new Date(),
      };

      if (deposit.type === "order") {
        insertData.orderId = deposit.id;
      } else {
        insertData.stakeId = deposit.id;
      }

      await db.insert(depositTransactions).values(insertData as typeof depositTransactions.$inferInsert);

      const expected = new Decimal(deposit.expectedAmount);
      const partialMsg = balance.lt(expected)
        ? ` (partial: ${balance.toFixed(8)}/${expected.toFixed(8)})`
        : "";

      log(`Deposit detected for ${deposit.type} ${deposit.sessionCode}: ${balance.toFixed(8)} ${deposit.currency.toUpperCase()}${partialMsg} — awaiting ${requiredConfs} confirmations`);

      broadcastOrderUpdate(deposit.sessionCode, {
        type: "deposit_detected",
        sessionCode: deposit.sessionCode,
        amountDetected: balance.toFixed(8),
        expectedAmount: deposit.expectedAmount,
        confirmations: 0,
        requiredConfirmations: requiredConfs,
      });
    } catch (err) {
      if (err instanceof Error && !err.message.includes("rate limit") && !err.message.includes("failed: 400")) {
        console.error(`[deposit-monitor] Error checking ${deposit.currency} deposit for ${deposit.sessionCode}:`, err.message);
      }
    }
  }

  private async updateConfirmations(depTx: schema.DepositTransaction): Promise<void> {
    const provider = blockchainService.getProvider(depTx.currency);
    if (!provider.supportsBalanceQuery) return;

    try {
      const currentBlock = await provider.getBlockHeight();
      const detectedBlock = depTx.detectedAtBlock ?? currentBlock;
      const confirmations = Math.max(0, currentBlock - detectedBlock + 1);

      const address = depTx.address;
      const balanceStr = await provider.getBalance(address);
      const currentBalance = new Decimal(balanceStr);

      await db.update(depositTransactions)
        .set({
          confirmations,
          amountDetected: currentBalance.toFixed(8),
          updatedAt: new Date(),
        })
        .where(eq(depositTransactions.id, depTx.id));

      const sessionCode = await this.getSessionCode(depTx);

      if (confirmations >= depTx.requiredConfirmations) {
        await this.confirmDeposit(depTx, currentBalance, confirmations);
      } else if (sessionCode) {
        broadcastOrderUpdate(sessionCode, {
          type: "confirmation_update",
          sessionCode,
          confirmations,
          requiredConfirmations: depTx.requiredConfirmations,
          amountDetected: currentBalance.toFixed(8),
        });
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes("rate limit")) {
        console.error(`[deposit-monitor] Error updating confirmations for deposit ${depTx.id}:`, err.message);
      }
    }
  }

  private async getSessionCode(depTx: schema.DepositTransaction): Promise<string | null> {
    if (depTx.orderId) {
      const [order] = await db.select({ sessionCode: mixOrders.sessionCode }).from(mixOrders).where(eq(mixOrders.id, depTx.orderId));
      return order?.sessionCode ?? null;
    }
    if (depTx.stakeId) {
      const [stake] = await db.select({ sessionCode: stakes.sessionCode }).from(stakes).where(eq(stakes.id, depTx.stakeId));
      return stake?.sessionCode ?? null;
    }
    return null;
  }

  private async confirmDeposit(depTx: schema.DepositTransaction, amount: Decimal, confirmations: number): Promise<void> {
    await db.update(depositTransactions)
      .set({ confirmed: "true", confirmations, amountDetected: amount.toFixed(8), updatedAt: new Date() })
      .where(eq(depositTransactions.id, depTx.id));

    this.stats.totalConfirmedDeposits++;

    if (depTx.orderId) {
      await this.confirmOrderDeposit(depTx.orderId, amount, confirmations);
    } else if (depTx.stakeId) {
      await this.confirmStakeDeposit(depTx.stakeId, amount, confirmations);
    }
  }

  private async confirmOrderDeposit(orderId: string, depositAmount: Decimal, confirmations: number): Promise<void> {
    const [order] = await db.select().from(mixOrders).where(eq(mixOrders.id, orderId));
    if (!order || order.status !== "pending") return;

    const expected = new Decimal(order.amount);

    if (depositAmount.lt(expected)) {
      log(`Partial deposit confirmed for order ${order.sessionCode}: ${depositAmount.toFixed(8)}/${expected.toFixed(8)} ${order.currency.toUpperCase()} — keeping pending`);
      broadcastOrderUpdate(order.sessionCode, {
        type: "partial_deposit",
        sessionCode: order.sessionCode,
        amountDetected: depositAmount.toFixed(8),
        expectedAmount: order.amount,
        remaining: expected.minus(depositAmount).toFixed(8),
        confirmations,
      });
      return;
    }

    const [updated] = await db.update(mixOrders)
      .set({ status: "received" })
      .where(eq(mixOrders.id, orderId))
      .returning();

    if (depositAmount.gt(expected)) {
      const excess = depositAmount.minus(expected);
      log(`Over-payment on order ${order.sessionCode}: received ${depositAmount.toFixed(8)}, expected ${expected.toFixed(8)}, excess ${excess.toFixed(8)} ${order.currency.toUpperCase()}`);
    }

    log(`✓ Order ${order.sessionCode} deposit confirmed: ${depositAmount.toFixed(8)} ${order.currency.toUpperCase()} (${confirmations} confirmations) — status → received`);

    broadcastOrderUpdate(order.sessionCode, {
      type: "orderUpdate",
      sessionCode: order.sessionCode,
      status: "received",
      amountDetected: depositAmount.toFixed(8),
      confirmations,
    });
  }

  private async confirmStakeDeposit(stakeId: string, depositAmount: Decimal, confirmations: number): Promise<void> {
    const [stake] = await db.select().from(stakes).where(eq(stakes.id, stakeId));
    if (!stake || stake.status !== "pending") return;

    const expected = new Decimal(stake.amount);

    if (depositAmount.lt(expected)) {
      log(`Partial deposit for stake ${stake.sessionCode}: ${depositAmount.toFixed(8)}/${expected.toFixed(8)} ${stake.currency.toUpperCase()} — keeping pending`);
      broadcastOrderUpdate(stake.sessionCode, {
        type: "partial_deposit",
        sessionCode: stake.sessionCode,
        amountDetected: depositAmount.toFixed(8),
        expectedAmount: stake.amount,
        remaining: expected.minus(depositAmount).toFixed(8),
        confirmations,
      });
      return;
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const txDb = drizzle(client, { schema });

      await txDb.update(stakes)
        .set({ status: "active" })
        .where(eq(stakes.id, stakeId));

      const [poolData] = await txDb.select().from(liquidityPool).where(eq(liquidityPool.currency, stake.currency));
      const currentStaked = poolData ? new Decimal(poolData.totalStaked) : new Decimal(0);
      const currentRewards = poolData ? poolData.totalRewards : "0";

      await txDb.insert(liquidityPool)
        .values({
          currency: stake.currency,
          totalStaked: currentStaked.plus(depositAmount).toFixed(8),
          totalRewards: currentRewards,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: liquidityPool.currency,
          set: {
            totalStaked: currentStaked.plus(depositAmount).toFixed(8),
            totalRewards: currentRewards,
            updatedAt: new Date(),
          },
        });

      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    log(`✓ Stake ${stake.sessionCode} deposit confirmed: ${depositAmount.toFixed(8)} ${stake.currency.toUpperCase()} (${confirmations} confirmations) — status → active, pool updated`);

    broadcastOrderUpdate(stake.sessionCode, {
      type: "stakeUpdate",
      sessionCode: stake.sessionCode,
      status: "active",
      amountDetected: depositAmount.toFixed(8),
      confirmations,
    });
  }
}

export const depositMonitor = new DepositMonitor();
