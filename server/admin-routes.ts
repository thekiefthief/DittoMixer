import type { Express } from "express";
import { db } from "./db";
import { mixOrders, stakes, liquidityPool, ownerFees, referralCodes, webhookDeliveries, depositTransactions } from "@shared/schema";
import { sql, eq, desc, and } from "drizzle-orm";
import { SUPPORTED_CURRENCIES, CURRENCY_REGISTRY } from "@shared/currencies";
import { randomBytes } from "crypto";
import { storage } from "./storage";
import { getConnectionCount } from "./websocket";
import { maskAddress, decrypt, decryptJsonArray } from "./encryption";
import { blockchainService } from "./blockchain/index";
import { depositMonitor } from "./deposit-monitor";
import { payoutService } from "./payout-service";
import { createLogger } from "./logger";

const logger = createLogger("admin");

export function validateAdminKeys(): void {
  if (!process.env.ADMIN_KEY) {
    logger.warn("ADMIN_KEY not set — admin endpoints will reject all requests until configured.");
  }
  if (!process.env.SUPERADMIN_KEY) {
    logger.warn("SUPERADMIN_KEY not set — superadmin endpoints will reject all requests until configured.");
  }
}

function getAdminKey(): string {
  return process.env.ADMIN_KEY || "";
}

function getSuperAdminKey(): string {
  return process.env.SUPERADMIN_KEY || "";
}

function requireAdmin(req: any, res: any, next: any) {
  const key = req.headers["x-admin-key"];
  if (!key || key !== getAdminKey()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function requireSuperAdmin(req: any, res: any, next: any) {
  const key = req.headers["x-superadmin-key"];
  if (!key || key !== getSuperAdminKey()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
}

function safeDecrypt(value: string): string {
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

function safeDecryptJsonArray(arr: string[]): string[] {
  if (arr.length === 1) {
    try {
      return decryptJsonArray(arr[0]);
    } catch {
      return arr;
    }
  }
  return arr;
}

function maskOrderForAdmin(order: any) {
  const destinations = order.destinationAddresses as string[];
  let decryptedDestinations: string[];
  if (destinations.length === 1) {
    try {
      decryptedDestinations = decryptJsonArray(destinations[0]);
    } catch {
      decryptedDestinations = destinations;
    }
  } else {
    decryptedDestinations = destinations;
  }

  return {
    ...order,
    depositAddress: maskAddress(safeDecrypt(order.depositAddress)),
    destinationAddresses: decryptedDestinations.map((a: string) => maskAddress(a)),
    webhookUrl: order.webhookUrl ? maskAddress(safeDecrypt(order.webhookUrl)) : null,
  };
}

export function registerAdminRoutes(app: Express): void {
  app.get("/api/admin/stats", requireAdmin, async (_req, res) => {
    try {
      const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(mixOrders);
      const [activeOrderCount] = await db.select({ count: sql<number>`count(*)` }).from(mixOrders).where(sql`status != 'completed' AND status != 'failed'`);
      const [stakeCount] = await db.select({ count: sql<number>`count(*)` }).from(stakes).where(eq(stakes.status, "active"));
      const [totalVolume] = await db.select({ total: sql<string>`COALESCE(sum(amount::numeric), 0)` }).from(mixOrders);
      const [totalFees] = await db.select({ total: sql<string>`COALESCE(sum(amount::numeric), 0)` }).from(ownerFees);

      const poolStats = await storage.getPoolStatsWithProviders();
      const pools: Record<string, any> = {};
      for (const key of SUPPORTED_CURRENCIES) {
        const stat = poolStats.find(p => p.currency === key);
        pools[key] = {
          totalStaked: stat?.totalStaked || "0",
          totalRewards: stat?.totalRewards || "0",
          providers: stat?.providers || 0,
        };
      }

      const recentOrders = await db.select().from(mixOrders).orderBy(desc(mixOrders.createdAt)).limit(10);
      const recentOrderIds = recentOrders.map(o => o.id);
      const orderDepositProgress = await depositMonitor.getDepositProgressForOrders(recentOrderIds);

      const statusCounts = await db.select({
        status: mixOrders.status,
        count: sql<number>`count(*)`,
      }).from(mixOrders).groupBy(mixOrders.status);

      const currencyVolume = await db.select({
        currency: mixOrders.currency,
        total: sql<string>`COALESCE(sum(amount::numeric), 0)`,
        count: sql<number>`count(*)`,
      }).from(mixOrders).groupBy(mixOrders.currency);

      return res.json({
        overview: {
          totalOrders: Number(orderCount.count),
          activeOrders: Number(activeOrderCount.count),
          activeStakes: Number(stakeCount.count),
          totalVolumeMixed: totalVolume.total,
          totalOwnerFees: totalFees.total,
          websocketConnections: getConnectionCount(),
        },
        statusBreakdown: statusCounts.reduce((acc: Record<string, number>, s) => {
          acc[s.status] = Number(s.count);
          return acc;
        }, {}),
        currencyVolume: currencyVolume.map(cv => ({
          currency: cv.currency,
          totalVolume: cv.total,
          orderCount: Number(cv.count),
        })),
        blockchainProviders: blockchainService.getProviderSummary(),
        depositMonitor: depositMonitor.getStats(),
        payoutService: payoutService.getStats(),
        pools,
        recentOrders: recentOrders.map(o => {
          const masked = maskOrderForAdmin(o);
          const progress = orderDepositProgress.get(o.id);
          return {
            sessionCode: o.sessionCode,
            currency: o.currency,
            amount: o.amount,
            status: o.status,
            depositAddress: masked.depositAddress,
            destinationAddresses: masked.destinationAddresses,
            outputCurrency: o.outputCurrency,
            swapOutputToken: o.swapOutputToken,
            swapRate: o.swapRate,
            swapFee: o.swapFee,
            swapPriceImpact: o.swapPriceImpact,
            swapEstimatedOutput: o.swapEstimatedOutput,
            swapRoute: o.swapRoute,
            totalReceived: o.totalReceived,
            payoutTxHashes: o.payoutTxHashes,
            payoutAttempts: o.payoutAttempts,
            payoutError: o.payoutError,
            payoutCompletedAt: o.payoutCompletedAt,
            createdAt: o.createdAt,
            depositProgress: progress ? {
              amountDetected: progress.amountDetected,
              expectedAmount: progress.expectedAmount,
              confirmations: progress.confirmations,
              requiredConfirmations: progress.requiredConfirmations,
              confirmed: progress.confirmed,
            } : null,
          };
        }),
      });
    } catch (error) {
      logger.error("Admin stats error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch admin stats" });
    }
  });

  app.get("/api/admin/blockchain-health", requireAdmin, async (_req, res) => {
    try {
      const results = await blockchainService.runHealthChecks();
      return res.json({
        providers: results,
        summary: blockchainService.getProviderSummary(),
      });
    } catch (error) {
      logger.error("Blockchain health check error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to run health checks" });
    }
  });

  app.post("/api/admin/referral", requireAdmin, async (req, res) => {
    try {
      const { discountPercent } = req.body;
      const discount = Math.min(50, Math.max(1, Number(discountPercent) || 10));
      const code = randomBytes(4).toString("hex").toUpperCase();

      const [result] = await db.insert(referralCodes).values({
        code,
        discountPercent: discount.toString(),
      }).returning();

      return res.status(201).json(result);
    } catch (error) {
      logger.error("Create referral error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to create referral code" });
    }
  });

  app.get("/api/admin/referrals", requireAdmin, async (_req, res) => {
    try {
      const codes = await db.select().from(referralCodes).orderBy(desc(referralCodes.createdAt));
      return res.json(codes);
    } catch (error) {
      logger.error("List referrals error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to list referral codes" });
    }
  });

  app.patch("/api/admin/referral/:code/toggle", requireAdmin, async (req, res) => {
    try {
      const existing = await db.select().from(referralCodes).where(eq(referralCodes.code, req.params.code));
      if (existing.length === 0) {
        return res.status(404).json({ message: "Referral code not found" });
      }
      const newStatus = existing[0].isActive === "true" ? "false" : "true";
      const [updated] = await db.update(referralCodes)
        .set({ isActive: newStatus })
        .where(eq(referralCodes.code, req.params.code))
        .returning();
      return res.json(updated);
    } catch (error) {
      logger.error("Toggle referral error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to toggle referral code" });
    }
  });

  app.get("/api/admin/webhooks", requireAdmin, async (_req, res) => {
    try {
      const deliveries = await db.select().from(webhookDeliveries).orderBy(desc(webhookDeliveries.createdAt)).limit(50);
      const masked = deliveries.map(d => ({
        ...d,
        webhookUrl: maskAddress(safeDecrypt(d.webhookUrl)),
      }));
      return res.json(masked);
    } catch (error) {
      logger.error("List webhooks error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to list webhook deliveries" });
    }
  });

  app.post("/api/admin/order/:sessionCode/status", requireAdmin, async (req, res) => {
    try {
      const { status } = req.body;
      const validStatuses = ["pending", "received", "mixing", "sending", "completed", "failed"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
      }

      const order = await storage.getMixOrderBySessionCode(req.params.sessionCode);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      const updated = await storage.updateMixOrderStatus(order.id, status);

      const { broadcastOrderUpdate } = await import("./websocket");
      broadcastOrderUpdate(order.sessionCode, updated);

      if (status === "completed" && order.webhookUrl) {
        const { deliverWebhook } = await import("./webhook-service");
        deliverWebhook(order.id, order.webhookUrl, { sessionCode: order.sessionCode, status: "completed", order: updated });
      }

      return res.json(updated);
    } catch (error) {
      logger.error("Update order status error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to update order status" });
    }
  });

  app.post("/api/admin/deposit/confirm", requireAdmin, async (req, res) => {
    try {
      const { sessionCode, amount, txHash } = req.body;
      if (!sessionCode || !amount) {
        return res.status(400).json({ message: "sessionCode and amount are required" });
      }

      const [order] = await db.select().from(mixOrders).where(eq(mixOrders.sessionCode, sessionCode));
      if (order) {
        if (order.status !== "pending") {
          return res.status(400).json({ message: "Only pending orders can be manually confirmed" });
        }

        const Decimal = (await import("decimal.js")).default;
        const depositAmount = new Decimal(amount);

        await db.insert(depositTransactions).values({
          orderId: order.id,
          currency: order.currency,
          address: "manual-confirmation",
          amountDetected: depositAmount.toFixed(8),
          confirmations: 10,
          requiredConfirmations: 10,
          confirmed: "true",
          detectedAtBlock: 0,
          txHash: txHash || null,
          updatedAt: new Date(),
        }).onConflictDoNothing();

        await db.update(mixOrders)
          .set({ status: "mixing", totalReceived: depositAmount.toFixed(8) })
          .where(eq(mixOrders.id, order.id));
        const { broadcastOrderUpdate } = await import("./websocket");
        const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
        if (updated) broadcastOrderUpdate(updated.sessionCode, updated);

        return res.json({ message: `Order deposit manually confirmed for ${sessionCode}`, amount: depositAmount.toFixed(8) });
      }

      const [stake] = await db.select().from(stakes).where(eq(stakes.sessionCode, sessionCode));
      if (stake) {
        if (stake.status !== "pending") {
          return res.status(400).json({ message: "Only pending stakes can be manually confirmed" });
        }

        const Decimal = (await import("decimal.js")).default;
        const depositAmount = new Decimal(amount);

        await db.insert(depositTransactions).values({
          stakeId: stake.id,
          currency: stake.currency,
          address: "manual-confirmation",
          amountDetected: depositAmount.toFixed(8),
          confirmations: 10,
          requiredConfirmations: 10,
          confirmed: "true",
          detectedAtBlock: 0,
          txHash: txHash || null,
          updatedAt: new Date(),
        }).onConflictDoNothing();

        await depositMonitor.manualConfirmStake(stake.id, depositAmount);
        return res.json({ message: `Stake deposit manually confirmed for ${sessionCode}`, amount: depositAmount.toFixed(8) });
      }

      return res.status(404).json({ message: "Order or stake not found" });
    } catch (error) {
      logger.error("Manual deposit confirm error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to confirm deposit" });
    }
  });

  app.post("/api/admin/payout/complete", requireAdmin, async (req, res) => {
    try {
      const { sessionCode, txHashes } = req.body;
      if (!sessionCode || !txHashes || !Array.isArray(txHashes) || txHashes.length === 0) {
        return res.status(400).json({ message: "sessionCode and non-empty txHashes array are required" });
      }

      for (const tx of txHashes) {
        if (!tx || typeof tx !== "object" || !tx.destination || !tx.txHash || !tx.amount) {
          return res.status(400).json({ message: "Each txHash entry must have destination, txHash, and amount fields" });
        }
      }

      const [order] = await db.select().from(mixOrders).where(eq(mixOrders.sessionCode, sessionCode));
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      if (order.status !== "sending" && order.status !== "mixing" && order.status !== "received") {
        return res.status(400).json({ message: `Cannot complete payout for order in '${order.status}' status` });
      }

      await payoutService.manualCompletePayout(order.id, txHashes);

      const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
      if (updated) {
        const { broadcastOrderUpdate } = await import("./websocket");
        broadcastOrderUpdate(updated.sessionCode, updated);
      }

      if (order.webhookUrl) {
        try {
          const { deliverWebhook } = await import("./webhook-service");
          deliverWebhook(order.id, safeDecrypt(order.webhookUrl), {
            sessionCode: order.sessionCode,
            status: "completed",
            payoutTxHashes: txHashes,
          });
        } catch {}
      }

      return res.json({ message: `Payout manually completed for ${sessionCode}`, txHashes });
    } catch (error) {
      logger.error("Manual payout complete error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to complete payout" });
    }
  });

  app.get("/api/superadmin/orders", requireSuperAdmin, async (_req, res) => {
    try {
      const orders = await db.select().from(mixOrders).orderBy(desc(mixOrders.createdAt)).limit(50);
      const decrypted = orders.map(o => {
        const destinations = o.destinationAddresses as string[];
        return {
          ...o,
          depositAddress: safeDecrypt(o.depositAddress),
          destinationAddresses: safeDecryptJsonArray(destinations),
          webhookUrl: o.webhookUrl ? safeDecrypt(o.webhookUrl) : null,
        };
      });
      return res.json(decrypted);
    } catch (error) {
      logger.error("Superadmin orders error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.get("/api/superadmin/stakes", requireSuperAdmin, async (_req, res) => {
    try {
      const allStakes = await db.select().from(stakes).orderBy(desc(stakes.createdAt)).limit(50);
      const decrypted = allStakes.map(s => ({
        ...s,
        depositAddress: safeDecrypt(s.depositAddress),
        stakerAddress: s.stakerAddress ? safeDecrypt(s.stakerAddress) : null,
      }));
      return res.json(decrypted);
    } catch (error) {
      logger.error("Superadmin stakes error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch stakes" });
    }
  });

  app.get("/api/superadmin/fees", requireSuperAdmin, async (_req, res) => {
    try {
      const fees = await db.select().from(ownerFees).orderBy(desc(ownerFees.createdAt)).limit(50);
      const decrypted = fees.map(f => ({
        ...f,
        ownerWallet: safeDecrypt(f.ownerWallet),
      }));
      return res.json(decrypted);
    } catch (error) {
      logger.error("Superadmin fees error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch fees" });
    }
  });

  app.get("/api/superadmin/stats", requireSuperAdmin, async (_req, res) => {
    try {
      const [orderCount] = await db.select({ count: sql<number>`count(*)` }).from(mixOrders);
      const [stakeCount] = await db.select({ count: sql<number>`count(*)` }).from(stakes);
      const [feeCount] = await db.select({ count: sql<number>`count(*)` }).from(ownerFees);
      return res.json({
        totalOrders: Number(orderCount.count),
        totalStakes: Number(stakeCount.count),
        totalFees: Number(feeCount.count),
      });
    } catch (error) {
      logger.error("Superadmin stats error", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch superadmin stats" });
    }
  });
}
