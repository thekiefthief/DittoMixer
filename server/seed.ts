import { storage } from "./storage";
import { db } from "./db";
import { mixOrders, stakes, liquidityPool } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const isProduction = process.env.NODE_ENV === "production";
  const seedExplicit = process.env.SEED_DB === "true";

  if (isProduction && !seedExplicit) {
    return;
  }

  const existingPools = await db.select({ count: sql<number>`count(*)` }).from(liquidityPool);
  if (existingPools[0] && Number(existingPools[0].count) > 0) {
    return;
  }

  const existingOrders = await db.select({ count: sql<number>`count(*)` }).from(mixOrders);
  const existingStakes = await db.select({ count: sql<number>`count(*)` }).from(stakes);

  if (Number(existingOrders[0]?.count) === 0) {
    const seedOrders = [
      {
        sessionCode: "A3F7B2C9D1E4",
        currency: "btc",
        amount: "0.25000000",
        serviceFee: "0.00375000",
        networkFee: "0.00005000",
        status: "completed",
        depositAddress: "bc1q8f9g2h4k5m6n7p8r9s0t1u2v3w4x5y6z7a8b9c0",
        destinationAddresses: [
          "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh",
          "bc1q9h5t3v7p2z0x8y6w4r1e5d3c7b9n0m2k4j6f8g",
        ],
        delayMinutes: 60,
        outputCurrency: "btc",
      },
      {
        sessionCode: "E5H8K2M4N7P9",
        currency: "eth",
        amount: "5.00000000",
        serviceFee: "0.07500000",
        networkFee: "0.00200000",
        status: "mixing",
        depositAddress: "0x742d35cc6634c0532925a3b844bc9e7595f2bd38",
        destinationAddresses: [
          "0x1234567890abcdef1234567890abcdef12345678",
          "0xabcdef1234567890abcdef1234567890abcdef12",
          "0x9876543210fedcba9876543210fedcba98765432",
        ],
        delayMinutes: 120,
        outputCurrency: "eth",
      },
      {
        sessionCode: "R3T6W9Y2B5D8",
        currency: "btc",
        amount: "1.50000000",
        serviceFee: "0.02250000",
        networkFee: "0.00005000",
        status: "pending",
        depositAddress: "bc1q3e5r7t9y1u3i5o7p9a1s3d5f7g9h1j3k5l7z9x",
        destinationAddresses: [
          "bc1qm34lsc65zpw79lxes69zkqmk6ee3ewf0j77s3h",
        ],
        delayMinutes: 240,
        outputCurrency: "btc",
      },
    ];

    for (const order of seedOrders) {
      await storage.createMixOrder(order);
    }
  }

  if (Number(existingStakes[0]?.count) === 0) {
    const seedStakes = [
      {
        sessionCode: "STK1A2B3C4D5",
        currency: "btc",
        amount: "2.50000000",
        status: "active",
        depositAddress: "bc1qstake1a2b3c4d5e6f7g8h9i0j1k2l3m4n5o6p",
      },
      {
        sessionCode: "STK6E7F8G9H0",
        currency: "eth",
        amount: "15.00000000",
        status: "active",
        depositAddress: "0xstake6e7f8g9h0i1j2k3l4m5n6o7p8q9r0s1t2u3",
      },
      {
        sessionCode: "STK9X8Y7Z6W5",
        currency: "btc",
        amount: "1.00000000",
        status: "withdrawn",
        depositAddress: "bc1qstake9x8y7z6w5v4u3t2s1r0q9p8o7n6m5l4k3",
      },
    ];

    for (const stake of seedStakes) {
      await storage.createStake(stake);
    }
  }

  await storage.upsertLiquidityPool("btc", "2.50000000", "0.00187500");
  await storage.upsertLiquidityPool("eth", "15.00000000", "0.03750000");
}
