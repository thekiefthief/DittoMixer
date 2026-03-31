import type { ChainProvider, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult } from "../types";
import type { LtcAddressResponse, LtcTxResponse, LtcFeeResponse } from "../rpc-types";
import { RpcRateLimiter } from "../rate-limiter";

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export class LtcProvider implements ChainProvider {
  readonly currency = "ltc";
  readonly providerName: string;
  readonly supportsBalanceQuery = true;
  private readonly baseUrl: string;
  private readonly limiter: RpcRateLimiter;

  constructor() {
    this.baseUrl = process.env.RPC_LTC_URL || "https://litecoinspace.org/api";
    this.providerName = process.env.RPC_LTC_URL ? "Custom" : "LitecoinSpace";
    this.limiter = new RpcRateLimiter(10, 1000);
  }

  private async fetch(path: string): Promise<Response> {
    await this.limiter.acquire();
    return fetch(`${this.baseUrl}${path}`, { signal: AbortSignal.timeout(10_000) });
  }

  async getBalance(address: string): Promise<string> {
    const res = await this.fetch(`/address/${address}`);
    if (!res.ok) throw new Error(`LTC getBalance failed: ${res.status}`);
    const data: LtcAddressResponse = await res.json();
    const funded = data.chain_stats?.funded_txo_sum ?? 0;
    const spent = data.chain_stats?.spent_txo_sum ?? 0;
    const satoshis = funded - spent;
    return (satoshis / 1e8).toFixed(8);
  }

  async getTransaction(txHash: string): Promise<TransactionInfo | null> {
    const res = await this.fetch(`/tx/${txHash}`);
    if (!res.ok) return null;
    const data: LtcTxResponse = await res.json();
    const tipRes = await this.fetch("/blocks/tip/height");
    const tipHeight = tipRes.ok ? Number(await tipRes.text()) : 0;
    const txHeight = data.status?.block_height ?? null;
    const confirmations = txHeight && tipHeight ? tipHeight - txHeight + 1 : 0;

    return {
      txHash,
      confirmations,
      amount: ((data.vout?.[0]?.value ?? 0) / 1e8).toFixed(8),
      from: data.vin?.[0]?.prevout?.scriptpubkey_address ?? "unknown",
      to: data.vout?.[0]?.scriptpubkey_address ?? "unknown",
      blockHeight: txHeight,
      timestamp: data.status?.block_time ?? null,
    };
  }

  async getUtxos(address: string): Promise<Array<{ txid: string; vout: number; value: number; status: { confirmed: boolean } }>> {
    const res = await this.fetch(`/address/${address}/utxo`);
    if (!res.ok) throw new Error(`LTC getUtxos failed: ${res.status}`);
    return res.json();
  }

  async broadcastTransaction(signedTx: string): Promise<BroadcastResult> {
    await this.limiter.acquire();
    const res = await fetch(`${this.baseUrl}/tx`, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: signedTx,
      signal: AbortSignal.timeout(15_000),
    });
    if (res.ok) {
      const hash = await res.text();
      return { txHash: hash.trim(), success: true };
    }
    const errText = await res.text();
    return { txHash: "", success: false, errorMessage: errText };
  }

  async estimateFee(): Promise<FeeEstimate> {
    try {
      const res = await this.fetch("/v1/fees/recommended");
      if (!res.ok) throw new Error("Failed");
      const data: LtcFeeResponse = await res.json();
      return {
        low: String(data.economyFee ?? 2),
        medium: String(data.halfHourFee ?? 5),
        high: String(data.fastestFee ?? 10),
        unit: "sat/vB",
      };
    } catch {
      return { low: "2", medium: "5", high: "10", unit: "sat/vB" };
    }
  }

  async getBlockHeight(): Promise<number> {
    const res = await this.fetch("/blocks/tip/height");
    if (!res.ok) throw new Error(`LTC getBlockHeight failed: ${res.status}`);
    return Number(await res.text());
  }

  async healthCheck(): Promise<ProviderStatus> {
    const start = Date.now();
    try {
      const height = await this.getBlockHeight();
      return {
        currency: this.currency,
        provider: this.providerName,
        health: "connected",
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
