import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const mixOrders = pgTable("mix_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionCode: varchar("session_code", { length: 16 }).notNull().unique(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 18, scale: 8 }).notNull(),
  serviceFee: numeric("service_fee", { precision: 18, scale: 8 }).notNull(),
  networkFee: numeric("network_fee", { precision: 18, scale: 8 }).notNull(),
  totalReceived: numeric("total_received", { precision: 18, scale: 8 }),
  status: text("status").notNull().default("pending"),
  depositAddress: text("deposit_address").notNull(),
  destinationAddresses: jsonb("destination_addresses").notNull().$type<string[]>(),
  delayMinutes: integer("delay_minutes").notNull().default(30),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMixOrderSchema = createInsertSchema(mixOrders, {
  destinationAddresses: z.array(z.string()),
}).omit({
  id: true,
  createdAt: true,
  totalReceived: true,
});

export const createMixRequestSchema = z.object({
  currency: z.enum(["btc", "eth"]),
  amount: z.string().refine((v) => parseFloat(v) > 0, "Amount must be positive"),
  destinationAddresses: z.array(z.string().min(10)).min(1).max(5),
  delayMinutes: z.number().min(0).max(1440).default(30),
});

export type InsertMixOrder = z.infer<typeof insertMixOrderSchema>;
export type MixOrder = typeof mixOrders.$inferSelect;
export type CreateMixRequest = z.infer<typeof createMixRequestSchema>;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
