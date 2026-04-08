import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createMixRequestSchema, createStakeRequestSchema } from "@shared/schema";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS, MIN_STAKE_AMOUNTS, FEE_SPLIT } from "@shared/constants";
import { getOwnerWallet } from "./owner-wallet";
import { getCurrency, SUPPORTED_CURRENCIES, CURRENCY_REGISTRY } from "@shared/currencies";
import { randomBytes } from "crypto";
import { registerAIRoutes } from "./ai-routes";
import { registerAdminRoutes } from "./admin-routes";
import Decimal from "decimal.js";
import { db } from "./db";
import { referralCodes, mixOrders, stakes } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import { getSwapQuote, getSwapQuoteFromPlatformCurrency, getAllTokens, searchTokens, getPopularTokens } from "./uniswap-service";
import { depositMonitor } from "./deposit-monitor";
import { findTokenByAddress, isEvmCurrency, NON_EVM_CURRENCIES } from "@shared/uniswap-tokens";
import { walletService } from "./wallet";
import { isXmrWalletRpcAvailable } from "./wallet/derive-xmr";
import { createLogger } from "./logger";

const logger = createLogger("routes");

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

function generateSessionCode(): string {
  return randomBytes(6).toString("hex").toUpperCase().slice(0, 12);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  const BASE_URL = "https://dittotumbler.com";

  app.get("/sitemap.xml", (_req, res) => {
    const publicPages = [
      { loc: "/", changefreq: "daily", priority: "1.0" },
      { loc: "/mix", changefreq: "weekly", priority: "0.9" },
      { loc: "/status", changefreq: "weekly", priority: "0.6" },
      { loc: "/stake", changefreq: "weekly", priority: "0.8" },
      { loc: "/how-it-works", changefreq: "monthly", priority: "0.7" },
      { loc: "/coins", changefreq: "monthly", priority: "0.8" },
      { loc: "/coins/btc", changefreq: "monthly", priority: "0.8" },
      { loc: "/coins/eth", changefreq: "monthly", priority: "0.8" },
      { loc: "/coins/ltc", changefreq: "monthly", priority: "0.7" },
      { loc: "/coins/xmr", changefreq: "monthly", priority: "0.7" },
      { loc: "/coins/sol", changefreq: "monthly", priority: "0.7" },
      { loc: "/coins/usdt", changefreq: "monthly", priority: "0.7" },
      { loc: "/terms", changefreq: "yearly", priority: "0.3" },
      { loc: "/privacy", changefreq: "yearly", priority: "0.3" },
    ];

    const today = new Date().toISOString().split("T")[0];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${publicPages
  .map(
    (p) => `  <url>
    <loc>${BASE_URL}${p.loc}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
  )
  .join("\n")}
</urlset>`;

    res.header("Content-Type", "application/xml");
    res.send(xml);
  });

  app.get("/robots.txt", (_req, res) => {
    const robotsTxt = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /superadmin

Sitemap: ${BASE_URL}/sitemap.xml
`;
    res.header("Content-Type", "text/plain");
    res.send(robotsTxt);
  });

  app.post("/api/mix", async (req, res) => {
    try {
      const parsed = createMixRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid request" });
      }

      const { currency, amount, destinationAddresses, delayMinutes, outputCurrency, swapOutputToken, referralCode, webhookUrl } = parsed.data;

      if ((currency === "xmr" || (outputCurrency && outputCurrency === "xmr")) && !isXmrWalletRpcAvailable()) {
        const xmrReason = process.env.RPC_XMR_WALLET_URL
          ? "Monero wallet RPC is currently unreachable."
          : "Monero wallet RPC is not configured.";
        return res.status(400).json({ message: `XMR mixing is currently unavailable. ${xmrReason}` });
      }

      const amountDec = new Decimal(amount);

      let discountPercent = new Decimal(0);
      if (referralCode) {
        const [ref] = await db.select().from(referralCodes).where(eq(referralCodes.code, referralCode));
        if (ref && ref.isActive === "true") {
          discountPercent = new Decimal(ref.discountPercent);
        }
      }

      if (amountDec.lt(MIN_AMOUNTS[currency])) {
        return res.status(400).json({ message: `Minimum amount is ${MIN_AMOUNTS[currency]} ${currency.toUpperCase()}` });
      }

      const outCurrency = outputCurrency || currency;

      if (swapOutputToken) {
        if (!isEvmCurrency(currency)) {
          return res.status(400).json({ message: "DEX swap payouts are only available for EVM-based input currencies (ETH, USDT)" });
        }
        if (!findTokenByAddress(swapOutputToken)) {
          return res.status(400).json({ message: "Invalid swap output token address" });
        }
      }

      const isDexSwap = !!swapOutputToken && !!findTokenByAddress(swapOutputToken);
      const isPoolCrossCurrency = outCurrency !== currency && !isDexSwap;

      if (isPoolCrossCurrency) {
        const serviceFeeDec = amountDec.mul(FEE_RATE);
        const networkFeeDec = new Decimal(NETWORK_FEES[currency]);
        const estimatedPayout = amountDec.minus(serviceFeeDec).minus(networkFeeDec);
        const outPool = await storage.getLiquidityPool(outCurrency);
        const availableLiquidity = outPool ? new Decimal(outPool.totalStaked) : new Decimal(0);
        if (availableLiquidity.lt(estimatedPayout)) {
          return res.status(400).json({
            message: `Insufficient ${outCurrency.toUpperCase()} liquidity in pool. Available: ${availableLiquidity.toFixed(8)} ${outCurrency.toUpperCase()}`,
          });
        }
      }

      if (isDexSwap) {
        const ethAddrRegex = /^0x[a-fA-F0-9]{40}$/;
        for (const addr of destinationAddresses) {
          if (!ethAddrRegex.test(addr)) {
            return res.status(400).json({ message: `Invalid EVM address for DEX swap: ${addr}` });
          }
        }
      } else {
        const addrCurrency = outCurrency;
        const addrConfig = getCurrency(addrCurrency);
        for (const addr of destinationAddresses) {
          if (!addrConfig.addressRegex.test(addr)) {
            return res.status(400).json({ message: `Invalid ${addrConfig.symbol} address: ${addr}` });
          }
        }
      }

      const baseServiceFee = amountDec.mul(FEE_RATE);
      const discountAmount = baseServiceFee.mul(discountPercent).div(100);
      const serviceFeeDec = baseServiceFee.minus(discountAmount);
      const networkFeeDec = new Decimal(NETWORK_FEES[currency]);
      const totalReceivedDec = amountDec.minus(serviceFeeDec).minus(networkFeeDec);
      const sessionCode = generateSessionCode();
      const { address: depositAddress, derivationId } = await walletService.generateDepositAddress(currency);

      if (referralCode && discountPercent.gt(0)) {
        await db.update(referralCodes)
          .set({
            usageCount: sql`${referralCodes.usageCount} + 1`,
            totalDiscountGiven: sql`(${referralCodes.totalDiscountGiven}::numeric + ${discountAmount.toFixed(8)}::numeric)::text`,
          })
          .where(eq(referralCodes.code, referralCode));
      }

      const totalFeeDec = serviceFeeDec;
      const providerFeeDec = totalFeeDec.mul(FEE_SPLIT);
      const ownerFeeDec = totalFeeDec.mul(new Decimal(1).minus(FEE_SPLIT));

      const activeStakes = await storage.getActiveStakesByCurrency(outCurrency);
      const feeDistributions: Array<{ stakeId: string; newRewardBalance: string }> = [];

      if (activeStakes.length > 0) {
        const totalStaked = activeStakes.reduce((sum, s) => sum.plus(s.amount), new Decimal(0));
        if (totalStaked.gt(0)) {
          for (const stake of activeStakes) {
            const share = new Decimal(stake.amount).div(totalStaked);
            const reward = providerFeeDec.mul(share);
            const newBalance = new Decimal(stake.rewardBalance).plus(reward).toFixed(8);
            feeDistributions.push({ stakeId: stake.id, newRewardBalance: newBalance });
          }
        }
      }

      const poolUpdates: Array<{ currency: string; totalStaked: string; totalRewards: string }> = [];

      const feePoolCurrency = isDexSwap ? currency : outCurrency;
      const outPool = await storage.getLiquidityPool(feePoolCurrency);
      const currentRewards = outPool ? new Decimal(outPool.totalRewards) : new Decimal(0);
      const currentOutStaked = outPool ? new Decimal(outPool.totalStaked) : new Decimal(0);

      let swapQuoteData: { rate: string; fee: string; priceImpact: string; estimatedOutput: string; route: string } | null = null;

      if (isDexSwap) {
        try {
          const quote = await getSwapQuoteFromPlatformCurrency(currency, swapOutputToken!, totalReceivedDec.toFixed(8));
          swapQuoteData = {
            rate: quote.exchangeRate,
            fee: quote.swapFee,
            priceImpact: quote.priceImpact,
            estimatedOutput: quote.estimatedOutput,
            route: quote.route,
          };
        } catch (err) {
          return res.status(400).json({ message: `Swap quote failed: ${err instanceof Error ? err.message : String(err)}` });
        }

        poolUpdates.push({
          currency,
          totalStaked: currentOutStaked.toFixed(8),
          totalRewards: currentRewards.plus(providerFeeDec).toFixed(8),
        });
      } else if (isPoolCrossCurrency) {
        const newOutStaked = Decimal.max(0, currentOutStaked.minus(totalReceivedDec)).toFixed(8);
        poolUpdates.push({
          currency: outCurrency,
          totalStaked: newOutStaked,
          totalRewards: currentRewards.plus(providerFeeDec).toFixed(8),
        });

        const inPool = await storage.getLiquidityPool(currency);
        const inStaked = inPool ? new Decimal(inPool.totalStaked) : new Decimal(0);
        const inRewards = inPool ? inPool.totalRewards : "0";
        poolUpdates.push({
          currency,
          totalStaked: inStaked.plus(amountDec).toFixed(8),
          totalRewards: inRewards,
        });
      } else {
        poolUpdates.push({
          currency: outCurrency,
          totalStaked: currentOutStaked.toFixed(8),
          totalRewards: currentRewards.plus(providerFeeDec).toFixed(8),
        });
      }

      const ownerFeeCurrency = isDexSwap ? currency : outCurrency;

      const order = await storage.createMixOrderTransactional({
        order: {
          sessionCode,
          currency,
          amount,
          serviceFee: serviceFeeDec.toFixed(8),
          networkFee: networkFeeDec.toFixed(8),
          totalReceived: totalReceivedDec.toFixed(8),
          status: "pending",
          depositAddress,
          destinationAddresses,
          delayMinutes,
          outputCurrency: isDexSwap ? currency : outCurrency,
          swapOutputToken: swapOutputToken || null,
          swapRate: swapQuoteData?.rate || null,
          swapFee: swapQuoteData?.fee || null,
          swapPriceImpact: swapQuoteData?.priceImpact || null,
          swapEstimatedOutput: swapQuoteData?.estimatedOutput || null,
          swapRoute: swapQuoteData?.route || null,
          referralCode: referralCode || null,
          webhookUrl: webhookUrl || null,
        },
        ownerFee: {
          currency: ownerFeeCurrency,
          amount: ownerFeeDec.toFixed(8),
          ownerWallet: getOwnerWallet(ownerFeeCurrency),
        },
        feeDistributions,
        poolUpdates,
      });

      await walletService.linkDerivationToOrder(derivationId, order.id);

      return res.status(201).json(order);
    } catch (error) {
      logger.error("Error creating mix order", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to create mix order" });
    }
  });

  app.get("/api/mix/:sessionCode", async (req, res) => {
    try {
      const order = await storage.getMixOrderBySessionCode(req.params.sessionCode);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      const progressMap = await depositMonitor.getDepositProgressForOrders([order.id]);
      const progress = progressMap.get(order.id);

      return res.json({
        ...order,
        depositProgress: progress ? {
          amountDetected: progress.amountDetected,
          expectedAmount: progress.expectedAmount,
          confirmations: progress.confirmations,
          requiredConfirmations: progress.requiredConfirmations,
          confirmed: progress.confirmed,
        } : null,
      });
    } catch (error) {
      logger.error("Error fetching mix order", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch order" });
    }
  });

  app.get("/api/mix/:sessionCode/receipt", async (req, res) => {
    try {
      const order = await storage.getMixOrderBySessionCode(req.params.sessionCode);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      const isCross = order.outputCurrency && order.outputCurrency !== order.currency;
      const lines = [
        "═══════════════════════════════════════════",
        "        DITTO COIN - TRANSACTION RECEIPT      ",
        "═══════════════════════════════════════════",
        "",
        `Session Code:    ${order.sessionCode}`,
        `Status:          ${order.status.toUpperCase()}`,
        `Created:         ${new Date(order.createdAt).toUTCString()}`,
        "",
        "─── Transaction Details ───────────────────",
        `Input Currency:  ${order.currency.toUpperCase()}`,
        `Amount:          ${order.amount} ${order.currency.toUpperCase()}`,
        ...(isCross ? [`Output Currency: ${order.outputCurrency!.toUpperCase()}`] : []),
        `Service Fee:     ${order.serviceFee} ${order.currency.toUpperCase()}`,
        `Network Fee:     ${order.networkFee} ${order.currency.toUpperCase()}`,
        `You Receive:     ${order.totalReceived || "N/A"} ${(order.outputCurrency || order.currency).toUpperCase()}`,
        `Delay:           ${order.delayMinutes} minutes`,
        "",
        "─── Deposit Address ──────────────────────",
        `${order.depositAddress}`,
        "",
        "─── Destination Addresses ────────────────",
        ...(order.destinationAddresses as string[]).map((a: string, i: number) => `  ${i + 1}. ${a}`),
        "",
        "═══════════════════════════════════════════",
        "  This receipt self-destructs in 72 hours  ",
        "        No logs. No trace. Privacy.        ",
        "═══════════════════════════════════════════",
      ];

      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.setHeader("Content-Disposition", `attachment; filename="dittotumbler-receipt-${order.sessionCode}.txt"`);
      return res.send(lines.join("\n"));
    } catch (error) {
      logger.error("Error generating receipt", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to generate receipt" });
    }
  });

  app.post("/api/stake", async (req, res) => {
    try {
      const parsed = createStakeRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid request" });
      }

      const { currency, amount, stakerAddress } = parsed.data;

      if (currency === "xmr" && !isXmrWalletRpcAvailable()) {
        const xmrStakeReason = process.env.RPC_XMR_WALLET_URL
          ? "Monero wallet RPC is currently unreachable."
          : "Monero wallet RPC is not configured.";
        return res.status(400).json({ message: `XMR staking is currently unavailable. ${xmrStakeReason}` });
      }

      const amountDec = new Decimal(amount);

      if (amountDec.lt(MIN_STAKE_AMOUNTS[currency])) {
        return res.status(400).json({ message: `Minimum stake is ${MIN_STAKE_AMOUNTS[currency]} ${currency.toUpperCase()}` });
      }

      const sessionCode = generateSessionCode();
      const { address: depositAddress, derivationId } = await walletService.generateDepositAddress(currency);

      const stake = await storage.createStake({
        sessionCode,
        currency,
        amount,
        status: "pending",
        depositAddress,
        stakerAddress: stakerAddress || null,
      });

      await walletService.linkDerivationToStake(derivationId, stake.id);

      return res.status(201).json(stake);
    } catch (error) {
      logger.error("Error creating stake", { error: error instanceof Error ? error.message : String(error) });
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
      logger.error("Error fetching stake", { error: error instanceof Error ? error.message : String(error) });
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

      const { swapOutputToken } = req.body || {};
      let swapDetails: { token: string; rate: string; fee: string; priceImpact: string; estimatedOutput: string; route: string } | null = null;

      if (swapOutputToken) {
        if (!isEvmCurrency(stake.currency)) {
          return res.status(400).json({ message: "DEX swap withdrawals are only available for EVM-based currencies" });
        }
        const token = findTokenByAddress(swapOutputToken);
        if (!token) {
          return res.status(400).json({ message: "Invalid swap output token address" });
        }
        const totalWithdrawal = new Decimal(stake.amount).plus(stake.rewardBalance).toFixed(8);
        try {
          const quote = await getSwapQuoteFromPlatformCurrency(stake.currency, swapOutputToken, totalWithdrawal);
          swapDetails = {
            token: swapOutputToken,
            rate: quote.exchangeRate,
            fee: quote.swapFee,
            priceImpact: quote.priceImpact,
            estimatedOutput: quote.estimatedOutput,
            route: quote.route,
          };
        } catch (err) {
          return res.status(400).json({ message: err instanceof Error ? err.message : "Failed to generate swap quote" });
        }
      }

      const poolData = await storage.getLiquidityPool(stake.currency);
      const currentStaked = poolData ? new Decimal(poolData.totalStaked) : new Decimal(0);
      const newTotal = Decimal.max(0, currentStaked.minus(stake.amount)).toFixed(8);

      const withdrawn = await storage.withdrawStakeTransactional({
        stakeId: stake.id,
        poolUpdate: {
          currency: stake.currency,
          totalStaked: newTotal,
          totalRewards: poolData ? poolData.totalRewards : "0",
        },
      });

      return res.json({ ...withdrawn, swapDetails });
    } catch (error) {
      logger.error("Error withdrawing stake", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to withdraw stake" });
    }
  });

  app.get("/api/swap/tokens", async (req, res) => {
    try {
      const query = (req.query.q as string) || "";
      const popular = req.query.popular === "true";
      const tokens = popular ? getPopularTokens() : query ? searchTokens(query) : getAllTokens();
      return res.json(tokens);
    } catch (error) {
      logger.error("Error fetching tokens", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch tokens" });
    }
  });

  app.get("/api/swap/quote", async (req, res) => {
    try {
      const { inputToken, outputToken, amount, inputCurrency } = req.query as {
        inputToken?: string;
        outputToken?: string;
        amount?: string;
        inputCurrency?: string;
      };

      if (!outputToken || !amount) {
        return res.status(400).json({ message: "Missing required parameters: outputToken, amount" });
      }

      const amountNum = parseFloat(amount);
      if (isNaN(amountNum) || amountNum <= 0) {
        return res.status(400).json({ message: "Invalid amount" });
      }

      let quote;
      if (inputCurrency) {
        quote = await getSwapQuoteFromPlatformCurrency(inputCurrency, outputToken, amount);
      } else if (inputToken) {
        quote = await getSwapQuote(inputToken, outputToken, amount);
      } else {
        return res.status(400).json({ message: "Either inputToken or inputCurrency is required" });
      }

      return res.json(quote);
    } catch (error) {
      logger.error("Error fetching swap quote", { error: error instanceof Error ? error.message : String(error) });
      return res.status(400).json({ message: error instanceof Error ? error.message : "Failed to get swap quote" });
    }
  });

  registerAIRoutes(app);
  registerAdminRoutes(app);

  app.get("/api/referral/:code", async (req, res) => {
    try {
      const [ref] = await db.select().from(referralCodes).where(eq(referralCodes.code, req.params.code.toUpperCase()));
      if (!ref || ref.isActive !== "true") {
        return res.status(404).json({ message: "Invalid or expired referral code" });
      }
      return res.json({ code: ref.code, discountPercent: ref.discountPercent });
    } catch (error) {
      logger.error("Error checking referral", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to check referral code" });
    }
  });

  app.get("/api/pool", async (req, res) => {
    try {
      const poolStats = await storage.getPoolStatsWithProviders();
      const result: Record<string, { totalStaked: string; totalRewards: string; providers: number }> = {};

      for (const key of SUPPORTED_CURRENCIES) {
        const stat = poolStats.find(p => p.currency === key);
        result[key] = {
          totalStaked: stat?.totalStaked || "0",
          totalRewards: stat?.totalRewards || "0",
          providers: stat?.providers || 0,
        };
      }

      return res.json({
        ...result,
        _meta: {
          xmrAvailable: isXmrWalletRpcAvailable(),
        },
      });
    } catch (error) {
      logger.error("Error fetching pool stats", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch pool stats" });
    }
  });

  app.get("/api/metrics", async (_req, res) => {
    try {
      const [orderCount] = await db.select({ count: sql<string>`count(*)` }).from(mixOrders);
      const [volumeResult] = await db.select({ total: sql<string>`COALESCE(sum(amount::numeric), 0)` }).from(mixOrders);
      const [stakeCount] = await db.select({ count: sql<string>`count(*)` }).from(stakes).where(eq(stakes.status, "active"));
      const poolStats = await storage.getPoolStatsWithProviders();

      let totalLiquidity = new Decimal(0);
      let totalProviders = 0;
      for (const stat of poolStats) {
        totalLiquidity = totalLiquidity.plus(stat.totalStaked || "0");
        totalProviders += stat.providers || 0;
      }

      return res.json({
        totalMixes: Number(orderCount.count),
        totalVolume: volumeResult.total,
        activeStakes: Number(stakeCount.count),
        totalLiquidity: totalLiquidity.toFixed(4),
        totalProviders,
        currencies: SUPPORTED_CURRENCIES.length,
      });
    } catch (error) {
      logger.error("Error fetching metrics", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to fetch metrics" });
    }
  });

  app.get("/api/pool/apy", async (req, res) => {
    try {
      const poolStats = await storage.getPoolStatsWithProviders();
      const result: Record<string, { apy: string; dailyRate: string; totalStaked: string; totalRewards: string; providers: number }> = {};

      for (const key of SUPPORTED_CURRENCIES) {
        const stat = poolStats.find(p => p.currency === key);
        const totalStaked = new Decimal(stat?.totalStaked || "0");
        const totalRewards = new Decimal(stat?.totalRewards || "0");

        let apy = new Decimal(0);
        let dailyRate = new Decimal(0);

        if (totalStaked.gt(0) && totalRewards.gt(0)) {
          const roi = totalRewards.div(totalStaked);
          dailyRate = roi.div(30);
          apy = dailyRate.mul(365).mul(100);
        }

        result[key] = {
          apy: apy.toFixed(2),
          dailyRate: dailyRate.toFixed(6),
          totalStaked: totalStaked.toFixed(8),
          totalRewards: totalRewards.toFixed(8),
          providers: stat?.providers || 0,
        };
      }

      return res.json(result);
    } catch (error) {
      logger.error("Error calculating APY", { error: error instanceof Error ? error.message : String(error) });
      return res.status(500).json({ message: "Failed to calculate APY" });
    }
  });

  return httpServer;
}
