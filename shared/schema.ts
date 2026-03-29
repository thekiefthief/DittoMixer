import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer, timestamp, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { SUPPORTED_CURRENCIES } from "./currencies";

const currencyEnum = z.enum(SUPPORTED_CURRENCIES as [string, ...string[]]);

export const mixOrders = pgTable("mix_orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionCode: varchar("session_code", { length: 12 }).notNull().unique(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 18, scale: 8 }).notNull(),
  serviceFee: numeric("service_fee", { precision: 18, scale: 8 }).notNull(),
  networkFee: numeric("network_fee", { precision: 18, scale: 8 }).notNull(),
  totalReceived: numeric("total_received", { precision: 18, scale: 8 }),
  status: text("status").notNull().default("pending"),
  depositAddress: text("deposit_address").notNull(),
  destinationAddresses: jsonb("destination_addresses").notNull().$type<string[]>(),
  delayMinutes: integer("delay_minutes").notNull().default(30),
  outputCurrency: text("output_currency"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const stakes = pgTable("stakes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionCode: varchar("session_code", { length: 12 }).notNull().unique(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 18, scale: 8 }).notNull(),
  rewardBalance: numeric("reward_balance", { precision: 18, scale: 8 }).notNull().default("0"),
  status: text("status").notNull().default("active"),
  depositAddress: text("deposit_address").notNull(),
  stakerAddress: text("staker_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const liquidityPool = pgTable("liquidity_pool", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  currency: text("currency").notNull().unique(),
  totalStaked: numeric("total_staked", { precision: 18, scale: 8 }).notNull().default("0"),
  totalRewards: numeric("total_rewards", { precision: 18, scale: 8 }).notNull().default("0"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const ownerFees = pgTable("owner_fees", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mixOrderId: varchar("mix_order_id").notNull(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 18, scale: 8 }).notNull(),
  ownerWallet: text("owner_wallet").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertMixOrderSchema = createInsertSchema(mixOrders, {
  destinationAddresses: z.array(z.string()),
}).omit({
  id: true,
  createdAt: true,
});

export const createMixRequestSchema = z.object({
  currency: currencyEnum,
  amount: z.string().refine((v) => parseFloat(v) > 0, "Amount must be positive"),
  destinationAddresses: z.array(z.string().min(10)).min(1).max(5),
  delayMinutes: z.number().min(0).max(1440).default(30),
  outputCurrency: currencyEnum.optional(),
});

export const insertStakeSchema = createInsertSchema(stakes).omit({
  id: true,
  createdAt: true,
  rewardBalance: true,
});

export const createStakeRequestSchema = z.object({
  currency: currencyEnum,
  amount: z.string().refine((v) => parseFloat(v) > 0, "Amount must be positive"),
  stakerAddress: z.string().optional(),
});

export type InsertMixOrder = z.infer<typeof insertMixOrderSchema>;
export type MixOrder = typeof mixOrders.$inferSelect;
export type CreateMixRequest = z.infer<typeof createMixRequestSchema>;

export type InsertStake = z.infer<typeof insertStakeSchema>;
export type Stake = typeof stakes.$inferSelect;
export type CreateStakeRequest = z.infer<typeof createStakeRequestSchema>;

export type LiquidityPool = typeof liquidityPool.$inferSelect;
export type OwnerFee = typeof ownerFees.$inferSelect;

export * from "./models/chat";
