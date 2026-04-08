import { mnemonicToSeedSync, validateMnemonic } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { deriveBtcAddress } from "./derive-btc";
import { deriveLtcAddress } from "./derive-ltc";
import { deriveEthAddress } from "./derive-eth";
import { deriveSolAddress } from "./derive-sol";
import { deriveXmrSubaddress, checkXmrWalletRpc, isXmrWalletRpcAvailable, startXmrPeriodicHealthCheck } from "./derive-xmr";
import { getCurrency } from "../../shared/currencies";
import { pool } from "../db";
import { encrypt } from "../encryption";

type SupportedCurrency = "btc" | "eth" | "usdt" | "ltc" | "sol" | "xmr";

export interface DeriveResult {
  address: string;
  derivationIndex: number;
  derivationId: string;
}

function log(message: string): void {
  const formattedTime = new Date().toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
  });
  console.log(`${formattedTime} [wallet] ${message}`);
}

class WalletService {
  private seeds: Map<string, Uint8Array> = new Map();
  private initialized = false;

  initialize(): void {
    if (this.initialized) return;

    const seedConfigs: Array<{ envKey: string; label: string; currencies: string[] }> = [
      { envKey: "WALLET_SEED_BTC_LTC", label: "BTC/LTC", currencies: ["btc", "ltc"] },
      { envKey: "WALLET_SEED_ETH", label: "ETH/USDT", currencies: ["eth", "usdt"] },
      { envKey: "WALLET_SEED_SOL", label: "SOL", currencies: ["sol"] },
    ];

    const isProduction = process.env.NODE_ENV === "production";

    for (const config of seedConfigs) {
      const mnemonic = process.env[config.envKey];
      if (!mnemonic) {
        log(`⚠ ${config.envKey} not set — ${config.label} will use deterministic dev seed${isProduction ? " (WARNING: configure real seeds for production wallets)" : ""}`);
        const devSeed = mnemonicToSeedSync("abandon ".repeat(11) + "about", "");
        for (const currency of config.currencies) {
          this.seeds.set(currency, devSeed);
        }
        continue;
      }

      const trimmed = mnemonic.trim();
      if (!validateMnemonic(trimmed, wordlist)) {
        throw new Error(`${config.envKey} is not a valid BIP39 mnemonic (failed checksum/wordlist validation)`);
      }

      const seed = mnemonicToSeedSync(trimmed, "");
      for (const currency of config.currencies) {
        this.seeds.set(currency, seed);
      }
      log(`✓ ${config.label} seed loaded from ${config.envKey}`);
    }

    this.initialized = true;
    log("Wallet service initialized");
  }

  private getSeed(currency: string): Uint8Array {
    const seed = this.seeds.get(currency);
    if (!seed) {
      throw new Error(`No seed configured for currency: ${currency}`);
    }
    return seed;
  }

  async deriveAddress(currency: SupportedCurrency, index: number): Promise<string> {
    switch (currency) {
      case "btc":
        return deriveBtcAddress(this.getSeed("btc"), index);
      case "ltc":
        return deriveLtcAddress(this.getSeed("ltc"), index);
      case "eth":
        return deriveEthAddress(this.getSeed("eth"), index, 0);
      case "usdt":
        return deriveEthAddress(this.getSeed("eth"), index, 1);
      case "sol":
        return deriveSolAddress(this.getSeed("sol"), index);
      case "xmr":
        return deriveXmrSubaddress(index);
      default: {
        const _exhaustive: never = currency;
        throw new Error(`Unsupported currency for derivation: ${_exhaustive}`);
      }
    }
  }

  isXmrAvailable(): boolean {
    return isXmrWalletRpcAvailable();
  }

  async checkXmrAvailability(): Promise<boolean> {
    const result = await checkXmrWalletRpc();
    startXmrPeriodicHealthCheck();
    return result;
  }

  private currencyLockKey(currency: string): number {
    let hash = 0x57414C4C;
    for (let i = 0; i < currency.length; i++) {
      hash = ((hash << 5) - hash + currency.charCodeAt(i)) | 0;
    }
    return hash;
  }

  validateAddress(currency: string, address: string): void {
    const config = getCurrency(currency);
    if (!config.addressRegex.test(address)) {
      throw new Error(
        `Generated ${currency.toUpperCase()} address failed regex validation: ${address}`
      );
    }
  }

  async generateDepositAddress(
    currency: string,
    opts?: { orderId?: string; stakeId?: string }
  ): Promise<DeriveResult> {
    if (!this.initialized) {
      this.initialize();
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const lockKey = this.currencyLockKey(currency);
      await client.query(`SELECT pg_advisory_xact_lock($1)`, [lockKey]);

      const lockResult = await client.query(
        `SELECT COALESCE(MAX(derivation_index), -1) AS max_index
         FROM derivation_indexes
         WHERE currency = $1`,
        [currency]
      );
      const nextIndex: number = (lockResult.rows[0]?.max_index ?? -1) + 1;

      const address = await this.deriveAddress(currency as SupportedCurrency, nextIndex);
      this.validateAddress(currency, address);

      const insertResult = await client.query(
        `INSERT INTO derivation_indexes (id, currency, derivation_index, address, order_id, stake_id, created_at)
         VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, NOW())
         RETURNING id`,
        [
          currency,
          nextIndex,
          encrypt(address),
          opts?.orderId ?? null,
          opts?.stakeId ?? null,
        ]
      );

      await client.query("COMMIT");

      const derivationId: string = insertResult.rows[0].id;
      log(`Derived ${currency.toUpperCase()} address at index ${nextIndex}`);

      return { address, derivationIndex: nextIndex, derivationId };
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }

  async linkDerivationToOrder(derivationId: string, orderId: string): Promise<void> {
    await pool.query(
      `UPDATE derivation_indexes SET order_id = $1 WHERE id = $2`,
      [orderId, derivationId]
    );
  }

  async linkDerivationToStake(derivationId: string, stakeId: string): Promise<void> {
    await pool.query(
      `UPDATE derivation_indexes SET stake_id = $1 WHERE id = $2`,
      [stakeId, derivationId]
    );
  }
}

export const walletService = new WalletService();
