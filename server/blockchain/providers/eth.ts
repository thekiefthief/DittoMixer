import type { ChainProvider, ProviderStatus, TransactionInfo, FeeEstimate, BroadcastResult } from "../types";
import type { EthJsonRpcResponse, EthTxResponse, EthReceiptResponse, EthLogEntry } from "../rpc-types";
import { RpcRateLimiter } from "../rate-limiter";

const FALLBACK_COOLDOWN_MS = 30_000;
const USDT_CONTRACT = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const ERC20_BALANCE_OF_SIG = "0x70a08231";

function toErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export class EthProvider implements ChainProvider {
  readonly currency: string;
  readonly providerName: string;
  readonly supportsBalanceQuery = true;
  private readonly rpcUrl: string;
  private readonly fallbackRpcUrl: string;
  private readonly limiter: RpcRateLimiter;
  private usingFallback = false;
  private fallbackActivatedAt = 0;
  private requestId = 1;
  private readonly isUsdt: boolean;

  constructor(currency: "eth" | "usdt" = "eth") {
    this.currency = currency;
    this.isUsdt = currency === "usdt";
    const apiKey = process.env.RPC_ETH_API_KEY;
    if (apiKey) {
      this.rpcUrl = `https://eth-mainnet.g.alchemy.com/v2/${apiKey}`;
      this.providerName = "Alchemy";
    } else {
      this.rpcUrl = "https://ethereum-rpc.publicnode.com";
      this.providerName = "PublicNode";
    }
    this.fallbackRpcUrl = "https://eth.llamarpc.com";
    this.limiter = new RpcRateLimiter(25, 1000);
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
    if (this.isUsdt) {
      const paddedAddress = address.toLowerCase().replace("0x", "").padStart(64, "0");
      const callData = `${ERC20_BALANCE_OF_SIG}${paddedAddress}`;
      const result = await this.jsonRpc<string>("eth_call", [{ to: USDT_CONTRACT, data: callData }, "latest"]);
      const raw = BigInt(result || "0x0");
      const divisor = BigInt(1000000);
      const whole = raw / divisor;
      const frac = raw % divisor;
      return `${whole}.${String(frac).padStart(6, "0")}`;
    }
    const result = await this.jsonRpc<string>("eth_getBalance", [address, "latest"]);
    const wei = BigInt(result);
    const weiPerEth = BigInt("1000000000000000000");
    const whole = wei / weiPerEth;
    const frac = wei % weiPerEth;
    return `${whole}.${String(frac).padStart(18, "0").slice(0, 8)}`;
  }

  async getTransaction(txHash: string): Promise<TransactionInfo | null> {
    const tx = await this.jsonRpc<EthTxResponse | null>("eth_getTransactionByHash", [txHash]);
    if (!tx) return null;
    const currentBlock = await this.jsonRpc<string>("eth_blockNumber");
    const txBlock = tx.blockNumber ? parseInt(tx.blockNumber, 16) : null;
    const tipBlock = parseInt(currentBlock, 16);
    const confirmations = txBlock ? tipBlock - txBlock + 1 : 0;

    if (this.isUsdt) {
      const receipt = await this.jsonRpc<EthReceiptResponse | null>("eth_getTransactionReceipt", [txHash]);
      const receiptStatus = receipt?.status ? parseInt(receipt.status, 16) : null;
      if (receiptStatus === 0) {
        return {
          txHash,
          confirmations: 0,
          amount: "0",
          from: tx.from ?? "unknown",
          to: tx.to ?? "unknown",
          blockHeight: txBlock,
          timestamp: null,
        };
      }
      const transferTopic = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
      const transferLog = receipt?.logs?.find((l: EthLogEntry) =>
        l.address?.toLowerCase() === USDT_CONTRACT.toLowerCase() &&
        l.topics?.[0] === transferTopic
      );
      if (transferLog) {
        const from = "0x" + (transferLog.topics?.[1] ?? "").slice(26);
        const to = "0x" + (transferLog.topics?.[2] ?? "").slice(26);
        const raw = BigInt(transferLog.data || "0x0");
        const usdtDivisor = BigInt(1000000);
        const usdtWhole = raw / usdtDivisor;
        const usdtFrac = raw % usdtDivisor;
        return {
          txHash,
          confirmations: receiptStatus === 1 ? confirmations : 0,
          amount: `${usdtWhole}.${String(usdtFrac).padStart(6, "0")}`,
          from,
          to,
          blockHeight: txBlock,
          timestamp: null,
        };
      }
      return {
        txHash,
        confirmations: 0,
        amount: "0",
        from: tx.from ?? "unknown",
        to: tx.to ?? "unknown",
        blockHeight: txBlock,
        timestamp: null,
      };
    }

    if (txBlock) {
      const receipt = await this.jsonRpc<EthReceiptResponse | null>("eth_getTransactionReceipt", [txHash]);
      const receiptStatus = receipt?.status ? parseInt(receipt.status, 16) : null;
      if (receiptStatus === 0) {
        return {
          txHash,
          confirmations: 0,
          amount: "0",
          from: tx.from ?? "unknown",
          to: tx.to ?? "unknown",
          blockHeight: txBlock,
          timestamp: null,
        };
      }
    }

    const value = BigInt(tx.value || "0x0");
    const ethDivisor = BigInt("1000000000000000000");
    const ethWhole = value / ethDivisor;
    const ethFrac = value % ethDivisor;
    return {
      txHash,
      confirmations,
      amount: `${ethWhole}.${String(ethFrac).padStart(18, "0").slice(0, 8)}`,
      from: tx.from ?? "unknown",
      to: tx.to ?? "unknown",
      blockHeight: txBlock,
      timestamp: null,
    };
  }

  async getNonce(address: string): Promise<number> {
    const result = await this.jsonRpc<string>("eth_getTransactionCount", [address, "pending"]);
    return parseInt(result, 16);
  }

  async getGasParams(): Promise<{ baseFee: bigint; maxPriorityFee: bigint }> {
    const block = await this.jsonRpc<{ baseFeePerGas: string }>("eth_getBlockByNumber", ["latest", false]);
    const baseFee = BigInt(block.baseFeePerGas || "0x0");
    let maxPriorityFee: bigint;
    try {
      const tip = await this.jsonRpc<string>("eth_maxPriorityFeePerGas");
      maxPriorityFee = BigInt(tip);
    } catch {
      maxPriorityFee = BigInt(2_000_000_000);
    }
    return { baseFee, maxPriorityFee };
  }

  async ethCall(to: string, data: string): Promise<string> {
    return this.jsonRpc<string>("eth_call", [{ to, data }, "latest"]);
  }

  async getTransactionReceipt(txHash: string): Promise<EthReceiptResponse | null> {
    return this.jsonRpc<EthReceiptResponse | null>("eth_getTransactionReceipt", [txHash]);
  }

  async broadcastTransaction(signedTx: string): Promise<BroadcastResult> {
    try {
      const hash = await this.jsonRpc<string>("eth_sendRawTransaction", [signedTx]);
      return { txHash: hash, success: true };
    } catch (err: unknown) {
      return { txHash: "", success: false, errorMessage: toErrorMessage(err) };
    }
  }

  async estimateFee(): Promise<FeeEstimate> {
    try {
      const gasPrice = await this.jsonRpc<string>("eth_gasPrice");
      const baseGwei = Number(BigInt(gasPrice)) / 1e9;
      return {
        low: Math.max(1, baseGwei * 0.8).toFixed(2),
        medium: baseGwei.toFixed(2),
        high: (baseGwei * 1.3).toFixed(2),
        unit: "gwei",
      };
    } catch {
      return { low: "10", medium: "20", high: "35", unit: "gwei" };
    }
  }

  async getBlockHeight(): Promise<number> {
    const result = await this.jsonRpc<string>("eth_blockNumber");
    return parseInt(result, 16);
  }

  async healthCheck(): Promise<ProviderStatus> {
    const start = Date.now();
    try {
      const height = await this.getBlockHeight();
      return {
        currency: this.currency,
        provider: this.providerName + (this.usingFallback ? " (fallback: LlamaRPC)" : ""),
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
