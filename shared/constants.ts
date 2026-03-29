import { CURRENCY_REGISTRY } from "./currencies";

export const FEE_RATE = 0.015;
export const FEE_SPLIT = 0.5;

export const NETWORK_FEES: Record<string, number> = Object.fromEntries(
  Object.entries(CURRENCY_REGISTRY).map(([k, v]) => [k, v.networkFee])
);

export const MIN_AMOUNTS: Record<string, number> = Object.fromEntries(
  Object.entries(CURRENCY_REGISTRY).map(([k, v]) => [k, v.minMixAmount])
);

export const MIN_STAKE_AMOUNTS: Record<string, number> = Object.fromEntries(
  Object.entries(CURRENCY_REGISTRY).map(([k, v]) => [k, v.minStakeAmount])
);

export const OWNER_WALLET: Record<string, string> = Object.fromEntries(
  Object.entries(CURRENCY_REGISTRY).map(([k, v]) => [k, v.ownerWallet])
);
