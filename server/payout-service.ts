import { db, pool } from "./db";
import { mixOrders } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";
import { blockchainService } from "./blockchain/index";
import { broadcastOrderUpdate } from "./websocket";
import { decrypt, decryptJsonArray } from "./encryption";
import Decimal from "decimal.js";
import { getCurrency } from "../shared/currencies";
import {
  signBtcTransaction,
  signEthTransaction,
  signSolTransaction,
  signLtcTransaction,
  validateAddress,
} from "./wallet/sign-tx";
import { deriveBtcAddress } from "./wallet/derive-btc";
import { deriveLtcAddress } from "./wallet/derive-ltc";
import { deriveEthAddress } from "./wallet/derive-eth";
import { deriveSolAddress } from "./wallet/derive-sol";
import { mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import type { BtcProvider } from "./blockchain/providers/btc";
import type { LtcProvider } from "./blockchain/providers/ltc";
import type { EthProvider } from "./blockchain/providers/eth";
import type { SolProvider } from "./blockchain/providers/sol";
import { buildSwapTransaction } from "./uniswap-service";
import { WETH_ADDRESS } from "@shared/uniswap-tokens";

const POLL_INTERVAL_MS = 15_000;
const MAX_PAYOUT_ATTEMPTS = 3;
const BASE_RETRY_DELAY_MS = 10_000;
const CONFIRMATION_WAIT_MS = 30_000;

function log(message: string): void {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [payout] ${message}`);
}

function safeDecrypt(value: string): string {
  try {
    return decrypt(value);
  } catch {
    return value;
  }
}

function decryptDestinations(packed: string): string[] {
  try {
    return decryptJsonArray(packed);
  } catch {
    return [packed];
  }
}

function getWalletSeed(currency: string): Uint8Array {
  const seedEnvMap: Record<string, string> = {
    btc: "WALLET_SEED_BTC_LTC",
    ltc: "WALLET_SEED_BTC_LTC",
    eth: "WALLET_SEED_ETH",
    usdt: "WALLET_SEED_ETH",
    sol: "WALLET_SEED_SOL",
  };

  const envKey = seedEnvMap[currency];
  if (!envKey) throw new Error(`No wallet seed mapping for currency: ${currency}`);

  const mnemonic = process.env[envKey];
  if (mnemonic) {
    const trimmed = mnemonic.trim();
    if (validateMnemonic(trimmed, wordlist)) {
      return mnemonicToSeedSync(trimmed, "");
    }
    throw new Error(`Invalid mnemonic for ${envKey}`);
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error(`${envKey} required in production for payout signing`);
  }

  return mnemonicToSeedSync("abandon ".repeat(11) + "about", "");
}

function getPayoutCurrency(order: typeof mixOrders.$inferSelect): string {
  if (order.outputCurrency && order.outputCurrency !== order.currency) {
    return order.outputCurrency;
  }
  return order.currency;
}

interface PayoutTarget {
  address: string;
  amount: string;
}

class PayoutService {
  private interval: ReturnType<typeof setInterval> | null = null;
  private running = false;
  private stats = {
    totalProcessed: 0,
    totalSucceeded: 0,
    totalFailed: 0,
    lastRunAt: null as number | null,
  };

  start(): void {
    if (this.interval) return;
    log("Payout service started");

    setTimeout(() => this.processPayouts(), 5000);

    this.interval = setInterval(() => {
      this.processPayouts();
    }, POLL_INTERVAL_MS);
  }

  stop(): void {
    if (this.interval) {
      clearInterval(this.interval);
      this.interval = null;
    }
    log("Payout service stopped");
  }

  getStats() {
    return { ...this.stats, running: this.running };
  }

  private async processPayouts(): Promise<void> {
    if (this.running) return;
    this.running = true;
    this.stats.lastRunAt = Date.now();

    try {
      const readyOrders = await this.getReadyOrders();
      if (readyOrders.length > 0) {
        log(`Found ${readyOrders.length} order(s) ready for payout`);
      }

      for (const order of readyOrders) {
        try {
          await this.processOrder(order);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          log(`Error processing payout for ${order.sessionCode}: ${message}`);
          await this.recordPayoutError(order.id, message, order.payoutAttempts + 1);
        }
      }

      const retryOrders = await this.getRetryOrders();
      if (retryOrders.length > 0) {
        log(`Found ${retryOrders.length} order(s) eligible for retry`);
      }

      for (const order of retryOrders) {
        try {
          await this.processOrder(order);
        } catch (err) {
          const message = err instanceof Error ? err.message : String(err);
          log(`Retry failed for ${order.sessionCode}: ${message}`);
          await this.recordPayoutError(order.id, message, order.payoutAttempts + 1);
        }
      }

      await this.checkPendingConfirmations();
    } catch (err) {
      console.error("Payout processing error:", err);
    } finally {
      this.running = false;
    }
  }

  private async getReadyOrders() {
    const now = new Date();
    const results = await db
      .select()
      .from(mixOrders)
      .where(
        and(
          eq(mixOrders.status, "mixing"),
          sql`"payout_attempts" = 0`,
          sql`COALESCE(
            (SELECT dt.updated_at FROM deposit_transactions dt WHERE dt.order_id = mix_orders.id AND dt.confirmed = 'true' ORDER BY dt.updated_at DESC LIMIT 1),
            mix_orders.created_at
          ) + ("delay_minutes" || ' minutes')::interval <= ${now}`
        )
      );
    return results;
  }

  private async getRetryOrders() {
    const results = await db
      .select()
      .from(mixOrders)
      .where(
        and(
          eq(mixOrders.status, "sending"),
          sql`"payout_attempts" > 0 AND "payout_attempts" < ${MAX_PAYOUT_ATTEMPTS}`,
          sql`"payout_error" IS NOT NULL`,
          sql`"payout_started_at" + (${BASE_RETRY_DELAY_MS} * POWER(2, "payout_attempts" - 1) || ' milliseconds')::interval <= NOW()`
        )
      );
    return results;
  }

  private async getDerivationIndex(orderId: string): Promise<number> {
    const result = await pool.query(
      `SELECT derivation_index FROM derivation_indexes WHERE order_id = $1 LIMIT 1`,
      [orderId]
    );
    if (result.rows.length === 0) {
      throw new Error(`No derivation index found for order ${orderId}`);
    }
    return result.rows[0].derivation_index;
  }

  private async processOrder(order: typeof mixOrders.$inferSelect): Promise<void> {
    const payoutCurrency = getPayoutCurrency(order);
    const config = getCurrency(payoutCurrency);

    await db
      .update(mixOrders)
      .set({
        payoutStartedAt: new Date(),
      })
      .where(eq(mixOrders.id, order.id));

    log(`${order.sessionCode}: delay elapsed (${order.delayMinutes}min), beginning payout for ${payoutCurrency.toUpperCase()}`);

    const destinations = order.destinationAddresses as string[];
    let decryptedDestinations: string[];
    if (destinations.length === 1) {
      decryptedDestinations = decryptDestinations(destinations[0]);
    } else {
      decryptedDestinations = destinations.map(safeDecrypt);
    }

    const received = new Decimal(order.totalReceived || order.amount);
    const serviceFee = new Decimal(order.serviceFee);
    const networkFee = new Decimal(order.networkFee);
    const netAmount = received.minus(serviceFee).minus(networkFee);

    if (netAmount.lte(0)) {
      await this.recordPayoutError(order.id, "Net payout amount is zero or negative", MAX_PAYOUT_ATTEMPTS);
      return;
    }

    const targets = this.splitPayouts(decryptedDestinations, netAmount, config.decimals);
    log(`${order.sessionCode}: broadcasting ${targets.length} payout tx(s) totaling ${netAmount.toFixed(config.decimals)} ${config.symbol}`);

    await db
      .update(mixOrders)
      .set({ status: "sending" })
      .where(eq(mixOrders.id, order.id));
    broadcastOrderUpdate(order.sessionCode, { ...order, status: "sending" });

    if (payoutCurrency === "xmr") {
      log(`${order.sessionCode}: XMR payouts require manual wallet-rpc broadcast — marking as sending`);
      await db
        .update(mixOrders)
        .set({
          status: "sending",
          payoutAttempts: order.payoutAttempts + 1,
          payoutError: "XMR requires manual payout via wallet-rpc",
          payoutStartedAt: new Date(),
        })
        .where(eq(mixOrders.id, order.id));
      this.stats.totalProcessed++;
      return;
    }

    const provider = blockchainService.getProvider(payoutCurrency);

    let feeEstimate;
    try {
      feeEstimate = await provider.estimateFee();
      log(`${order.sessionCode}: fee estimate — low: ${feeEstimate.low}, medium: ${feeEstimate.medium}, high: ${feeEstimate.high} ${feeEstimate.unit}`);
    } catch (err) {
      log(`${order.sessionCode}: fee estimation failed, using defaults`);
      feeEstimate = { low: "1", medium: "5", high: "10", unit: "sat/byte" };
    }

    const rawPrevious = (order.payoutTxHashes as Array<{ destination: string; txHash: string; amount: string }>) || [];
    const previouslySuccessful = rawPrevious.filter(tx => tx.txHash && tx.txHash.length > 0);
    const successfulAddresses = new Set(previouslySuccessful.map(tx => tx.destination));

    const txResults: Array<{ destination: string; txHash: string; amount: string }> = [...previouslySuccessful];
    let lastError: string | null = null;

    let derivationIndex: number;
    const isCrossCurrency = payoutCurrency !== order.currency;
    if (isCrossCurrency) {
      derivationIndex = 0;
    } else {
      try {
        derivationIndex = await this.getDerivationIndex(order.id);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await this.recordPayoutError(order.id, `Derivation lookup failed: ${message}`, order.payoutAttempts + 1);
        return;
      }
    }

    const inputTokenForSwap = order.currency === "eth" ? WETH_ADDRESS.toLowerCase()
      : order.currency === "usdt" ? "0xdac17f958d2ee523a2206206994597c13d831ec7" : null;
    const needsSwap = order.swapOutputToken
      && inputTokenForSwap
      && order.swapOutputToken.toLowerCase() !== inputTokenForSwap;

    if (needsSwap && (order.currency === "eth" || order.currency === "usdt")) {
      try {
        const swapResults = await this.executeSwapAndDeliver(
          order,
          decryptedDestinations,
          netAmount,
          derivationIndex,
          previouslySuccessful
        );
        for (const sr of swapResults.txHashes) {
          txResults.push(sr);
        }
        if (swapResults.error) lastError = swapResults.error;

        const allDelivered = decryptedDestinations.every(addr =>
          txResults.some(t => t.destination === addr && t.txHash && t.txHash.length > 0)
        );
        await db.update(mixOrders).set({
          payoutTxHashes: txResults,
          payoutAttempts: order.payoutAttempts + 1,
          status: "sending",
          payoutError: lastError || null,
          payoutStartedAt: new Date(),
        }).where(eq(mixOrders.id, order.id));

        if (allDelivered && !lastError) {
          log(`${order.sessionCode}: swap + delivery complete — awaiting confirmation`);
          this.stats.totalSucceeded++;
        } else if (lastError) {
          log(`${order.sessionCode}: swap delivery partial/failed: ${lastError}`);
          this.stats.totalFailed++;
        }
        this.stats.totalProcessed++;
        broadcastOrderUpdate(order.sessionCode, { ...order, status: "sending", payoutTxHashes: txResults });
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await this.recordPayoutError(order.id, `Swap execution failed: ${message}`, order.payoutAttempts + 1);
        this.stats.totalFailed++;
        this.stats.totalProcessed++;
        return;
      }
    }

    const pendingTargets = targets.filter(t => !successfulAddresses.has(t.address));
    for (const skipped of targets.filter(t => successfulAddresses.has(t.address))) {
      log(`${order.sessionCode}: skipping ${skipped.address.slice(0, 12)}... (already paid)`);
    }

    if (pendingTargets.length > 0) {
      try {
        const broadcastResults = await this.signAndBroadcast(
          payoutCurrency,
          derivationIndex,
          pendingTargets,
          feeEstimate,
          provider
        );
        for (const br of broadcastResults) {
          if (br.success) {
            txResults.push({
              destination: br.destination,
              txHash: br.txHash,
              amount: br.amount,
            });
            log(`${order.sessionCode}: tx ${br.txHash} → ${br.destination.slice(0, 12)}... (${br.amount} ${config.symbol})`);
          } else {
            lastError = br.error || "Broadcast failed";
            log(`${order.sessionCode}: broadcast failed for ${br.destination.slice(0, 12)}...: ${lastError}`);
          }
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        log(`${order.sessionCode}: batch tx error: ${lastError}`);
      }
    }

    const allSucceeded = txResults.length === targets.length;
    const attempts = order.payoutAttempts + 1;

    if (allSucceeded) {
      await db
        .update(mixOrders)
        .set({
          status: "sending",
          payoutTxHashes: txResults,
          payoutAttempts: attempts,
          payoutError: null,
          payoutStartedAt: new Date(),
        })
        .where(eq(mixOrders.id, order.id));

      log(`${order.sessionCode}: all ${txResults.length} txs broadcast, awaiting on-chain confirmation`);
      this.stats.totalProcessed++;
    } else {
      const errorMsg = lastError || "Partial broadcast failure";

      if (attempts >= MAX_PAYOUT_ATTEMPTS) {
        await db
          .update(mixOrders)
          .set({
            status: "failed",
            payoutTxHashes: txResults.length > 0 ? txResults : undefined,
            payoutAttempts: attempts,
            payoutError: `Max attempts (${MAX_PAYOUT_ATTEMPTS}) reached: ${errorMsg}`,
            payoutStartedAt: new Date(),
          })
          .where(eq(mixOrders.id, order.id));

        const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
        broadcastOrderUpdate(order.sessionCode, updated);
        this.stats.totalFailed++;
        log(`${order.sessionCode}: payout FAILED after ${MAX_PAYOUT_ATTEMPTS} attempts`);
      } else {
        await db
          .update(mixOrders)
          .set({
            status: "sending",
            payoutTxHashes: txResults.length > 0 ? txResults : undefined,
            payoutAttempts: attempts,
            payoutError: errorMsg,
            payoutStartedAt: new Date(),
          })
          .where(eq(mixOrders.id, order.id));

        const retryDelay = (BASE_RETRY_DELAY_MS * Math.pow(2, attempts - 1)) / 1000;
        log(`${order.sessionCode}: attempt ${attempts}/${MAX_PAYOUT_ATTEMPTS} failed, retrying in ${retryDelay}s`);
      }

      this.stats.totalProcessed++;
    }
  }

  private async checkPendingConfirmations(): Promise<void> {
    const pendingOrders = await db
      .select()
      .from(mixOrders)
      .where(
        and(
          eq(mixOrders.status, "sending"),
          sql`"payout_tx_hashes" IS NOT NULL`,
          sql`"payout_error" IS NULL`,
          sql`jsonb_array_length("payout_tx_hashes") > 0`
        )
      );

    for (const order of pendingOrders) {
      const payoutCurrency = getPayoutCurrency(order);
      const isSwapOrder = !!order.swapOutputToken;
      const txHashes = order.payoutTxHashes as Array<{ destination: string; txHash: string; amount: string }>;
      if (!txHashes || txHashes.length === 0) continue;

      try {
        const provider = isSwapOrder
          ? blockchainService.getProvider("eth")
          : blockchainService.getProvider(payoutCurrency);
        let allConfirmed = true;

        let hasReverted = false;
        let revertedTxHash = "";

        for (const tx of txHashes) {
          try {
            if (isSwapOrder) {
              const ethProv = provider as EthProvider;
              const receipt = await ethProv.getTransactionReceipt(tx.txHash);
              if (!receipt) {
                allConfirmed = false;
                break;
              }
              if (receipt.status === "0x0") {
                hasReverted = true;
                revertedTxHash = tx.txHash;
                allConfirmed = false;
                break;
              }
              if (receipt.status !== "0x1") {
                allConfirmed = false;
                break;
              }
            } else {
              const txInfo = await provider.getTransaction(tx.txHash);
              if (!txInfo || txInfo.confirmations < 1) {
                allConfirmed = false;
                break;
              }
            }
          } catch {
            allConfirmed = false;
            break;
          }
        }

        if (hasReverted) {
          const revertError = `Swap tx reverted on-chain: ${revertedTxHash}`;
          log(`${order.sessionCode}: ${revertError}`);

          const validTxHashes = txHashes.filter(t => t.txHash !== revertedTxHash);
          await db.update(mixOrders).set({
            payoutTxHashes: validTxHashes.length > 0 ? validTxHashes : null,
            payoutError: revertError,
            payoutAttempts: order.payoutAttempts + 1,
          }).where(eq(mixOrders.id, order.id));

          this.stats.totalFailed++;
          continue;
        }

        if (allConfirmed) {
          await db
            .update(mixOrders)
            .set({
              status: "completed",
              payoutCompletedAt: new Date(),
              payoutError: null,
            })
            .where(eq(mixOrders.id, order.id));

          const [updated] = await db.select().from(mixOrders).where(eq(mixOrders.id, order.id));
          broadcastOrderUpdate(order.sessionCode, updated);

          if (order.webhookUrl) {
            try {
              const { deliverWebhook } = await import("./webhook-service");
              deliverWebhook(order.id, safeDecrypt(order.webhookUrl), {
                sessionCode: order.sessionCode,
                status: "completed",
                payoutTxHashes: txHashes,
              });
            } catch {}
          }

          this.stats.totalSucceeded++;
          log(`${order.sessionCode}: payout confirmed on-chain (${txHashes.length} txs)`);
        }
      } catch (err) {
        log(`${order.sessionCode}: confirmation check error: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const STALE_SENDING_TIMEOUT_MS = 2 * 60 * 60 * 1000;
    for (const order of pendingOrders) {
      if (order.payoutStartedAt) {
        const elapsed = Date.now() - new Date(order.payoutStartedAt).getTime();
        if (elapsed > STALE_SENDING_TIMEOUT_MS) {
          const staleError = `Payout stale: no confirmation after ${Math.round(elapsed / 60000)} minutes — flagged for admin review`;
          log(`${order.sessionCode}: ${staleError}`);
          await db.update(mixOrders).set({
            payoutError: staleError,
          }).where(eq(mixOrders.id, order.id));
        }
      }
    }
  }

  private async executeSwapAndDeliver(
    order: typeof mixOrders.$inferSelect,
    destinations: string[],
    netAmount: Decimal,
    derivationIndex: number,
    previouslySuccessful: Array<{ destination: string; txHash: string; amount: string }>
  ): Promise<{ txHashes: Array<{ destination: string; txHash: string; amount: string }>; error: string | null }> {
    const txHashes: Array<{ destination: string; txHash: string; amount: string }> = [];
    const validPrevious = previouslySuccessful.filter(t => t.txHash && t.txHash.length > 0);
    const successfulAddresses = new Set(validPrevious.map(t => t.destination));
    const pendingDestinations = destinations.filter(addr => !successfulAddresses.has(addr));

    if (pendingDestinations.length === 0) {
      return { txHashes, error: null };
    }

    const inputCurrency = order.currency;
    const swapToken = order.swapOutputToken!;
    const inputTokenAddress = inputCurrency === "eth"
      ? WETH_ADDRESS
      : "0xdAC17F958D2ee523a2206206994597C13D831ec7";

    const ethProvider = blockchainService.getProvider("eth") as EthProvider;
    const seed = getWalletSeed("eth");
    const account = inputCurrency === "usdt" ? 1 : 0;
    const fromAddress = deriveEthAddress(seed, derivationIndex, account);

    const inputDecimals = inputCurrency === "usdt" ? 6 : 18;
    const perDestAmounts = this.splitPayouts(pendingDestinations, netAmount, inputDecimals);
    let nonce = await ethProvider.getNonce(fromAddress);
    const { baseFee, maxPriorityFee } = await ethProvider.getGasParams();
    const maxFeePerGas = baseFee * 2n + maxPriorityFee;

    for (let i = 0; i < pendingDestinations.length; i++) {
      const destAddr = pendingDestinations[i];
      const destAmount = perDestAmounts[i].amount;
      try {
        const swapTx = await buildSwapTransaction(
          inputTokenAddress,
          swapToken,
          destAmount,
          destAddr,
          1.0
        );

        if (swapTx.approveData && swapTx.approveToken) {
          let needsApprove = true;
          try {
            const allowanceSelector = "0xdd62ed3e";
            const ownerPadded = fromAddress.replace("0x", "").toLowerCase().padStart(64, "0");
            const spenderPadded = swapTx.to.replace("0x", "").toLowerCase().padStart(64, "0");
            const allowanceData = allowanceSelector + ownerPadded + spenderPadded;
            const allowanceResult = await ethProvider.ethCall(swapTx.approveToken, allowanceData);
            const currentAllowance = BigInt(allowanceResult || "0x0");
            const { toTokenUnits } = await import("./uniswap-service");
            const neededAmount = toTokenUnits(destAmount, inputDecimals);
            if (currentAllowance >= neededAmount) {
              needsApprove = false;
              log(`${order.sessionCode}: allowance sufficient, skipping approve`);
            }
          } catch {}

          if (needsApprove) {
            log(`${order.sessionCode}: sending ERC-20 approve tx for ${swapTx.approveToken.slice(0, 10)}...`);
            const approveSigned = signEthTransaction({
              seed,
              derivationIndex,
              account,
              toAddress: swapTx.approveToken,
              valueWei: 0n,
              nonce,
              gasLimit: 60000n,
              maxFeePerGas,
              maxPriorityFeePerGas: maxPriorityFee,
              chainId: 1,
              data: swapTx.approveData,
            });
            const approveResult = await ethProvider.broadcastTransaction(approveSigned.rawHex);
            if (!approveResult.success) {
              return { txHashes, error: `Approve failed for ${destAddr.slice(0, 12)}: ${approveResult.errorMessage}` };
            }
            log(`${order.sessionCode}: approve tx: ${approveResult.txHash}`);
            nonce++;
            await new Promise(resolve => setTimeout(resolve, 3000));
          }
        }

        log(`${order.sessionCode}: executing swap via SwapRouter02 for ${destAddr.slice(0, 12)}...`);
        const swapSigned = signEthTransaction({
          seed,
          derivationIndex,
          account,
          toAddress: swapTx.to,
          valueWei: BigInt(swapTx.value),
          nonce,
          gasLimit: BigInt(swapTx.gasLimit),
          maxFeePerGas,
          maxPriorityFeePerGas: maxPriorityFee,
          chainId: 1,
          data: swapTx.data,
        });
        const swapResult = await ethProvider.broadcastTransaction(swapSigned.rawHex);
        if (swapResult.success) {
          txHashes.push({
            destination: destAddr,
            txHash: swapResult.txHash,
            amount: destAmount,
          });
          log(`${order.sessionCode}: swap tx ${swapResult.txHash} → ${destAddr.slice(0, 12)}...`);
          nonce++;
        } else {
          return { txHashes, error: `Swap broadcast failed for ${destAddr.slice(0, 12)}: ${swapResult.errorMessage}` };
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        return { txHashes, error: `Swap execution error: ${message}` };
      }
    }

    return { txHashes, error: null };
  }

  private async signAndBroadcast(
    currency: string,
    derivationIndex: number,
    targets: PayoutTarget[],
    feeEstimate: { low: string; medium: string; high: string; unit: string },
    provider: ReturnType<typeof blockchainService.getProvider>
  ): Promise<Array<{ destination: string; txHash: string; amount: string; success: boolean; error?: string }>> {
    const seed = getWalletSeed(currency);
    const results: Array<{ destination: string; txHash: string; amount: string; success: boolean; error?: string }> = [];

    for (const target of targets) {
      if (!validateAddress(target.address, currency)) {
        throw new Error(`Invalid ${currency.toUpperCase()} address: ${target.address.slice(0, 16)}...`);
      }
    }

    switch (currency) {
      case "btc": {
        const feeRate = parseInt(feeEstimate.medium) || 15;
        const fromAddress = deriveBtcAddress(seed, derivationIndex);
        const btcProvider = provider as BtcProvider;
        const rawUtxos = await btcProvider.getUtxos(fromAddress);
        const confirmedUtxos = rawUtxos.filter(u => u.status.confirmed);
        if (confirmedUtxos.length === 0) throw new Error(`No confirmed UTXOs for BTC address ${fromAddress}`);
        const destinations = targets.map(t => ({
          address: t.address,
          amountSatoshis: BigInt(new Decimal(t.amount).mul(1e8).toFixed(0)),
        }));
        const signed = signBtcTransaction({
          seed,
          derivationIndex,
          destinations,
          utxos: confirmedUtxos.map(u => ({ txid: u.txid, vout: u.vout, value: u.value })),
          feeRateSatPerByte: feeRate,
          changeAddress: fromAddress,
        });
        const broadcastResult = await provider.broadcastTransaction(signed.rawHex);
        for (const t of targets) {
          results.push({
            destination: t.address,
            txHash: broadcastResult.success ? broadcastResult.txHash : "",
            amount: t.amount,
            success: broadcastResult.success,
            error: broadcastResult.success ? undefined : broadcastResult.errorMessage,
          });
        }
        break;
      }

      case "eth": {
        const fromAddress = deriveEthAddress(seed, derivationIndex, 0);
        const ethProvider = provider as EthProvider;
        let nonce = await ethProvider.getNonce(fromAddress);
        const { baseFee, maxPriorityFee } = await ethProvider.getGasParams();
        const maxFeePerGas = baseFee * 2n + maxPriorityFee;
        for (const target of targets) {
          try {
            const valueWei = BigInt(new Decimal(target.amount).mul("1000000000000000000").toFixed(0));
            const signed = signEthTransaction({
              seed,
              derivationIndex,
              account: 0,
              toAddress: target.address,
              valueWei,
              nonce,
              gasLimit: 21000n,
              maxFeePerGas,
              maxPriorityFeePerGas: maxPriorityFee,
              chainId: 1,
            });
            const broadcastResult = await provider.broadcastTransaction(signed.rawHex);
            results.push({
              destination: target.address,
              txHash: broadcastResult.success ? broadcastResult.txHash : "",
              amount: target.amount,
              success: broadcastResult.success,
              error: broadcastResult.success ? undefined : broadcastResult.errorMessage,
            });
            if (broadcastResult.success) nonce++;
          } catch (err) {
            results.push({
              destination: target.address,
              txHash: "",
              amount: target.amount,
              success: false,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
        break;
      }

      case "usdt": {
        const fromAddress = deriveEthAddress(seed, derivationIndex, 1);
        const ethProvider = blockchainService.getProvider("eth") as EthProvider;
        let nonce = await ethProvider.getNonce(fromAddress);
        const { baseFee, maxPriorityFee } = await ethProvider.getGasParams();
        const maxFeePerGas = baseFee * 2n + maxPriorityFee;
        for (const target of targets) {
          try {
            const valueSmallest = BigInt(new Decimal(target.amount).mul(1e6).toFixed(0));
            const transferData = "0xa9059cbb" +
              target.address.slice(2).toLowerCase().padStart(64, "0") +
              valueSmallest.toString(16).padStart(64, "0");
            const signed = signEthTransaction({
              seed,
              derivationIndex,
              account: 1,
              toAddress: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
              valueWei: 0n,
              nonce,
              gasLimit: 65000n,
              maxFeePerGas,
              maxPriorityFeePerGas: maxPriorityFee,
              chainId: 1,
              data: transferData,
            });
            const broadcastResult = await ethProvider.broadcastTransaction(signed.rawHex);
            results.push({
              destination: target.address,
              txHash: broadcastResult.success ? broadcastResult.txHash : "",
              amount: target.amount,
              success: broadcastResult.success,
              error: broadcastResult.success ? undefined : broadcastResult.errorMessage,
            });
            if (broadcastResult.success) nonce++;
          } catch (err) {
            results.push({
              destination: target.address,
              txHash: "",
              amount: target.amount,
              success: false,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
        break;
      }

      case "ltc": {
        const feeRate = parseInt(feeEstimate.medium) || 5;
        const fromAddress = deriveLtcAddress(seed, derivationIndex);
        const ltcProvider = provider as LtcProvider;
        const rawUtxos = await ltcProvider.getUtxos(fromAddress);
        const confirmedUtxos = rawUtxos.filter(u => u.status.confirmed);
        if (confirmedUtxos.length === 0) throw new Error(`No confirmed UTXOs for LTC address ${fromAddress}`);
        const destinations = targets.map(t => ({
          address: t.address,
          amountLitoshis: BigInt(new Decimal(t.amount).mul(1e8).toFixed(0)),
        }));
        const signed = signLtcTransaction({
          seed,
          derivationIndex,
          destinations,
          utxos: confirmedUtxos.map(u => ({ txid: u.txid, vout: u.vout, value: u.value })),
          feeRateSatPerByte: feeRate,
          changeAddress: fromAddress,
        });
        const broadcastResult = await provider.broadcastTransaction(signed.rawHex);
        for (const t of targets) {
          results.push({
            destination: t.address,
            txHash: broadcastResult.success ? broadcastResult.txHash : "",
            amount: t.amount,
            success: broadcastResult.success,
            error: broadcastResult.success ? undefined : broadcastResult.errorMessage,
          });
        }
        break;
      }

      case "sol": {
        const solProvider = provider as SolProvider;
        const recentBlockhash = await solProvider.getRecentBlockhash();
        for (const target of targets) {
          try {
            const lamports = BigInt(new Decimal(target.amount).mul(1e9).toFixed(0));
            const signed = signSolTransaction({
              seed,
              derivationIndex,
              toAddress: target.address,
              lamports,
              recentBlockhash,
            });
            const broadcastResult = await provider.broadcastTransaction(signed.rawHex);
            results.push({
              destination: target.address,
              txHash: broadcastResult.success ? broadcastResult.txHash : "",
              amount: target.amount,
              success: broadcastResult.success,
              error: broadcastResult.success ? undefined : broadcastResult.errorMessage,
            });
          } catch (err) {
            results.push({
              destination: target.address,
              txHash: "",
              amount: target.amount,
              success: false,
              error: err instanceof Error ? err.message : String(err),
            });
          }
        }
        break;
      }

      default:
        throw new Error(`Unsupported currency for signing: ${currency}`);
    }

    return results;
  }

  private splitPayouts(addresses: string[], totalAmount: Decimal, decimals: number): PayoutTarget[] {
    if (addresses.length === 0) return [];
    if (addresses.length === 1) {
      return [{ address: addresses[0], amount: totalAmount.toFixed(decimals) }];
    }

    const perAddress = totalAmount.div(addresses.length).toDecimalPlaces(decimals, Decimal.ROUND_DOWN);
    const targets: PayoutTarget[] = [];
    let allocated = new Decimal(0);

    for (let i = 0; i < addresses.length; i++) {
      if (i === addresses.length - 1) {
        const remaining = totalAmount.minus(allocated);
        targets.push({ address: addresses[i], amount: remaining.toFixed(decimals) });
      } else {
        targets.push({ address: addresses[i], amount: perAddress.toFixed(decimals) });
        allocated = allocated.plus(perAddress);
      }
    }

    return targets;
  }

  private async recordPayoutError(orderId: string, error: string, attempts: number): Promise<void> {
    const status = attempts >= MAX_PAYOUT_ATTEMPTS ? "failed" : "sending";
    await db
      .update(mixOrders)
      .set({
        status,
        payoutAttempts: attempts,
        payoutError: error,
        payoutStartedAt: new Date(),
      })
      .where(eq(mixOrders.id, orderId));

    if (status === "failed") {
      this.stats.totalFailed++;
    }
  }

  async manualCompletePayout(
    orderId: string,
    txHashes: Array<{ destination: string; txHash: string; amount: string }>
  ): Promise<void> {
    await db
      .update(mixOrders)
      .set({
        status: "completed",
        payoutTxHashes: txHashes,
        payoutCompletedAt: new Date(),
        payoutError: null,
      })
      .where(eq(mixOrders.id, orderId));
  }
}

export const payoutService = new PayoutService();
