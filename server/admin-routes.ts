import type { Express } from "express";
import { db } from "./db";
import { mixOrders, stakes, liquidityPool, ownerFees, referralCodes, webhookDeliveries } from "@shared/schema";
import { sql, eq, desc, and } from "drizzle-orm";
import { SUPPORTED_CURRENCIES, CURRENCY_REGISTRY } from "@shared/currencies";
import { randomBytes } from "crypto";
import { storage } from "./storage";
import { getConnectionCount } from "./websocket";

const ADMIN_KEY = process.env.ADMIN_KEY || "cryptoshaker-admin-2024";

function requireAdmin(req: any, res: any, next: any) {
  const key = req.headers["x-admin-key"] || req.query.adminKey;
  if (key !== ADMIN_KEY) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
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
        pools,
        recentOrders: recentOrders.map(o => ({
          sessionCode: o.sessionCode,
          currency: o.currency,
          amount: o.amount,
          status: o.status,
          outputCurrency: o.outputCurrency,
          swapOutputToken: o.swapOutputToken,
          swapRate: o.swapRate,
          swapFee: o.swapFee,
          swapPriceImpact: o.swapPriceImpact,
          swapEstimatedOutput: o.swapEstimatedOutput,
          swapRoute: o.swapRoute,
          createdAt: o.createdAt,
        })),
      });
    } catch (error) {
      console.error("Admin stats error:", error);
      return res.status(500).json({ message: "Failed to fetch admin stats" });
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
      console.error("Create referral error:", error);
      return res.status(500).json({ message: "Failed to create referral code" });
    }
  });

  app.get("/api/admin/referrals", requireAdmin, async (_req, res) => {
    try {
      const codes = await db.select().from(referralCodes).orderBy(desc(referralCodes.createdAt));
      return res.json(codes);
    } catch (error) {
      console.error("List referrals error:", error);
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
      console.error("Toggle referral error:", error);
      return res.status(500).json({ message: "Failed to toggle referral code" });
    }
  });

  app.get("/api/admin/webhooks", requireAdmin, async (_req, res) => {
    try {
      const deliveries = await db.select().from(webhookDeliveries).orderBy(desc(webhookDeliveries.createdAt)).limit(50);
      return res.json(deliveries);
    } catch (error) {
      console.error("List webhooks error:", error);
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
      console.error("Update order status error:", error);
      return res.status(500).json({ message: "Failed to update order status" });
    }
  });
}
