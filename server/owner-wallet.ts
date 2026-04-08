import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { createLogger } from "./logger";

const ownerLogger = createLogger("owner-wallet");

const ENV_VAR_MAP: Record<string, string> = {
  btc: "OWNER_WALLET_BTC",
  eth: "OWNER_WALLET_ETH",
  ltc: "OWNER_WALLET_LTC",
  xmr: "OWNER_WALLET_XMR",
  sol: "OWNER_WALLET_SOL",
  usdt: "OWNER_WALLET_USDT",
};

export function getOwnerWallet(currency: string): string {
  const envVar = ENV_VAR_MAP[currency];
  if (envVar) {
    const envValue = process.env[envVar];
    if (envValue) return envValue;
  }
  const config = CURRENCY_REGISTRY[currency];
  if (config) return config.ownerWallet;
  return CURRENCY_REGISTRY.btc.ownerWallet;
}

export function validateOwnerWallets(): void {
  const isProduction = process.env.NODE_ENV === "production";
  const missing: string[] = [];

  for (const currency of SUPPORTED_CURRENCIES) {
    const envVar = ENV_VAR_MAP[currency];
    if (envVar && !process.env[envVar]) {
      missing.push(`${envVar} (${currency.toUpperCase()})`);
    }
  }

  if (missing.length > 0) {
    const msg = `Owner wallet env vars missing: ${missing.join(", ")}. Falling back to hardcoded defaults from currency registry.`;
    ownerLogger.warn(`${msg}${isProduction ? " All owner wallet env vars should be set in production." : ""}`);
  }
}
