import type { Express } from "express";
import { chatCompletion, jsonCompletion } from "./openai";
import { storage } from "./storage";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS } from "@shared/constants";
import { SUPPORTED_CURRENCIES, CURRENCY_REGISTRY } from "@shared/currencies";
import { z } from "zod";
import { createLogger } from "./logger";

const logger = createLogger("ai");

const currencyList = SUPPORTED_CURRENCIES.map(k => `${CURRENCY_REGISTRY[k].symbol} (${CURRENCY_REGISTRY[k].name})`).join(", ");
const minAmountsList = SUPPORTED_CURRENCIES.map(k => `${CURRENCY_REGISTRY[k].symbol} ${MIN_AMOUNTS[k]}`).join(", ");
const currencyKeys = SUPPORTED_CURRENCIES.join(", ");

const PRIVACY_ADVISOR_PROMPT = `You are DittoTumbler's AI Privacy Advisor — a knowledgeable, concise assistant specializing in cryptocurrency privacy, anonymizing best practices, and how the DittoTumbler platform works.

Key facts about DittoTumbler:
- Service fee: ${(FEE_RATE * 100).toFixed(1)}% per transaction
- Supported currencies: ${currencyList}
- Cross-currency anonymizing available between any supported pair
- Configurable delays up to 24 hours for temporal privacy
- Up to 5 destination addresses per transaction
- Community-funded liquidity pool — stakers earn 50% of fees
- No accounts, no logs — session-code-based tracking
- All data auto-purges after 72 hours
- Minimum amounts: ${minAmountsList}

Rules:
- Keep answers concise (2-4 sentences unless the user asks for detail)
- Never ask for or reference real wallet addresses, transaction IDs, or personal info
- If the question is unrelated to crypto privacy or the platform, politely redirect
- Never provide financial or legal advice — stick to privacy and technical guidance`;

const DELAY_OPTIMIZER_PROMPT = `You are an expert in cryptocurrency transaction privacy analysis. Given anonymizing parameters, recommend an optimal delay in minutes (0-1440) that balances privacy strength against wait time.

Supported currencies: ${currencyList}

Consider these factors:
- Larger amounts benefit from longer delays (harder to correlate)
- More destination addresses increase privacy (splitting helps)
- Cross-currency transactions already add a layer of obfuscation, so slightly shorter delays are acceptable
- Very small amounts don't need extreme delays
- Privacy-native coins like Monero (XMR) need less delay due to built-in privacy features
- High-throughput chains like Solana may benefit from shorter delays due to higher transaction volume

Respond with JSON: { "recommendedDelay": <number 0-1440>, "privacyScore": <1-10>, "reasoning": "<1-2 sentences>" }`;

const RISK_CHECK_PROMPT = `You are a cryptocurrency address pattern analyzer. Given a list of destination addresses, analyze each for common risk patterns.

Supported currencies and their address formats:
${SUPPORTED_CURRENCIES.map(k => `- ${CURRENCY_REGISTRY[k].symbol}: ${CURRENCY_REGISTRY[k].name} (prefix: ${CURRENCY_REGISTRY[k].mockAddressPrefix})`).join("\n")}

Check for:
- Known exchange deposit address patterns (addresses starting with common exchange prefixes)
- Suspiciously short or malformed addresses
- Addresses that look auto-generated vs legitimate
- Whether all addresses appear to belong to the same entity (similar patterns)

For each address, provide a risk level: "low", "medium", or "high" and a brief reason.

Respond with JSON: { "overallRisk": "low"|"medium"|"high", "summary": "<1-2 sentences>", "addresses": [{ "address": "<addr>", "risk": "low"|"medium"|"high", "reason": "<brief reason>" }] }`;

const POOL_INSIGHTS_PROMPT = `You are a DeFi analytics advisor for DittoTumbler's liquidity pools. Given current pool statistics, generate a clear, actionable summary for potential stakers.

Supported currencies: ${currencyList}

Analyze:
- Pool balance and health for each currency
- Number of active providers
- Which pool might be more profitable to stake in
- General staking recommendations
- APY estimates based on reward-to-stake ratios

Keep it conversational and helpful. 3-5 sentences max. Respond with JSON: { "summary": "<analysis>", "recommendation": "<which pool to stake in and why>", "healthScore": <1-10> }`;

const STRATEGY_PROMPT = `You are a cryptocurrency anonymizing strategy advisor. Given a user's plain-language goal, generate a recommended anonymizing configuration for DittoTumbler.

Available options:
- currency: one of [${currencyKeys}] (input currency)
- amount: string (must meet minimums: ${minAmountsList})
- outputCurrency: one of [${currencyKeys}] (can differ from input for cross-currency anonymizing)
- delayMinutes: 0-1440
- destinationCount: 1-5

Respond with JSON: { "currency": "<currency key>", "amount": "<string>", "outputCurrency": "<currency key>", "delayMinutes": <number>, "destinationCount": <number>, "explanation": "<2-3 sentences explaining the strategy>" }`;

const currencyEnum = z.enum(SUPPORTED_CURRENCIES as [string, ...string[]]);

const chatRequestSchema = z.object({
  message: z.string().min(1).max(1000),
});

const delayOptimizeSchema = z.object({
  currency: currencyEnum,
  amount: z.string(),
  destinationCount: z.number().min(1).max(5),
  outputCurrency: currencyEnum.optional(),
});

const riskCheckSchema = z.object({
  addresses: z.array(z.string()).min(1).max(5),
  currency: currencyEnum,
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
      logger.error("AI chat error", { error: error instanceof Error ? error.message : String(error) });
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

      const userMessage = `Anonymizing parameters:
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
      logger.error("AI delay optimizer error", { error: error instanceof Error ? error.message : String(error) });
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
      const currencyName = CURRENCY_REGISTRY[currency]?.symbol || currency.toUpperCase();
      const userMessage = `Analyze these ${currencyName} destination addresses:\n${addresses.map((a, i) => `${i + 1}. ${a}`).join("\n")}`;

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
      logger.error("AI risk check error", { error: error instanceof Error ? error.message : String(error) });
      return res.json({
        overallRisk: "unknown",
        summary: "Risk analysis temporarily unavailable.",
        addresses: [],
      });
    }
  });

  app.get("/api/ai/pool-insights", async (_req, res) => {
    try {
      const poolStats = await storage.getPoolStatsWithProviders();

      const poolLines = SUPPORTED_CURRENCIES.map(key => {
        const stat = poolStats.find(p => p.currency === key);
        const config = CURRENCY_REGISTRY[key];
        return `${config.symbol} Pool:
- Total Staked: ${stat?.totalStaked || "0"} ${config.symbol}
- Total Rewards Distributed: ${stat?.totalRewards || "0"} ${config.symbol}
- Active Providers: ${stat?.providers || 0}`;
      }).join("\n\n");

      const userMessage = `Current pool stats:\n${poolLines}\n\nService fee rate: ${(FEE_RATE * 100).toFixed(1)}% (50% goes to providers)`;

      const raw = await jsonCompletion<Record<string, unknown>>(POOL_INSIGHTS_PROMPT, userMessage);

      const result = {
        summary: String(raw.summary || "Pool data loaded."),
        recommendation: String(raw.recommendation || "Check back for recommendations."),
        healthScore: Math.max(1, Math.min(10, Math.round(Number(raw.healthScore) || 5))),
      };

      return res.json(result);
    } catch (error) {
      logger.error("AI pool insights error", { error: error instanceof Error ? error.message : String(error) });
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
        return res.status(400).json({ message: "Please describe your anonymizing goal." });
      }

      const raw = await jsonCompletion<Record<string, unknown>>(STRATEGY_PROMPT, parsed.data.goal);

      const currency = SUPPORTED_CURRENCIES.includes(String(raw.currency)) ? String(raw.currency) : "btc";
      const outputCurrency = SUPPORTED_CURRENCIES.includes(String(raw.outputCurrency)) ? String(raw.outputCurrency) : currency;
      const minAmount = MIN_AMOUNTS[currency as keyof typeof MIN_AMOUNTS];
      const parsedAmount = Number(raw.amount);
      const amount = String(parsedAmount >= minAmount ? raw.amount : minAmount);
      const destinationCount = Math.max(1, Math.min(5, Math.round(Number(raw.destinationCount) || 3)));
      const delayMinutes = Math.max(0, Math.min(1440, Math.round(Number(raw.delayMinutes) || 60)));

      const result = { currency, amount, outputCurrency, delayMinutes, destinationCount, explanation: String(raw.explanation || "Strategy generated.") };

      return res.json(result);
    } catch (error) {
      logger.error("AI strategy error", { error: error instanceof Error ? error.message : String(error) });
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
