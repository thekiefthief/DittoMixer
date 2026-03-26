import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createMixRequestSchema, createStakeRequestSchema } from "@shared/schema";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS, MIN_STAKE_AMOUNTS, FEE_SPLIT, OWNER_WALLET } from "@shared/constants";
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

async function distributeFeeToProviders(currency: string, totalProviderFee: number): Promise<void> {
  const activeStakes = await storage.getActiveStakesByCurrency(currency);
  if (activeStakes.length === 0) return;

  const totalStaked = activeStakes.reduce((sum, s) => sum + parseFloat(s.amount), 0);
  if (totalStaked <= 0) return;

  for (const stake of activeStakes) {
    const share = parseFloat(stake.amount) / totalStaked;
    const reward = totalProviderFee * share;
    const newBalance = (parseFloat(stake.rewardBalance) + reward).toFixed(8);
    await storage.updateStakeRewardBalance(stake.id, newBalance);
  }

  const pool = await storage.getLiquidityPool(currency);
  const currentRewards = pool ? parseFloat(pool.totalRewards) : 0;
  const currentStaked = pool ? pool.totalStaked : "0";
  await storage.upsertLiquidityPool(
    currency,
    currentStaked,
    (currentRewards + totalProviderFee).toFixed(8)
  );
}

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

      const { currency, amount, destinationAddresses, delayMinutes, outputCurrency } = parsed.data;
      const amountNum = parseFloat(amount);

      if (amountNum < MIN_AMOUNTS[currency]) {
        return res.status(400).json({ message: `Minimum amount is ${MIN_AMOUNTS[currency]} ${currency.toUpperCase()}` });
      }

      const outCurrency = outputCurrency || currency;

      if (outCurrency !== currency) {
        const estimatedPayout = amountNum - (amountNum * FEE_RATE) - NETWORK_FEES[currency];
        const outPool = await storage.getLiquidityPool(outCurrency);
        const availableLiquidity = outPool ? parseFloat(outPool.totalStaked) : 0;
        if (availableLiquidity < estimatedPayout) {
          return res.status(400).json({
            message: `Insufficient ${outCurrency.toUpperCase()} liquidity in pool. Available: ${availableLiquidity.toFixed(8)} ${outCurrency.toUpperCase()}`,
          });
        }
      }

      if (outCurrency !== currency) {
        for (const addr of destinationAddresses) {
          if (outCurrency === "btc") {
            if (!/^(bc1|1|3)[a-zA-HJ-NP-Z0-9]{25,62}$/.test(addr)) {
              return res.status(400).json({ message: `Invalid BTC address: ${addr}` });
            }
          } else {
            if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
              return res.status(400).json({ message: `Invalid ETH address: ${addr}` });
            }
          }
        }
      } else {
        for (const addr of destinationAddresses) {
          if (currency === "btc") {
            if (!/^(bc1|1|3)[a-zA-HJ-NP-Z0-9]{25,62}$/.test(addr)) {
              return res.status(400).json({ message: `Invalid BTC address: ${addr}` });
            }
          } else {
            if (!/^0x[a-fA-F0-9]{40}$/.test(addr)) {
              return res.status(400).json({ message: `Invalid ETH address: ${addr}` });
            }
          }
        }
      }

      const serviceFee = (amountNum * FEE_RATE).toFixed(8);
      const networkFee = NETWORK_FEES[currency].toFixed(8);
      const sessionCode = generateSessionCode();
      const depositAddress = generateDepositAddress(currency);
      const totalReceived = (amountNum - parseFloat(serviceFee) - parseFloat(networkFee)).toFixed(8);
      const payoutAmount = parseFloat(totalReceived);

      const order = await storage.createMixOrder({
        sessionCode,
        currency,
        amount,
        serviceFee,
        networkFee,
        totalReceived,
        status: "pending",
        depositAddress,
        destinationAddresses,
        delayMinutes,
        outputCurrency: outCurrency,
      });

      const totalFee = parseFloat(serviceFee);
      const providerFee = totalFee * FEE_SPLIT;
      const ownerFee = totalFee * (1 - FEE_SPLIT);

      await distributeFeeToProviders(outCurrency, providerFee);
      await storage.recordOwnerFee(
        order.id,
        outCurrency,
        ownerFee.toFixed(8),
        OWNER_WALLET[outCurrency] || OWNER_WALLET.btc
      );

      if (outCurrency !== currency) {
        const outPool = await storage.getLiquidityPool(outCurrency);
        if (outPool) {
          const newOutStaked = Math.max(0, parseFloat(outPool.totalStaked) - payoutAmount).toFixed(8);
          await storage.upsertLiquidityPool(outCurrency, newOutStaked, outPool.totalRewards);
        }

        const inPool = await storage.getLiquidityPool(currency);
        const inStaked = inPool ? parseFloat(inPool.totalStaked) : 0;
        const inRewards = inPool ? inPool.totalRewards : "0";
        await storage.upsertLiquidityPool(
          currency,
          (inStaked + amountNum).toFixed(8),
          inRewards
        );
      }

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

  app.post("/api/stake", async (req, res) => {
    try {
      const parsed = createStakeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid request" });
      }

      const { currency, amount } = parsed.data;
      const amountNum = parseFloat(amount);

      if (amountNum < MIN_STAKE_AMOUNTS[currency]) {
        return res.status(400).json({ message: `Minimum stake is ${MIN_STAKE_AMOUNTS[currency]} ${currency.toUpperCase()}` });
      }

      const sessionCode = generateSessionCode();
      const depositAddress = generateDepositAddress(currency);

      const stake = await storage.createStake({
        sessionCode,
        currency,
        amount,
        status: "active",
        depositAddress,
      });

      const pool = await storage.getLiquidityPool(currency);
      const currentStaked = pool ? parseFloat(pool.totalStaked) : 0;
      const currentRewards = pool ? pool.totalRewards : "0";
      await storage.upsertLiquidityPool(
        currency,
        (currentStaked + amountNum).toFixed(8),
        currentRewards
      );

      return res.status(201).json(stake);
    } catch (error) {
      console.error("Error creating stake:", error);
      return res.status(500).json({ message: "Failed to create stake" });
    }
  });

  app.get("/api/stake/:sessionCode", async (req, res) => {
    try {
      const stake = await storage.getStakeBySessionCode(req.params.sessionCode);
      if (!stake) {
        return res.status(404).json({ message: "Stake not found" });
      }
      return res.json(stake);
    } catch (error) {
      console.error("Error fetching stake:", error);
      return res.status(500).json({ message: "Failed to fetch stake" });
    }
  });

  app.post("/api/stake/:sessionCode/withdraw", async (req, res) => {
    try {
      const stake = await storage.getStakeBySessionCode(req.params.sessionCode);
      if (!stake) {
        return res.status(404).json({ message: "Stake not found" });
      }
      if (stake.status !== "active") {
        return res.status(400).json({ message: "Stake has already been withdrawn" });
      }

      const withdrawn = await storage.withdrawStake(stake.id);

      const pool = await storage.getLiquidityPool(stake.currency);
      if (pool) {
        const newTotal = Math.max(0, parseFloat(pool.totalStaked) - parseFloat(stake.amount)).toFixed(8);
        await storage.upsertLiquidityPool(stake.currency, newTotal, pool.totalRewards);
      }

      return res.json(withdrawn);
    } catch (error) {
      console.error("Error withdrawing stake:", error);
      return res.status(500).json({ message: "Failed to withdraw stake" });
    }
  });

  app.get("/api/pool", async (req, res) => {
    try {
      const pools = await storage.getAllLiquidityPools();
      const btcPool = pools.find(p => p.currency === "btc");
      const ethPool = pools.find(p => p.currency === "eth");

      const btcProviders = await storage.getActiveStakeCount("btc");
      const ethProviders = await storage.getActiveStakeCount("eth");

      return res.json({
        btc: {
          totalStaked: btcPool?.totalStaked || "0",
          totalRewards: btcPool?.totalRewards || "0",
          providers: btcProviders,
        },
        eth: {
          totalStaked: ethPool?.totalStaked || "0",
          totalRewards: ethPool?.totalRewards || "0",
          providers: ethProviders,
        },
      });
    } catch (error) {
      console.error("Error fetching pool stats:", error);
      return res.status(500).json({ message: "Failed to fetch pool stats" });
    }
  });

  return httpServer;
}
