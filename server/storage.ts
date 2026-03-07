import { type MixOrder, type InsertMixOrder, mixOrders } from "@shared/schema";
import { db } from "./db";
import { eq, lt } from "drizzle-orm";

export interface IStorage {
  createMixOrder(order: InsertMixOrder): Promise<MixOrder>;
  getMixOrderBySessionCode(sessionCode: string): Promise<MixOrder | undefined>;
  updateMixOrderStatus(id: string, status: string): Promise<MixOrder | undefined>;
  deleteExpiredOrders(): Promise<number>;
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
}

export const storage = new DatabaseStorage();
