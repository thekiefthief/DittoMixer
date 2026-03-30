import type { ChainProvider, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult } from "../types";
import { RpcRateLimiter } from "../rate-limiter";

export class XmrProvider implements ChainProvider {
  readonly currency = "xmr";
  readonly providerName = "Monero Daemon";
  private readonly daemonUrl: string;
  private readonly limiter: RpcRateLimiter;

  constructor() {
    this.daemonUrl = process.env.RPC_XMR_URL || "https://xmr-node.cakewallet.com:18081";
    this.limiter = new RpcRateLimiter(5, 1000);
  }

  private async jsonRpc(method: string, params: any = {}): Promise<any> {
    await this.limiter.acquire();
    const res = await fetch(`${this.daemonUrl}/json_rpc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: "0", method, params }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) throw new Error(`XMR RPC failed: ${res.status}`);
    const data = await res.json() as any;
    if (data.error) throw new Error(data.error.message);
    return data.result;
  }

  async getBalance(_address: string): Promise<string> {
    throw new Error("XMR balance check requires wallet RPC with view key — not available via public daemon");
  }

  async getTransaction(txHash: string): Promise<TransactionInfo | null> {
    await this.limiter.acquire();
    const res = await fetch(`${this.daemonUrl}/get_transactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ txs_hashes: [txHash], decode_as_json: true }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;
    const data = await res.json() as any;
    if (!data.txs?.length) return null;
    const tx = data.txs[0];
    const info = await this.jsonRpc("get_info");
    const currentHeight = info.height ?? 0;
    const txHeight = tx.block_height ?? null;
    const confirmations = txHeight ? currentHeight - txHeight : 0;

    return {
      txHash,
      confirmations,
      amount: "0",
      from: "confidential",
      to: "confidential",
      blockHeight: txHeight,
      timestamp: tx.block_timestamp ?? null,
    };
  }

  async broadcastTransaction(signedTx: string): Promise<BroadcastResult> {
    await this.limiter.acquire();
    const res = await fetch(`${this.daemonUrl}/send_raw_transaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tx_as_hex: signedTx, do_not_relay: false }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return { txHash: "", success: false, errorMessage: `HTTP ${res.status}` };
    }
    const data = await res.json() as any;
    if (data.status === "OK") {
      return { txHash: signedTx.substring(0, 64), success: true };
    }
    return { txHash: "", success: false, errorMessage: data.reason ?? "Unknown error" };
  }

  async estimateFee(): Promise<FeeEstimate> {
    try {
      const result = await this.jsonRpc("get_fee_estimate");
      const feePerByte = result.fee ?? 7500;
      return {
        low: String(Math.floor(feePerByte * 0.8)),
        medium: String(feePerByte),
        high: String(Math.ceil(feePerByte * 1.5)),
        unit: "atomic units/byte",
      };
    } catch {
      return { low: "6000", medium: "7500", high: "11000", unit: "atomic units/byte" };
    }
  }

  async getBlockHeight(): Promise<number> {
    const result = await this.jsonRpc("get_info");
    return result.height ?? 0;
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
    } catch (err: any) {
      return {
        currency: this.currency,
        provider: this.providerName,
        health: "down",
        lastChecked: Date.now(),
        latencyMs: Date.now() - start,
        blockHeight: null,
        errorMessage: err.message,
      };
    }
  }
}
