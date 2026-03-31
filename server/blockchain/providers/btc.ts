import type { ChainProvider, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult } from "../types";
import type { BlockstreamAddressResponse, BlockstreamTxResponse } from "../rpc-types";
import { RpcRateLimiter } from "../rate-limiter";

const FALLBACK_COOLDOWN_MS = 30_000;

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export class BtcProvider implements ChainProvider {
  readonly currency = "btc";
  readonly providerName = "Blockstream";
  readonly supportsBalanceQuery = true;
  private readonly baseUrl = "https://blockstream.info/api";
  private readonly fallbackUrl = "https://mempool.space/api";
  private readonly limiter: RpcRateLimiter;
  private usingFallback = false;
  private fallbackActivatedAt = 0;

  constructor() {
    this.limiter = new RpcRateLimiter(25, 1000);
  }

  private get activeUrl(): string {
    if (this.usingFallback) {
      if (Date.now() - this.fallbackActivatedAt > FALLBACK_COOLDOWN_MS) {
        this.usingFallback = false;
      }
    }
    return this.usingFallback ? this.fallbackUrl : this.baseUrl;
  }

  private switchToFallback(): void {
    this.usingFallback = true;
    this.fallbackActivatedAt = Date.now();
  }

  private async fetchWithFallback(path: string): Promise<Response> {
    await this.limiter.acquire();
    const url = this.activeUrl;
    try {
      const res = await fetch(`${url}${path}`, { signal: AbortSignal.timeout(10_000) });
      if (!res.ok && !this.usingFallback) {
        this.switchToFallback();
        return fetch(`${this.fallbackUrl}${path}`, { signal: AbortSignal.timeout(10_000) });
      }
      return res;
    } catch (err) {
      if (!this.usingFallback) {
        this.switchToFallback();
        return fetch(`${this.fallbackUrl}${path}`, { signal: AbortSignal.timeout(10_000) });
      }
      throw err;
    }
  }

  async getBalance(address: string): Promise<string> {
    const res = await this.fetchWithFallback(`/address/${address}`);
    if (!res.ok) throw new Error(`BTC getBalance failed: ${res.status}`);
    const data: BlockstreamAddressResponse = await res.json();
    const funded = data.chain_stats?.funded_txo_sum ?? 0;
    const spent = data.chain_stats?.spent_txo_sum ?? 0;
    const satoshis = funded - spent;
    return (satoshis / 1e8).toFixed(8);
  }

  async getTransaction(txHash: string): Promise<TransactionInfo | null> {
    const res = await this.fetchWithFallback(`/tx/${txHash}`);
    if (!res.ok) return null;
    const data: BlockstreamTxResponse = await res.json();
    const tipRes = await this.fetchWithFallback("/blocks/tip/height");
    const tipHeight = tipRes.ok ? Number(await tipRes.text()) : 0;
    const blockHeight = data.status?.block_height ?? null;
    const confirmations = blockHeight && tipHeight ? tipHeight - blockHeight + 1 : 0;

    return {
      txHash,
      confirmations,
      amount: ((data.vout?.[0]?.value ?? 0) / 1e8).toFixed(8),
      from: data.vin?.[0]?.prevout?.scriptpubkey_address ?? "unknown",
      to: data.vout?.[0]?.scriptpubkey_address ?? "unknown",
      blockHeight,
      timestamp: data.status?.block_time ?? null,
    };
  }

  async getUtxos(address: string): Promise<Array<{ txid: string; vout: number; value: number; status: { confirmed: boolean } }>> {
    const res = await this.fetchWithFallback(`/address/${address}/utxo`);
    if (!res.ok) throw new Error(`BTC getUtxos failed: ${res.status}`);
    return res.json();
  }

  async broadcastTransaction(signedTx: string): Promise<BroadcastResult> {
    await this.limiter.acquire();
    const urls = this.usingFallback
      ? [this.fallbackUrl, this.baseUrl]
      : [this.baseUrl, this.fallbackUrl];
    for (const url of urls) {
      try {
        const res = await fetch(`${url}/tx`, {
          method: "POST",
          headers: { "Content-Type": "text/plain" },
          body: signedTx,
          signal: AbortSignal.timeout(15_000),
        });
        if (res.ok) {
          const hash = await res.text();
          return { txHash: hash.trim(), success: true };
        }
      } catch {
        continue;
      }
    }
    return { txHash: "", success: false, errorMessage: "Broadcast failed on all endpoints" };
  }

  async estimateFee(): Promise<FeeEstimate> {
    const res = await this.fetchWithFallback("/fee-estimates");
    if (!res.ok) {
      return { low: "5", medium: "15", high: "30", unit: "sat/vB" };
    }
    const data: Record<string, number> = await res.json();
    return {
      low: String(Math.ceil(data["144"] ?? 5)),
      medium: String(Math.ceil(data["6"] ?? 15)),
      high: String(Math.ceil(data["1"] ?? 30)),
      unit: "sat/vB",
    };
  }

  async getBlockHeight(): Promise<number> {
    const res = await this.fetchWithFallback("/blocks/tip/height");
    if (!res.ok) throw new Error(`BTC getBlockHeight failed: ${res.status}`);
    return Number(await res.text());
  }

  async healthCheck(): Promise<ProviderStatus> {
    const start = Date.now();
    try {
      const height = await this.getBlockHeight();
      return {
        currency: this.currency,
        provider: this.providerName + (this.usingFallback ? " (fallback: Mempool)" : ""),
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
