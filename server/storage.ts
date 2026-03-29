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
import { encrypt, decrypt, encryptJsonArray, decryptJsonArray } from "./encryption";

function encryptMixOrder(order: InsertMixOrder): InsertMixOrder {
  return {
    ...order,
    depositAddress: encrypt(order.depositAddress),
    destinationAddresses: [encryptJsonArray(order.destinationAddresses as string[])],
    webhookUrl: order.webhookUrl ? encrypt(order.webhookUrl) : null,
  };
}

function decryptMixOrder(order: MixOrder): MixOrder {
  try {
    const destinationAddresses = order.destinationAddresses as string[];
    let decryptedDestinations: string[];
    if (destinationAddresses.length === 1) {
      try {
        decryptedDestinations = decryptJsonArray(destinationAddresses[0]);
      } catch {
        decryptedDestinations = destinationAddresses;
      }
    } else {
      decryptedDestinations = destinationAddresses;
    }

    return {
      ...order,
      depositAddress: safeDecrypt(order.depositAddress),
      destinationAddresses: decryptedDestinations,
      webhookUrl: order.webhookUrl ? safeDecrypt(order.webhookUrl) : null,
    };
  } catch {
    return order;
  }
}

function encryptStake(stake: InsertStake): InsertStake {
  return {
    ...stake,
    depositAddress: encrypt(stake.depositAddress),
    stakerAddress: stake.stakerAddress ? encrypt(stake.stakerAddress) : null,
  };
}

function decryptStake(stake: Stake): Stake {
  try {
    return {
      ...stake,
      depositAddress: safeDecrypt(stake.depositAddress),
      stakerAddress: stake.stakerAddress ? safeDecrypt(stake.stakerAddress) : null,
    };
  } catch {
    return stake;
  }
}

function encryptOwnerWallet(wallet: string): string {
  return encrypt(wallet);
}

function safeDecrypt(value: string): string {
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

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
    const encrypted = encryptMixOrder(order);
    const [result] = await db.insert(mixOrders).values(encrypted).returning();
    return decryptMixOrder(result);
  }

  async getMixOrderBySessionCode(sessionCode: string): Promise<MixOrder | undefined> {
    const [result] = await db.select().from(mixOrders).where(eq(mixOrders.sessionCode, sessionCode));
    return result ? decryptMixOrder(result) : undefined;
  }

  async updateMixOrderStatus(id: string, status: string): Promise<MixOrder | undefined> {
    const [result] = await db.update(mixOrders).set({ status }).where(eq(mixOrders.id, id)).returning();
    return result ? decryptMixOrder(result) : undefined;
  }

  async deleteExpiredOrders(): Promise<number> {
    const cutoff = new Date(Date.now() - 72 * 60 * 60 * 1000);
    const deleted = await db.delete(mixOrders).where(lt(mixOrders.createdAt, cutoff)).returning();
    return deleted.length;
  }

  async createStake(stake: InsertStake): Promise<Stake> {
    const encrypted = encryptStake(stake);
    const [result] = await db.insert(stakes).values(encrypted).returning();
    return decryptStake(result);
  }

  async getStakeBySessionCode(sessionCode: string): Promise<Stake | undefined> {
    const [result] = await db.select().from(stakes).where(eq(stakes.sessionCode, sessionCode));
    return result ? decryptStake(result) : undefined;
  }

  async getActiveStakesByCurrency(currency: string): Promise<Stake[]> {
    const results = await db.select().from(stakes).where(
      and(eq(stakes.currency, currency), eq(stakes.status, "active"))
    );
    return results.map(decryptStake);
  }

  async updateStakeRewardBalance(id: string, rewardBalance: string): Promise<Stake | undefined> {
    const [result] = await db.update(stakes).set({ rewardBalance }).where(eq(stakes.id, id)).returning();
    return result ? decryptStake(result) : undefined;
  }

  async withdrawStake(id: string): Promise<Stake | undefined> {
    const [result] = await db.update(stakes).set({ status: "withdrawn" }).where(eq(stakes.id, id)).returning();
    return result ? decryptStake(result) : undefined;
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
      ownerWallet: encryptOwnerWallet(ownerWallet),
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

      const encrypted = encryptMixOrder(params.order);
      const [order] = await txDb.insert(mixOrders).values(encrypted).returning();

      await txDb.insert(ownerFees).values({
        mixOrderId: order.id,
        currency: params.ownerFee.currency,
        amount: params.ownerFee.amount,
        ownerWallet: encryptOwnerWallet(params.ownerFee.ownerWallet),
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
      return decryptMixOrder(order);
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

      const encrypted = encryptStake(params.stake);
      const [stake] = await txDb.insert(stakes).values(encrypted).returning();

      await txDb.insert(liquidityPool)
        .values({ currency: params.poolUpdate.currency, totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: liquidityPool.currency,
          set: { totalStaked: params.poolUpdate.totalStaked, totalRewards: params.poolUpdate.totalRewards, updatedAt: new Date() },
        });

      await client.query("COMMIT");
      return decryptStake(stake);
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
      return decryptStake(withdrawn);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}

export const storage = new DatabaseStorage();
