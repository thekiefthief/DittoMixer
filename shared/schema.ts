import { sql } from "drizzle-orm";
import { pgTable, text, varchar, numeric, integer, timestamp, jsonb, index, uniqueIndex } from "drizzle-orm/pg-core";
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
  swapOutputToken: text("swap_output_token"),
  swapRate: numeric("swap_rate", { precision: 18, scale: 8 }),
  swapFee: numeric("swap_fee", { precision: 18, scale: 8 }),
  swapPriceImpact: numeric("swap_price_impact", { precision: 8, scale: 4 }),
  swapEstimatedOutput: numeric("swap_estimated_output", { precision: 18, scale: 8 }),
  swapRoute: text("swap_route"),
  payoutTxHashes: jsonb("payout_tx_hashes").$type<Array<{ destination: string; txHash: string; amount: string }>>(),
  payoutAttempts: integer("payout_attempts").notNull().default(0),
  payoutError: text("payout_error"),
  payoutCompletedAt: timestamp("payout_completed_at"),
  payoutStartedAt: timestamp("payout_started_at"),
  referralCode: text("referral_code"),
  webhookUrl: text("webhook_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("mix_orders_status_idx").on(table.status),
  index("mix_orders_currency_idx").on(table.currency),
  index("mix_orders_created_at_idx").on(table.createdAt),
]);

export const stakes = pgTable("stakes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  sessionCode: varchar("session_code", { length: 12 }).notNull().unique(),
  currency: text("currency").notNull(),
  amount: numeric("amount", { precision: 18, scale: 8 }).notNull(),
  rewardBalance: numeric("reward_balance", { precision: 18, scale: 8 }).notNull().default("0"),
  status: text("status").notNull().default("pending"),
  depositAddress: text("deposit_address").notNull(),
  stakerAddress: text("staker_address"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("stakes_currency_status_idx").on(table.currency, table.status),
  index("stakes_status_idx").on(table.status),
]);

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
}, (table) => [
  index("owner_fees_order_idx").on(table.mixOrderId),
  index("owner_fees_currency_idx").on(table.currency),
]);

export const referralCodes = pgTable("referral_codes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: varchar("code", { length: 12 }).notNull().unique(),
  discountPercent: numeric("discount_percent", { precision: 5, scale: 2 }).notNull().default("10"),
  usageCount: integer("usage_count").notNull().default(0),
  totalDiscountGiven: numeric("total_discount_given", { precision: 18, scale: 8 }).notNull().default("0"),
  isActive: text("is_active").notNull().default("true"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const webhookDeliveries = pgTable("webhook_deliveries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  mixOrderId: varchar("mix_order_id").notNull(),
  webhookUrl: text("webhook_url").notNull(),
  status: text("status").notNull().default("pending"),
  attempts: integer("attempts").notNull().default(0),
  lastAttemptAt: timestamp("last_attempt_at"),
  deliveredAt: timestamp("delivered_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("webhook_deliveries_order_idx").on(table.mixOrderId),
  index("webhook_deliveries_status_idx").on(table.status),
]);

export const derivationIndexes = pgTable("derivation_indexes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  currency: text("currency").notNull(),
  derivationIndex: integer("derivation_index").notNull(),
  address: text("address").notNull(),
  orderId: varchar("order_id"),
  stakeId: varchar("stake_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
}, (table) => [
  index("derivation_indexes_currency_idx").on(table.currency),
  index("derivation_indexes_address_idx").on(table.address),
  uniqueIndex("derivation_indexes_currency_index_unique").on(table.currency, table.derivationIndex),
]);

export type DerivationIndex = typeof derivationIndexes.$inferSelect;

export const depositTransactions = pgTable("deposit_transactions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id"),
  stakeId: varchar("stake_id"),
  currency: text("currency").notNull(),
  address: text("address").notNull(),
  amountDetected: numeric("amount_detected", { precision: 18, scale: 8 }).notNull().default("0"),
  confirmations: integer("confirmations").notNull().default(0),
  requiredConfirmations: integer("required_confirmations").notNull(),
  confirmed: text("confirmed").notNull().default("false"),
  detectedAtBlock: integer("detected_at_block"),
  txHash: text("tx_hash"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => [
  index("deposit_tx_order_idx").on(table.orderId),
  index("deposit_tx_stake_idx").on(table.stakeId),
  index("deposit_tx_confirmed_idx").on(table.confirmed),
  index("deposit_tx_address_idx").on(table.address),
  uniqueIndex("deposit_tx_order_unique_idx").on(table.orderId).where(sql`order_id IS NOT NULL`),
  uniqueIndex("deposit_tx_stake_unique_idx").on(table.stakeId).where(sql`stake_id IS NOT NULL`),
]);

export type DepositTransaction = typeof depositTransactions.$inferSelect;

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
  swapOutputToken: z.string().optional(),
  referralCode: z.string().max(12).optional(),
  webhookUrl: z.string().url().optional(),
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
export type ReferralCode = typeof referralCodes.$inferSelect;
export type WebhookDelivery = typeof webhookDeliveries.$inferSelect;

export * from "./models/chat";
