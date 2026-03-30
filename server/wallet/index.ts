import { mnemonicToSeedSync } from "@scure/bip39";
import { wordlist } from "@scure/bip39/wordlists/english.js";
import { deriveBtcAddress } from "./derive-btc";
import { deriveLtcAddress } from "./derive-ltc";
import { deriveEthAddress } from "./derive-eth";
import { deriveSolAddress } from "./derive-sol";
import { deriveXmrSubaddress } from "./derive-xmr";
import { getCurrency } from "../../shared/currencies";
import { db } from "../db";
import { derivationIndexes } from "@shared/schema";
import { eq, sql, desc } from "drizzle-orm";
import { encrypt } from "../encryption";

type SupportedCurrency = "btc" | "eth" | "usdt" | "ltc" | "sol" | "xmr";

interface DeriveResult {
  address: string;
  derivationIndex: number;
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
        if (isProduction) {
          throw new Error(`Missing required env var ${config.envKey} for ${config.label} wallet derivation`);
        }
        log(`⚠ ${config.envKey} not set — ${config.label} will use deterministic dev seed`);
        const devSeed = mnemonicToSeedSync("abandon ".repeat(11) + "about", "");
        for (const currency of config.currencies) {
          this.seeds.set(currency, devSeed);
        }
        continue;
      }

      const trimmed = mnemonic.trim();
      const words = trimmed.split(/\s+/);
      if (![12, 15, 18, 21, 24].includes(words.length)) {
        throw new Error(`${config.envKey} must be a valid BIP39 mnemonic (12/15/18/21/24 words)`);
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

  deriveAddress(currency: SupportedCurrency, index: number): string {
    switch (currency) {
      case "btc":
        return deriveBtcAddress(this.getSeed("btc"), index);
      case "ltc":
        return deriveLtcAddress(this.getSeed("ltc"), index);
      case "eth":
      case "usdt":
        return deriveEthAddress(this.getSeed("eth"), index);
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

  validateAddress(currency: string, address: string): boolean {
    const config = getCurrency(currency);
    return config.addressRegex.test(address);
  }

  async getNextIndex(currency: string): Promise<number> {
    const [result] = await db
      .select({ maxIndex: sql<number>`COALESCE(MAX(${derivationIndexes.derivationIndex}), -1)` })
      .from(derivationIndexes)
      .where(eq(derivationIndexes.currency, currency));
    return (result?.maxIndex ?? -1) + 1;
  }

  async generateDepositAddress(
    currency: string,
    opts?: { orderId?: string; stakeId?: string }
  ): Promise<DeriveResult> {
    if (!this.initialized) {
      this.initialize();
    }

    const nextIndex = await this.getNextIndex(currency);
    const address = this.deriveAddress(currency as SupportedCurrency, nextIndex);

    const isValid = this.validateAddress(currency, address);
    if (!isValid) {
      log(`⚠ Generated ${currency.toUpperCase()} address at index ${nextIndex} failed regex validation: ${address}`);
    }

    await db.insert(derivationIndexes).values({
      currency,
      derivationIndex: nextIndex,
      address: encrypt(address),
      orderId: opts?.orderId ?? null,
      stakeId: opts?.stakeId ?? null,
    });

    log(`Derived ${currency.toUpperCase()} address at index ${nextIndex}`);

    return { address, derivationIndex: nextIndex };
  }
}

export const walletService = new WalletService();
