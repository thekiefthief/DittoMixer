import { type MixOrder, type InsertMixOrder, mixOrders, type User, type InsertUser, users } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  createMixOrder(order: InsertMixOrder): Promise<MixOrder>;
  getMixOrderBySessionCode(sessionCode: string): Promise<MixOrder | undefined>;
  updateMixOrderStatus(id: string, status: string): Promise<MixOrder | undefined>;
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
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

  async getUser(id: string): Promise<User | undefined> {
    const [result] = await db.select().from(users).where(eq(users.id, id));
    return result;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [result] = await db.select().from(users).where(eq(users.username, username));
    return result;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [result] = await db.insert(users).values(insertUser).returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
