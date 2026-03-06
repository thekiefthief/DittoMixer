import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createMixRequestSchema } from "@shared/schema";
import { randomBytes } from "crypto";

function generateSessionCode(): string {
  return randomBytes(6).toString("hex").toUpperCase().slice(0, 12);
}

function generateDepositAddress(currency: string): string {
  const prefix = currency === "btc" ? "bc1q" : "0x";
  const chars = "abcdef0123456789";
  const length = currency === "btc" ? 38 : 40;
  let addr = prefix;
  for (let i = 0; i < length - prefix.length; i++) {
    addr += chars[Math.floor(Math.random() * chars.length)];
  }
  return addr;
}

const FEE_RATE = 0.015;
const NETWORK_FEES: Record<string, number> = { btc: 0.00005, eth: 0.002 };
const MIN_AMOUNTS: Record<string, number> = { btc: 0.001, eth: 0.01 };

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.post("/api/mix", async (req, res) => {
    try {
      const parsed = createMixRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid request" });
      }

      const { currency, amount, destinationAddresses, delayMinutes } = parsed.data;
      const amountNum = parseFloat(amount);

      if (amountNum < MIN_AMOUNTS[currency]) {
        return res.status(400).json({ message: `Minimum amount is ${MIN_AMOUNTS[currency]} ${currency.toUpperCase()}` });
      }
      const serviceFee = (amountNum * FEE_RATE).toFixed(8);
      const networkFee = NETWORK_FEES[currency].toFixed(8);

      const sessionCode = generateSessionCode();
      const depositAddress = generateDepositAddress(currency);

      const order = await storage.createMixOrder({
        sessionCode,
        currency,
        amount,
        serviceFee,
        networkFee,
        status: "pending",
        depositAddress,
        destinationAddresses,
        delayMinutes,
      });

      return res.status(201).json(order);
    } catch (error) {
      console.error("Error creating mix order:", error);
      return res.status(500).json({ message: "Failed to create mix order" });
    }
  });

  app.get("/api/mix/:sessionCode", async (req, res) => {
    try {
      const order = await storage.getMixOrderBySessionCode(req.params.sessionCode);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      return res.json(order);
    } catch (error) {
      console.error("Error fetching mix order:", error);
      return res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  return httpServer;
}
