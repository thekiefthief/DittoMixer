import {
  type MixOrder, type InsertMixOrder, mixOrders,
  type Stake, type InsertStake, stakes,
  type LiquidityPool, liquidityPool,
  type OwnerFee, ownerFees,
} from "@shared/schema";
import { db } from "./db";
import { pool } from "./db";
import { eq, lt, and, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@shared/schema";

export interface IStorage {
  createMixOrder(order: InsertMixOrder): Promise<MixOrder>;
  getMixOrderBySessionCode(sessionCode: string): Promise<MixOrder | undefined>;
  updateMixOrderStatus(id: string, status: string): Promise<MixOrder | undefined>;
  deleteExpiredOrders(): Promise<number>;

  createStake(stake: InsertStake): Promise<Stake>;
  getStakeBySessionCode(sessionCode: string): Promise<Stake | undefined>;
  getActiveStakesByCurrency(currency: string): Promise<Stake[]>;
  updateStakeRewardBalance(id: string, rewardBalance: string): Promise<Stake | undefined>;
  withdrawStake(id: string): Promise<Stake | undefined>;

  getLiquidityPool(currency: string): Promise<LiquidityPool | undefined>;
  getAllLiquidityPools(): Promise<LiquidityPool[]>;
  upsertLiquidityPool(currency: string, totalStaked: string, totalRewards: string): Promise<void>;
  getActiveStakeCount(currency: string): Promise<number>;

  recordOwnerFee(mixOrderId: string, currency: string, amount: string, ownerWallet: string): Promise<OwnerFee>;

  getPoolStatsWithProviders(): Promise<Array<{ currency: string; totalStaked: string; totalRewards: string; providers: number }>>;

  createMixOrderTransactional(params: {
    order: InsertMixOrder;
    ownerFee: { currency: string; amount: string; ownerWallet: string };
    feeDistributions: Array<{ stakeId: string; newRewardBalance: string }>;
    poolUpdates: Array<{ currency: string; totalStaked: string; totalRewards: string }>;
  }): Promise<MixOrder>;

  createStakeTransactional(params: {
    stake: InsertStake;
    poolUpdate: { currency: string; totalStaked: string; totalRewards: string };
  }): Promise<Stake>;

  withdrawStakeTransactional(params: {
    stakeId: string;
    poolUpdate: { currency: string; totalStaked: string; totalRewards: string };
  }): Promise<Stake>;
}

export class DatabaseStorage implements IStorage {
  async createMixOrder(order: InsertMixOrder): Promise<MixOrder> {
    const [result] = await db.insert(mixOrders).values(order).returning();
    return result;
  }

  async getMixOrderBySessionCode(sessionCode: string): Promise<MixOrder | undefined> {
    const [result] = await db.select().from(mixOrders).where(eq(mixOrders.sessionCode, sessionCode));
    return result;
  }

  async updateMixOrderStatus(id: string, status: string): Promise<MixOrder | undefined> {
    const [result] = await db.update(mixOrders).set({ status }).where(eq(mixOrders.id, id)).returning();
    return result;
  }

  async deleteExpiredOrders(): Promise<number> {
    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const deleted = await db.delete(mixOrders).where(lt(mixOrders.createdAt, cutoff)).returning();
    return deleted.length;
  }

  async createStake(stake: InsertStake): Promise<Stake> {
    const [result] = await db.insert(stakes).values(stake).returning();
    return result;
  }

  async getStakeBySessionCode(sessionCode: string): Promise<Stake | undefined> {
    const [result] = await db.select().from(stakes).where(eq(stakes.sessionCode, sessionCode));
    return result;
  }

  async getActiveStakesByCurrency(currency: string): Promise<Stake[]> {
    return db.select().from(stakes).where(
      and(eq(stakes.currency, currency), eq(stakes.status, "active"))
    );
  }

  async updateStakeRewardBalance(id: string, rewardBalance: string): Promise<Stake | undefined> {
    const [result] = await db.update(stakes).set({ rewardBalance }).where(eq(stakes.id, id)).returning();
    return result;
  }

  async withdrawStake(id: string): Promise<Stake | undefined> {
    const [result] = await db.update(stakes).set({ status: "withdrawn" }).where(eq(stakes.id, id)).returning();
    return result;
  }

  async getLiquidityPool(currency: string): Promise<LiquidityPool | undefined> {
    const [result] = await db.select().from(liquidityPool).where(eq(liquidityPool.currency, currency));
    return result;
  }

  async getAllLiquidityPools(): Promise<LiquidityPool[]> {
    return db.select().from(liquidityPool);
  }

  async upsertLiquidityPool(currency: string, totalStaked: string, totalRewards: string): Promise<void> {
    await db.insert(liquidityPool)
      .values({ currency, totalStaked, totalRewards, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: liquidityPool.currency,
        set: { totalStaked, totalRewards, updatedAt: new Date() },
      });
  }

  async getActiveStakeCount(currency: string): Promise<number> {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(stakes).where(
      and(eq(stakes.currency, currency), eq(stakes.status, "active"))
    );
    return Number(result?.count || 0);
  }

  async recordOwnerFee(mixOrderId: string, currency: string, amount: string, ownerWallet: string): Promise<OwnerFee> {
    const [result] = await db.insert(ownerFees).values({
      mixOrderId,
      currency,
      amount,
      ownerWallet,
    }).returning();
    return result;
  }

  async getPoolStatsWithProviders(): Promise<Array<{ currency: string; totalStaked: string; totalRewards: string; providers: number }>> {
    const pools = await db.select().from(liquidityPool);
    const counts = await db
      .select({
        currency: stakes.currency,
        count: sql<number>`count(*)`,
      })
      .from(stakes)
      .where(eq(stakes.status, "active"))
      .groupBy(stakes.currency);

    const countMap = new Map(counts.map(c => [c.currency, Number(c.count)]));

    return pools.map(p => ({
      currency: p.currency,
      totalStaked: p.totalStaked,
      totalRewards: p.totalRewards,
      providers: countMap.get(p.currency) || 0,
    }));
  }

  async createMixOrderTransactional(params: {
    order: InsertMixOrder;
    ownerFee: { currency: string; amount: string; ownerWallet: string };
    feeDistributions: Array<{ stakeId: string; newRewardBalance: string }>;
    poolUpdates: Array<{ currency: string; totalStaked: string; totalRewards: string }>;
  }): Promise<MixOrder> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const txDb = drizzle(client, { schema });

      const [order] = await txDb.insert(mixOrders).values(params.order).returning();

      await txDb.insert(ownerFees).values({
        mixOrderId: order.id,
        currency: params.ownerFee.currency,
        amount: params.ownerFee.amount,
        ownerWallet: params.ownerFee.ownerWallet,
      });

      for (const dist of params.feeDistributions) {
        await txDb.update(stakes)
          .set({ rewardBalance: dist.newRewardBalance })
          .where(eq(stakes.id, dist.stakeId));
      }

      for (const pu of params.poolUpdates) {
        await txDb.insert(liquidityPool)
          .values({ currency: pu.currency, totalStaked: pu.totalStaked, totalRewards: pu.totalRewards, updatedAt: new Date() })
          .onConflictDoUpdate({
            target: liquidityPool.currency,
            set: { totalStaked: pu.totalStaked, totalRewards: pu.totalRewards, updatedAt: new Date() },
          });
      }

      await client.query("COMMIT");
      return order;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async createStakeTransactional(params: {
    stake: InsertStake;
    poolUpdate: { currency: string; totalStaked: string; totalRewards: string };
  }): Promise<Stake> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const txDb = drizzle(client, { schema });

      const [stake] = await txDb.insert(stakes).values(params.stake).returning();

      await txDb.insert(liquidityPool)
        .values({ currency: params.poolUpdate.currency, totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: liquidityPool.currency,
          set: { totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() },
        });

      await client.query("COMMIT");
      return stake;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async withdrawStakeTransactional(params: {
    stakeId: string;
    poolUpdate: { currency: string; totalStaked: string; totalRewards: string };
  }): Promise<Stake> {
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const txDb = drizzle(client, { schema });

      const [withdrawn] = await txDb.update(stakes)
        .set({ status: "withdrawn" })
        .where(eq(stakes.id, params.stakeId))
        .returning();

      await txDb.insert(liquidityPool)
        .values({ currency: params.poolUpdate.currency, totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: liquidityPool.currency,
          set: { totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() },
        });

      await client.query("COMMIT");
      return withdrawn;
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

export const storage = new DatabaseStorage();
