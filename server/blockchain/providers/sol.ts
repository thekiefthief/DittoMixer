import type { ChainProvider, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult } from "../types";
import type { SolBalanceResult, SolTxResult, SolPriorityFee } from "../rpc-types";
import type { EthJsonRpcResponse } from "../rpc-types";
import { RpcRateLimiter } from "../rate-limiter";

const FALLBACK_COOLDOWN_MS = 30_000;

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export class SolProvider implements ChainProvider {
  readonly currency = "sol";
  readonly providerName: string;
  readonly supportsBalanceQuery = true;
  private readonly rpcUrl: string;
  private readonly fallbackRpcUrl: string;
  private readonly limiter: RpcRateLimiter;
  private usingFallback = false;
  private fallbackActivatedAt = 0;
  private requestId = 1;

  constructor() {
    const apiKey = process.env.RPC_SOL_API_KEY;
    if (apiKey) {
      this.rpcUrl = `https://mainnet.helius-rpc.com/?api-key=${apiKey}`;
      this.providerName = "Helius";
    } else {
      this.rpcUrl = "https://api.mainnet-beta.solana.com";
      this.providerName = "Solana Public";
    }
    this.fallbackRpcUrl = "https://solana-rpc.publicnode.com";
    this.limiter = new RpcRateLimiter(10, 1000);
  }

  private switchToFallback(): void {
    this.usingFallback = true;
    this.fallbackActivatedAt = Date.now();
  }

  private getActiveUrl(): string {
    if (this.usingFallback && Date.now() - this.fallbackActivatedAt > FALLBACK_COOLDOWN_MS) {
      this.usingFallback = false;
    }
    return this.usingFallback ? this.fallbackRpcUrl : this.rpcUrl;
  }

  private async jsonRpc<T = unknown>(method: string, params: unknown[] = []): Promise<T> {
    await this.limiter.acquire();
    const url = this.getActiveUrl();
    const id = this.requestId++;

    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", method, params, id }),
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: EthJsonRpcResponse = await res.json();
      if (data.error) throw new Error(data.error.message);
      return data.result as T;
    } catch (err) {
      if (!this.usingFallback) {
        this.switchToFallback();
        return this.jsonRpc<T>(method, params);
      }
      throw err;
    }
  }

  async getBalance(address: string): Promise<string> {
    const result = await this.jsonRpc<SolBalanceResult>("getBalance", [address]);
    const lamports = result?.value ?? 0;
    return (lamports / 1e9).toFixed(9);
  }

  async getTransaction(txHash: string): Promise<TransactionInfo | null> {
    const result = await this.jsonRpc<SolTxResult | null>("getTransaction", [txHash, { encoding: "json", maxSupportedTransactionVersion: 0 }]);
    if (!result) return null;
    const slot = result.slot ?? null;
    const meta = result.meta;
    const preBalance = meta?.preBalances?.[0] ?? 0;
    const postBalance = meta?.postBalances?.[0] ?? 0;
    const amountLamports = Math.abs(preBalance - postBalance);
    const accounts = result.transaction?.message?.accountKeys ?? [];

    return {
      txHash,
      confirmations: result.slot ? 1 : 0,
      amount: (amountLamports / 1e9).toFixed(9),
      from: accounts[0] ?? "unknown",
      to: accounts[1] ?? "unknown",
      blockHeight: slot,
      timestamp: result.blockTime ?? null,
    };
  }

  async getRecentBlockhash(): Promise<string> {
    const result = await this.jsonRpc<{ value: { blockhash: string } }>("getLatestBlockhash", [{ commitment: "finalized" }]);
    return result.value.blockhash;
  }

  async getMinimumBalanceForRentExemption(size: number): Promise<number> {
    return this.jsonRpc<number>("getMinimumBalanceForRentExemption", [size]);
  }

  async broadcastTransaction(signedTx: string): Promise<BroadcastResult> {
    try {
      const hash = await this.jsonRpc<string>("sendTransaction", [signedTx, { encoding: "base64" }]);
      return { txHash: hash, success: true };
    } catch (err: unknown) {
      return { txHash: "", success: false, errorMessage: toErrorMessage(err) };
    }
  }

  async estimateFee(): Promise<FeeEstimate> {
    try {
      const result = await this.jsonRpc<SolPriorityFee[]>("getRecentPrioritizationFees");
      const fees = (result ?? []).map((f: SolPriorityFee) => f.prioritizationFee ?? 0);
      const avg = fees.length > 0 ? fees.reduce((a: number, b: number) => a + b, 0) / fees.length : 5000;
      return {
        low: String(Math.max(1000, Math.floor(avg * 0.5))),
        medium: String(Math.ceil(avg)),
        high: String(Math.ceil(avg * 2)),
        unit: "microlamports",
      };
    } catch {
      return { low: "1000", medium: "5000", high: "10000", unit: "microlamports" };
    }
  }

  async getBlockHeight(): Promise<number> {
    return this.jsonRpc<number>("getBlockHeight");
  }

  async healthCheck(): Promise<ProviderStatus> {
    const start = Date.now();
    try {
      const height = await this.getBlockHeight();
      return {
        currency: this.currency,
        provider: this.providerName + (this.usingFallback ? " (fallback: PublicNode)" : ""),
        health: this.usingFallback ? "degraded" : "connected",
        lastChecked: Date.now(),
        latencyMs: Date.now() - start,
        blockHeight: height,
        errorMessage: null,
      };
    } catch (err: unknown) {
      return {
        currency: this.currency,
        provider: this.providerName,
        health: "down",
        lastChecked: Date.now(),
        latencyMs: Date.now() - start,
        blockHeight: null,
        errorMessage: toErrorMessage(err),
      };
    }
  }
}
