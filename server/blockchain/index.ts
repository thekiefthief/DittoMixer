import type { ChainProvider, ProviderStatus } from "./types";
import { BtcProvider } from "./providers/btc";
import { EthProvider } from "./providers/eth";
import { LtcProvider } from "./providers/ltc";
import { SolProvider } from "./providers/sol";
import { XmrProvider } from "./providers/xmr";
import { createLogger } from "../logger";

const bcLogger = createLogger("blockchain");

function log(message: string, _source = "blockchain") {
  bcLogger.info(message);
}

export type { ChainProvider, ProviderStatus, ProviderSummaryEntry, TransactionInfo, FeeEstimate, BroadcastResult } from "./types";

const HEALTH_CHECK_INTERVAL_MS = 60_000;

class BlockchainService {
  private providers: Map<string, ChainProvider> = new Map();
  private healthCache: Map<string, ProviderStatus> = new Map();
  private healthInterval: ReturnType<typeof setInterval> | null = null;

  initialize(): void {
    this.providers.set("btc", new BtcProvider());
    this.providers.set("eth", new EthProvider("eth"));
    this.providers.set("usdt", new EthProvider("usdt"));
    this.providers.set("ltc", new LtcProvider());
    this.providers.set("sol", new SolProvider());
    this.providers.set("xmr", new XmrProvider());

    log("Blockchain providers initialized for: " + Array.from(this.providers.keys()).join(", "), "blockchain");
  }

  getProvider(currency: string): ChainProvider {
    const provider = this.providers.get(currency);
    if (!provider) {
      throw new Error(`No blockchain provider configured for currency: ${currency}`);
    }
    return provider;
  }

  async runHealthChecks(): Promise<ProviderStatus[]> {
    const results: ProviderStatus[] = [];
    const seen = new Set<string>();
    const currencies = Array.from(this.providers.keys());

    for (const currency of currencies) {
      const provider = this.providers.get(currency)!;
      const providerKey = `${provider.providerName}-${provider.currency}`;
      if (seen.has(providerKey)) {
        const cached = results.find((r) => r.currency === provider.currency);
        if (cached) {
          const clone = { ...cached, currency };
          this.healthCache.set(currency, clone);
          results.push(clone);
        }
        continue;
      }
      seen.add(providerKey);

      try {
        const status = await provider.healthCheck();
        this.healthCache.set(currency, status);
        results.push(status);
      } catch (err: unknown) {
        const failStatus: ProviderStatus = {
          currency,
          provider: provider.providerName,
          health: "down",
          lastChecked: Date.now(),
          latencyMs: null,
          blockHeight: null,
          errorMessage: err instanceof Error ? err.message : String(err),
        };
        this.healthCache.set(currency, failStatus);
        results.push(failStatus);
      }
    }

    return results;
  }

  private getProviderTier(provider: ChainProvider): string {
    const name = provider.providerName;
    const isPaidPrimary = name.includes("Alchemy") || name.includes("Helius");
    return isPaidPrimary ? "paid" : "free";
  }

  startPeriodicHealthChecks(): void {
    this.runHealthChecks().then((results) => {
      for (const r of results) {
        const provider = this.providers.get(r.currency);
        const tier = provider ? this.getProviderTier(provider) : "free";
        const activeTier = r.health === "degraded" ? "fallback/free" : tier;
        const icon = r.health === "connected" ? "✓" : r.health === "degraded" ? "⚠" : "✗";
        log(`  ${icon} ${r.currency.toUpperCase()}: ${r.provider} [${activeTier}] — ${r.health}${r.latencyMs != null ? ` (${r.latencyMs}ms)` : ""}${r.blockHeight != null ? ` block #${r.blockHeight}` : ""}`, "blockchain");
      }
    }).catch((err) => {
      bcLogger.error("Initial health check failed", { error: err instanceof Error ? err.message : String(err) });
    });

    this.healthInterval = setInterval(async () => {
      try {
        await this.runHealthChecks();
      } catch (err) {
        bcLogger.error("Periodic health check error", { error: err instanceof Error ? err.message : String(err) });
      }
    }, HEALTH_CHECK_INTERVAL_MS);
  }

  stopPeriodicHealthChecks(): void {
    if (this.healthInterval) {
      clearInterval(this.healthInterval);
      this.healthInterval = null;
    }
  }

  getCachedHealth(): ProviderStatus[] {
    return Array.from(this.healthCache.values());
  }

  getProviderSummary(): Record<string, import("./types").ProviderSummaryEntry> {
    const summary: Record<string, import("./types").ProviderSummaryEntry> = {};
    this.healthCache.forEach((status, currency) => {
      summary[currency] = {
        provider: status.provider,
        health: status.health,
        blockHeight: status.blockHeight,
        latencyMs: status.latencyMs,
      };
    });
    return summary;
  }

  validateEnvVars(): void {
    const isProduction = process.env.NODE_ENV === "production";

    const rpcKeys: Array<{ key: string; label: string; paid: string; free: string }> = [
      { key: "RPC_ETH_API_KEY", label: "ETH/USDT", paid: "Alchemy", free: "PublicNode (free, rate-limited)" },
      { key: "RPC_SOL_API_KEY", label: "SOL", paid: "Helius", free: "Solana Public (free, rate-limited)" },
    ];

    const optional: Record<string, string> = {
      RPC_LTC_URL: "LTC (LitecoinSpace)",
      RPC_XMR_URL: "XMR (Monero daemon)",
    };

    for (const { key, label, paid, free } of rpcKeys) {
      if (process.env[key]) {
        log(`  ${label}: ${paid} (paid API key configured)`, "blockchain");
      } else {
        if (isProduction) {
          console.warn(`⚠ PRODUCTION WARNING: ${key} not set — ${label} using ${free}. Deposit monitoring and payouts may be unreliable. Set ${key} for production use.`);
        } else {
          log(`  ${label}: ${free} — set ${key} for premium access`, "blockchain");
        }
      }
    }

    for (const [key, label] of Object.entries(optional)) {
      if (!process.env[key]) {
        log(`  ${label}: using default public endpoint`, "blockchain");
      }
    }
  }
}

export const blockchainService = new BlockchainService();
