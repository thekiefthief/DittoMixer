export type ProviderHealth = "connected" | "degraded" | "down";

export interface ProviderStatus {
  currency: string;
  provider: string;
  health: ProviderHealth;
  lastChecked: number;
  latencyMs: number | null;
  blockHeight: number | null;
  errorMessage: string | null;
}

export interface TransactionInfo {
  txHash: string;
  confirmations: number;
  amount: string;
  from: string;
  to: string;
  blockHeight: number | null;
  timestamp: number | null;
}

export interface FeeEstimate {
  low: string;
  medium: string;
  high: string;
  unit: string;
}

export interface BroadcastResult {
  txHash: string;
  success: boolean;
  errorMessage?: string;
}

export interface ProviderSummaryEntry {
  provider: string;
  health: ProviderHealth;
  blockHeight: number | null;
  latencyMs: number | null;
}

export interface ChainProvider {
  readonly currency: string;
  readonly providerName: string;
  readonly supportsBalanceQuery: boolean;

  getBalance(address: string): Promise<string>;
  getTransaction(txHash: string): Promise<TransactionInfo | null>;
  broadcastTransaction(signedTx: string): Promise<BroadcastResult>;
  estimateFee(): Promise<FeeEstimate>;
  getBlockHeight(): Promise<number>;
  healthCheck(): Promise<ProviderStatus>;
}
