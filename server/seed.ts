import { storage } from "./storage";
import { db } from "./db";
import { mixOrders } from "@shared/schema";
import { sql } from "drizzle-orm";

export async function seedDatabase() {
  const existingOrders = await db.select({ count: sql<number>`count(*)` }).from(mixOrders);
  if (existingOrders[0] && Number(existingOrders[0].count) > 0) {
    return;
  }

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
    },
  ];

  for (const order of seedOrders) {
    await storage.createMixOrder(order);
  }
}
