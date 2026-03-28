import type { Express } from "express";
import { chatCompletion, jsonCompletion } from "./openai";
import { storage } from "./storage";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS } from "@shared/constants";
import { z } from "zod";

const PRIVACY_ADVISOR_PROMPT = `You are BulldogBlender's AI Privacy Advisor — a knowledgeable, concise assistant specializing in cryptocurrency privacy, mixing/tumbling best practices, and how the BulldogBlender platform works.

Key facts about BulldogBlender:
- Service fee: ${(FEE_RATE * 100).toFixed(1)}% per mix
- Supports BTC and ETH
- Cross-currency mixing available (deposit BTC, receive ETH or vice versa)
- Configurable delays up to 24 hours for temporal privacy
- Up to 5 destination addresses per mix
- Community-funded liquidity pool — stakers earn 50% of fees
- No accounts, no logs — session-code-based tracking
- All data auto-purges after 72 hours
- Minimum amounts: BTC 0.001, ETH 0.01

Rules:
- Keep answers concise (2-4 sentences unless the user asks for detail)
- Never ask for or reference real wallet addresses, transaction IDs, or personal info
- If the question is unrelated to crypto privacy or the platform, politely redirect
- Never provide financial or legal advice — stick to privacy and technical guidance`;

const DELAY_OPTIMIZER_PROMPT = `You are an expert in cryptocurrency transaction privacy analysis. Given mix parameters, recommend an optimal delay in minutes (0-1440) that balances privacy strength against wait time.

Consider these factors:
- Larger amounts benefit from longer delays (harder to correlate)
- More destination addresses increase privacy (splitting helps)
- Cross-currency mixes already add a layer of obfuscation, so slightly shorter delays are acceptable
- Very small amounts don't need extreme delays

Respond with JSON: { "recommendedDelay": <number 0-1440>, "privacyScore": <1-10>, "reasoning": "<1-2 sentences>" }`;

const RISK_CHECK_PROMPT = `You are a cryptocurrency address pattern analyzer. Given a list of destination addresses, analyze each for common risk patterns.

Check for:
- Known exchange deposit address patterns (addresses starting with common exchange prefixes)
- Suspiciously short or malformed addresses
- Addresses that look auto-generated vs legitimate
- Whether all addresses appear to belong to the same entity (similar patterns)

For each address, provide a risk level: "low", "medium", or "high" and a brief reason.

Respond with JSON: { "overallRisk": "low"|"medium"|"high", "summary": "<1-2 sentences>", "addresses": [{ "address": "<addr>", "risk": "low"|"medium"|"high", "reason": "<brief reason>" }] }`;

const POOL_INSIGHTS_PROMPT = `You are a DeFi analytics advisor for BulldogBlender's liquidity pools. Given current pool statistics, generate a clear, actionable summary for potential stakers.

Analyze:
- Pool balance and health
- Number of active providers
- Which pool might be more profitable to stake in
- General staking recommendations

Keep it conversational and helpful. 3-5 sentences max. Respond with JSON: { "summary": "<analysis>", "recommendation": "<which pool to stake in and why>", "healthScore": <1-10> }`;

const STRATEGY_PROMPT = `You are a cryptocurrency mixing strategy advisor. Given a user's plain-language goal, generate a recommended mix configuration for BulldogBlender.

Available options:
- currency: "btc" or "eth" (input currency)
- amount: string (must meet minimums: BTC 0.001, ETH 0.01)
- outputCurrency: "btc" or "eth" (can differ from input for cross-currency mixing)
- delayMinutes: 0-1440
- destinationCount: 1-5

Respond with JSON: { "currency": "btc"|"eth", "amount": "<string>", "outputCurrency": "btc"|"eth", "delayMinutes": <number>, "destinationCount": <number>, "explanation": "<2-3 sentences explaining the strategy>" }`;

const chatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
});

const delayOptimizeSchema = z.object({
  currency: z.enum(["btc", "eth"]),
  amount: z.string(),
  destinationCount: z.number().min(1).max(5),
  outputCurrency: z.enum(["btc", "eth"]).optional(),
});

const riskCheckSchema = z.object({
  addresses: z.array(z.string()).min(1).max(5),
  currency: z.enum(["btc", "eth"]),
});

const strategySchema = z.object({
  goal: z.string().min(1).max(500),
});

export function registerAIRoutes(app: Express): void {
  app.post("/api/ai/chat", async (req, res) => {
    try {
      const parsed = chatRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please provide a message (max 1000 characters)." });
      }

      const reply = await chatCompletion(PRIVACY_ADVISOR_PROMPT, parsed.data.message);
      return res.json({ reply });
    } catch (error) {
      console.error("AI chat error:", error);
      return res.json({ reply: "I'm temporarily unavailable. Please try again in a moment." });
    }
  });

  app.post("/api/ai/optimize-delay", async (req, res) => {
    try {
      const parsed = delayOptimizeSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid parameters." });
      }

      const { currency, amount, destinationCount, outputCurrency } = parsed.data;
      const isCross = outputCurrency && outputCurrency !== currency;

      const userMessage = `Mix parameters:
- Currency: ${currency.toUpperCase()}
- Amount: ${amount} ${currency.toUpperCase()}
- Destination addresses: ${destinationCount}
- Cross-currency: ${isCross ? `Yes (receiving ${outputCurrency!.toUpperCase()})` : "No"}

What delay do you recommend?`;

      const raw = await jsonCompletion<Record<string, unknown>>(DELAY_OPTIMIZER_PROMPT, userMessage);

      const result = {
        recommendedDelay: Math.max(0, Math.min(1440, Math.round(Number(raw.recommendedDelay) || 60))),
        privacyScore: Math.max(1, Math.min(10, Math.round(Number(raw.privacyScore) || 5))),
        reasoning: String(raw.reasoning || "Analysis complete."),
      };

      return res.json(result);
    } catch (error) {
      console.error("AI delay optimizer error:", error);
      return res.json({
        recommendedDelay: 60,
        privacyScore: 5,
        reasoning: "Default recommendation — AI analysis temporarily unavailable.",
      });
    }
  });

  app.post("/api/ai/risk-check", async (req, res) => {
    try {
      const parsed = riskCheckSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Invalid parameters." });
      }

      const { addresses, currency } = parsed.data;
      const userMessage = `Analyze these ${currency.toUpperCase()} destination addresses:\n${addresses.map((a, i) => `${i + 1}. ${a}`).join("\n")}`;

      const raw = await jsonCompletion<Record<string, unknown>>(RISK_CHECK_PROMPT, userMessage);

      const validRisks = ["low", "medium", "high"];
      const rawAddresses = Array.isArray(raw.addresses) ? raw.addresses : [];
      const result = {
        overallRisk: validRisks.includes(String(raw.overallRisk)) ? String(raw.overallRisk) : "medium",
        summary: String(raw.summary || "Analysis complete."),
        addresses: rawAddresses.map((a: Record<string, unknown>) => ({
          address: String(a?.address || ""),
          risk: validRisks.includes(String(a?.risk)) ? String(a.risk) : "medium",
          reason: String(a?.reason || "No details available."),
        })),
      };

      return res.json(result);
    } catch (error) {
      console.error("AI risk check error:", error);
      return res.json({
        overallRisk: "unknown",
        summary: "Risk analysis temporarily unavailable.",
        addresses: [],
      });
    }
  });

  app.get("/api/ai/pool-insights", async (_req, res) => {
    try {
      const pools = await storage.getAllLiquidityPools();
      const btcPool = pools.find(p => p.currency === "btc");
      const ethPool = pools.find(p => p.currency === "eth");

      const btcProviders = await storage.getActiveStakeCount("btc");
      const ethProviders = await storage.getActiveStakeCount("eth");

      const userMessage = `Current pool stats:
BTC Pool:
- Total Staked: ${btcPool?.totalStaked || "0"} BTC
- Total Rewards Distributed: ${btcPool?.totalRewards || "0"} BTC
- Active Providers: ${btcProviders}

ETH Pool:
- Total Staked: ${ethPool?.totalStaked || "0"} ETH
- Total Rewards Distributed: ${ethPool?.totalRewards || "0"} ETH
- Active Providers: ${ethProviders}

Service fee rate: ${(FEE_RATE * 100).toFixed(1)}% (50% goes to providers)`;

      const raw = await jsonCompletion<Record<string, unknown>>(POOL_INSIGHTS_PROMPT, userMessage);

      const result = {
        summary: String(raw.summary || "Pool data loaded."),
        recommendation: String(raw.recommendation || "Check back for recommendations."),
        healthScore: Math.max(1, Math.min(10, Math.round(Number(raw.healthScore) || 5))),
      };

      return res.json(result);
    } catch (error) {
      console.error("AI pool insights error:", error);
      return res.json({
        summary: "Pool analysis temporarily unavailable.",
        recommendation: "Check back shortly for AI-powered insights.",
        healthScore: 5,
      });
    }
  });

  app.post("/api/ai/mix-strategy", async (req, res) => {
    try {
      const parsed = strategySchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: "Please describe your mixing goal." });
      }

      const raw = await jsonCompletion<Record<string, unknown>>(STRATEGY_PROMPT, parsed.data.goal);

      const validCurrencies = ["btc", "eth"];
      const currency = validCurrencies.includes(String(raw.currency)) ? String(raw.currency) : "btc";
      const outputCurrency = validCurrencies.includes(String(raw.outputCurrency)) ? String(raw.outputCurrency) : currency;
      const minAmount = MIN_AMOUNTS[currency as keyof typeof MIN_AMOUNTS];
      const parsedAmount = Number(raw.amount);
      const amount = String(parsedAmount >= minAmount ? raw.amount : minAmount);
      const destinationCount = Math.max(1, Math.min(5, Math.round(Number(raw.destinationCount) || 3)));
      const delayMinutes = Math.max(0, Math.min(1440, Math.round(Number(raw.delayMinutes) || 60)));

      const result = { currency, amount, outputCurrency, delayMinutes, destinationCount, explanation: String(raw.explanation || "Strategy generated.") };

      return res.json(result);
    } catch (error) {
      console.error("AI strategy error:", error);
      return res.json({
        currency: "btc",
        amount: "0.01",
        outputCurrency: "btc",
        delayMinutes: 60,
        destinationCount: 3,
        explanation: "Default strategy — AI analysis temporarily unavailable.",
      });
    }
  });
}
