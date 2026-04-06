import { db, pool } from "./db";
import { mixOrders, stakes, depositTransactions, liquidityPool } from "@shared/schema";
import { eq, and, sql, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";
import { blockchainService } from "./blockchain/index";
import { broadcastOrderUpdate, broadcastDepositEvent } from "./websocket";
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
  existingDepositTxId: string | null;
  previousBalance: Decimal;
  detectedAtBlock: number | null;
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
  manualConfirmationRequired: string[];
}

export interface DepositProgress {
  orderId?: string;
  stakeId?: string;
  amountDetected: string;
  expectedAmount: string;
  confirmations: number;
  requiredConfirmations: number;
  confirmed: boolean;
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
    manualConfirmationRequired: [],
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

  async getDepositProgressForOrders(orderIds: string[]): Promise<Map<string, DepositProgress>> {
    if (orderIds.length === 0) return new Map();
    const rows = await db.select({
      dt: depositTransactions,
      orderAmount: mixOrders.amount,
    }).from(depositTransactions)
      .innerJoin(mixOrders, eq(depositTransactions.orderId, mixOrders.id))
      .where(inArray(depositTransactions.orderId, orderIds));
    const map = new Map<string, DepositProgress>();
    for (const row of rows) {
      if (!row.dt.orderId) continue;
      map.set(row.dt.orderId, {
        orderId: row.dt.orderId,
        amountDetected: row.dt.amountDetected,
        expectedAmount: row.orderAmount,
        confirmations: row.dt.confirmations,
        requiredConfirmations: row.dt.requiredConfirmations,
        confirmed: row.dt.confirmed === "true",
      });
    }
    return map;
  }

  async getDepositProgressForStakes(stakeIds: string[]): Promise<Map<string, DepositProgress>> {
    if (stakeIds.length === 0) return new Map();
    const rows = await db.select({
      dt: depositTransactions,
      stakeAmount: stakes.amount,
    }).from(depositTransactions)
      .innerJoin(stakes, eq(depositTransactions.stakeId, stakes.id))
      .where(inArray(depositTransactions.stakeId, stakeIds));
    const map = new Map<string, DepositProgress>();
    for (const row of rows) {
      if (!row.dt.stakeId) continue;
      map.set(row.dt.stakeId, {
        stakeId: row.dt.stakeId,
        amountDetected: row.dt.amountDetected,
        expectedAmount: row.stakeAmount,
        confirmations: row.dt.confirmations,
        requiredConfirmations: row.dt.requiredConfirmations,
        confirmed: row.dt.confirmed === "true",
      });
    }
    return map;
  }

  private async poll(): Promise<void> {
    if (this.polling) return;
    this.polling = true;
    const start = Date.now();

    try {
      const pendingDeposits = await this.getPendingDeposits();
      this.stats.pendingOrderCount = pendingDeposits.filter(d => d.type === "order").length;
      this.stats.pendingStakeCount = pendingDeposits.filter(d => d.type === "stake").length;
      this.stats.unconfirmedDepositCount = pendingDeposits.filter(d => d.existingDepositTxId !== null).length;

      const manualRequired: string[] = [];
      for (const deposit of pendingDeposits) {
        const provider = blockchainService.getProvider(deposit.currency);
        if (!provider.supportsBalanceQuery) {
          manualRequired.push(`${deposit.type}:${deposit.sessionCode}:${deposit.currency.toUpperCase()}`);
          continue;
        }
        await this.checkAndUpdateDeposit(deposit);
      }
      this.stats.manualConfirmationRequired = manualRequired;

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

    const pendingOrderRows = await db
      .select({
        order: mixOrders,
        depTx: depositTransactions,
      })
      .from(mixOrders)
      .leftJoin(depositTransactions, eq(depositTransactions.orderId, mixOrders.id))
      .where(eq(mixOrders.status, "pending"));

    const seenOrders = new Map<string, PendingDeposit>();
    for (const row of pendingOrderRows) {
      if (new Date(row.order.createdAt) < cutoff) continue;
      const existing = seenOrders.get(row.order.id);
      if (existing && existing.existingDepositTxId !== null) continue;
      seenOrders.set(row.order.id, {
        type: "order",
        id: row.order.id,
        sessionCode: row.order.sessionCode,
        currency: row.order.currency,
        expectedAmount: row.order.amount,
        depositAddress: safeDecrypt(row.order.depositAddress),
        existingDepositTxId: row.depTx?.id ?? null,
        previousBalance: row.depTx ? new Decimal(row.depTx.amountDetected) : new Decimal(0),
        detectedAtBlock: row.depTx?.detectedAtBlock ?? null,
      });
    }
    results.push(...seenOrders.values());

    const pendingStakeRows = await db
      .select({
        stake: stakes,
        depTx: depositTransactions,
      })
      .from(stakes)
      .leftJoin(depositTransactions, eq(depositTransactions.stakeId, stakes.id))
      .where(eq(stakes.status, "pending"));

    const seenStakes = new Map<string, PendingDeposit>();
    for (const row of pendingStakeRows) {
      if (new Date(row.stake.createdAt) < cutoff) continue;
      const existing = seenStakes.get(row.stake.id);
      if (existing && existing.existingDepositTxId !== null) continue;
      seenStakes.set(row.stake.id, {
        type: "stake",
        id: row.stake.id,
        sessionCode: row.stake.sessionCode,
        currency: row.stake.currency,
        expectedAmount: row.stake.amount,
        depositAddress: safeDecrypt(row.stake.depositAddress),
        existingDepositTxId: row.depTx?.id ?? null,
        previousBalance: row.depTx ? new Decimal(row.depTx.amountDetected) : new Decimal(0),
        detectedAtBlock: row.depTx?.detectedAtBlock ?? null,
      });
    }
    results.push(...seenStakes.values());

    return results;
  }

  async manualConfirmStake(stakeId: string, depositAmount: Decimal): Promise<void> {
    await this.confirmStakeDeposit(stakeId, depositAmount, 10);
    this.stats.totalConfirmedDeposits++;
  }

  private async checkAndUpdateDeposit(deposit: PendingDeposit): Promise<void> {
    const provider = blockchainService.getProvider(deposit.currency);

    try {
      const balanceStr = await provider.getBalance(deposit.depositAddress);
      const balance = new Decimal(balanceStr);
      const currentBlock = await provider.getBlockHeight();
      const requiredConfs = CONFIRMATION_REQUIREMENTS[deposit.currency] ?? 6;
      const expected = new Decimal(deposit.expectedAmount);

      if (balance.lte(0) && !deposit.existingDepositTxId) return;

      if (!deposit.existingDepositTxId && balance.gt(0)) {
        const insertData: Record<string, unknown> = {
          currency: deposit.currency,
          address: deposit.depositAddress,
          amountDetected: balance.toFixed(8),
          confirmations: 0,
          requiredConfirmations: requiredConfs,
          confirmed: "false",
          detectedAtBlock: currentBlock,
          updatedAt: new Date(),
        };

        if (deposit.type === "order") {
          insertData.orderId = deposit.id;
        } else {
          insertData.stakeId = deposit.id;
        }

        await db.insert(depositTransactions).values(insertData as typeof depositTransactions.$inferInsert);

        const partialMsg = balance.lt(expected)
          ? ` (partial: ${balance.toFixed(8)}/${expected.toFixed(8)})`
          : "";

        log(`Deposit detected for ${deposit.type} ${deposit.sessionCode}: ${balance.toFixed(8)} ${deposit.currency.toUpperCase()}${partialMsg} — awaiting ${requiredConfs} confirmations`);

        broadcastDepositEvent(deposit.sessionCode, {
          kind: "deposit_detected",
          sessionCode: deposit.sessionCode,
          amountDetected: balance.toFixed(8),
          expectedAmount: deposit.expectedAmount,
          confirmations: 0,
          requiredConfirmations: requiredConfs,
        });
        return;
      }

      if (deposit.existingDepositTxId) {
        const balanceIncreased = balance.gt(deposit.previousBalance);

        let detectedBlock = deposit.detectedAtBlock ?? currentBlock;
        if (balanceIncreased) {
          detectedBlock = currentBlock;
          log(`Top-up detected for ${deposit.type} ${deposit.sessionCode}: ${deposit.previousBalance.toFixed(8)} → ${balance.toFixed(8)} ${deposit.currency.toUpperCase()} — resetting confirmations`);
        }

        const confirmations = Math.max(0, currentBlock - detectedBlock + 1);

        await db.update(depositTransactions)
          .set({
            confirmations,
            amountDetected: balance.toFixed(8),
            detectedAtBlock: detectedBlock,
            updatedAt: new Date(),
          })
          .where(eq(depositTransactions.id, deposit.existingDepositTxId));

        if (confirmations >= requiredConfs && balance.gte(expected)) {
          await db.update(depositTransactions)
            .set({ confirmed: "true", confirmations, amountDetected: balance.toFixed(8), updatedAt: new Date() })
            .where(eq(depositTransactions.id, deposit.existingDepositTxId));

          this.stats.totalConfirmedDeposits++;

          if (deposit.type === "order") {
            await this.confirmOrderDeposit(deposit.id, balance, confirmations);
          } else {
            await this.confirmStakeDeposit(deposit.id, balance, confirmations);
          }
        } else if (confirmations >= requiredConfs && balance.lt(expected)) {
          broadcastDepositEvent(deposit.sessionCode, {
            kind: "partial_deposit",
            sessionCode: deposit.sessionCode,
            amountDetected: balance.toFixed(8),
            expectedAmount: deposit.expectedAmount,
            remaining: expected.minus(balance).toFixed(8),
            confirmations,
          });

          log(`Partial deposit for ${deposit.type} ${deposit.sessionCode}: ${balance.toFixed(8)}/${expected.toFixed(8)} ${deposit.currency.toUpperCase()} — awaiting more funds`);
        } else {
          broadcastDepositEvent(deposit.sessionCode, {
            kind: "confirmation_update",
            sessionCode: deposit.sessionCode,
            confirmations,
            requiredConfirmations: requiredConfs,
            amountDetected: balance.toFixed(8),
          });
        }
      }
    } catch (err) {
      if (err instanceof Error && !err.message.includes("rate limit") && !err.message.includes("failed: 400")) {
        console.error(`[deposit-monitor] Error checking ${deposit.currency} deposit for ${deposit.sessionCode}:`, err.message);
      }
    }
  }

  private async confirmOrderDeposit(orderId: string, depositAmount: Decimal, confirmations: number): Promise<void> {
    const [order] = await db.select().from(mixOrders).where(eq(mixOrders.id, orderId));
    if (!order || order.status !== "pending") return;

    const expected = new Decimal(order.amount);

    await db.update(mixOrders)
      .set({
        status: "mixing",
        totalReceived: depositAmount.toFixed(8),
      })
      .where(eq(mixOrders.id, orderId));

    if (depositAmount.gt(expected)) {
      const excess = depositAmount.minus(expected);
      log(`Over-payment on order ${order.sessionCode}: received ${depositAmount.toFixed(8)}, expected ${expected.toFixed(8)}, excess ${excess.toFixed(8)} ${order.currency.toUpperCase()}`);
    }

    log(`✓ Order ${order.sessionCode} deposit confirmed: ${depositAmount.toFixed(8)} ${order.currency.toUpperCase()} (${confirmations} confirmations) — status → mixing (delay: ${order.delayMinutes}min)`);

    const [updatedOrder] = await db.select().from(mixOrders).where(eq(mixOrders.id, orderId));
    if (updatedOrder) {
      broadcastOrderUpdate(updatedOrder.sessionCode, updatedOrder);
    }
  }

  private async confirmStakeDeposit(stakeId: string, depositAmount: Decimal, confirmations: number): Promise<void> {
    const [stake] = await db.select().from(stakes).where(eq(stakes.id, stakeId));
    if (!stake || stake.status !== "pending") return;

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

    broadcastDepositEvent(stake.sessionCode, {
      kind: "stake_confirmed",
      sessionCode: stake.sessionCode,
      status: "active",
      amountDetected: depositAmount.toFixed(8),
      confirmations,
    });
  }
}

export const depositMonitor = new DepositMonitor();
