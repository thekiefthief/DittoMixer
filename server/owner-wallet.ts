import { CURRENCY_REGISTRY } from "@shared/currencies";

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
