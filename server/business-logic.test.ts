import { describe, it, expect } from "vitest";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS, MIN_STAKE_AMOUNTS, FEE_SPLIT } from "@shared/constants";
import { CURRENCY_REGISTRY, getCurrency, SUPPORTED_CURRENCIES } from "@shared/currencies";
import Decimal from "decimal.js";
import { randomBytes } from "crypto";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

describe("fee calculations", () => {
  it("FEE_RATE is 2%", () => {
    expect(FEE_RATE).toBe(0.02);
  });

  it("FEE_SPLIT is 50/50", () => {
    expect(FEE_SPLIT).toBe(0.5);
  });

  it("calculates correct service fee for 1 BTC", () => {
    const amount = new Decimal("1.0");
    const serviceFee = amount.mul(FEE_RATE);
    expect(serviceFee.toFixed(8)).toBe("0.02000000");
  });

  it("calculates correct owner and provider fee split", () => {
    const amount = new Decimal("10.0");
    const serviceFee = amount.mul(FEE_RATE);
    const ownerFee = serviceFee.mul(new Decimal(1).minus(FEE_SPLIT));
    const providerFee = serviceFee.mul(FEE_SPLIT);
    expect(ownerFee.toFixed(8)).toBe("0.10000000");
    expect(providerFee.toFixed(8)).toBe("0.10000000");
    expect(ownerFee.plus(providerFee).toFixed(8)).toBe(serviceFee.toFixed(8));
  });

  it("calculates net payout correctly", () => {
    const amount = new Decimal("5.0");
    const serviceFee = amount.mul(FEE_RATE);
    const networkFee = new Decimal(NETWORK_FEES["btc"]);
    const net = amount.minus(serviceFee).minus(networkFee);
    expect(net.gt(0)).toBe(true);
    expect(net.lt(amount)).toBe(true);
  });

  it("applies referral discount correctly", () => {
    const amount = new Decimal("1.0");
    const baseServiceFee = amount.mul(FEE_RATE);
    const discountPercent = new Decimal(10);
    const discount = baseServiceFee.mul(discountPercent).div(100);
    const finalFee = baseServiceFee.minus(discount);
    expect(finalFee.toFixed(8)).toBe("0.01800000");
  });
});

describe("session code generation", () => {
  function generateSessionCode(): string {
    return randomBytes(6).toString("hex").toUpperCase().slice(0, 12);
  }

  it("produces a 12-character hex string", () => {
    const code = generateSessionCode();
    expect(code).toMatch(/^[0-9A-F]{12}$/);
    expect(code.length).toBe(12);
  });

  it("produces unique codes", () => {
    const codes = new Set(Array.from({ length: 100 }, () => generateSessionCode()));
    expect(codes.size).toBe(100);
  });
});

describe("currency registry", () => {
  it("has all 6 supported currencies", () => {
    expect(SUPPORTED_CURRENCIES).toContain("btc");
    expect(SUPPORTED_CURRENCIES).toContain("eth");
    expect(SUPPORTED_CURRENCIES).toContain("ltc");
    expect(SUPPORTED_CURRENCIES).toContain("xmr");
    expect(SUPPORTED_CURRENCIES).toContain("sol");
    expect(SUPPORTED_CURRENCIES).toContain("usdt");
  });

  it("getCurrency returns valid config for each currency", () => {
    for (const sym of SUPPORTED_CURRENCIES) {
      const config = getCurrency(sym);
      expect(config.symbol.toLowerCase()).toBe(sym);
      expect(config.addressRegex).toBeInstanceOf(RegExp);
      expect(config.networkFee).toBeGreaterThan(0);
      expect(config.minMixAmount).toBeGreaterThan(0);
      expect(config.minStakeAmount).toBeGreaterThan(0);
    }
  });

  it("NETWORK_FEES has entries for all currencies", () => {
    for (const sym of SUPPORTED_CURRENCIES) {
      expect(NETWORK_FEES[sym]).toBeDefined();
      expect(typeof NETWORK_FEES[sym]).toBe("number");
    }
  });

  it("MIN_AMOUNTS are positive for all currencies", () => {
    for (const sym of SUPPORTED_CURRENCIES) {
      expect(MIN_AMOUNTS[sym]).toBeGreaterThan(0);
    }
  });

  it("MIN_STAKE_AMOUNTS are positive for all currencies", () => {
    for (const sym of SUPPORTED_CURRENCIES) {
      expect(MIN_STAKE_AMOUNTS[sym]).toBeGreaterThan(0);
    }
  });
});

describe("address validation regex", () => {
  const testAddresses: Record<string, { valid: string[]; invalid: string[] }> = {
    btc: {
      valid: ["bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"],
      invalid: ["not-an-address", ""],
    },
    eth: {
      valid: ["0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18"],
      invalid: ["742d35Cc6634C0532925a3b844Bc9e7595f2bD18", "0x123", ""],
    },
    ltc: {
      valid: ["ltc1qhfj60ejv2c03eumzghwmj30ufywlr2sar94fln"],
      invalid: ["not-an-ltc-addr", ""],
    },
    sol: {
      valid: ["11111111111111111111111111111111"],
      invalid: ["short", ""],
    },
  };

  for (const [currency, { valid, invalid }] of Object.entries(testAddresses)) {
    describe(currency.toUpperCase(), () => {
      const regex = getCurrency(currency).addressRegex;

      for (const addr of valid) {
        it(`accepts valid address ${addr.slice(0, 16)}...`, () => {
          expect(regex.test(addr)).toBe(true);
        });
      }

      for (const addr of invalid) {
        it(`rejects invalid address "${addr.slice(0, 16) || "(empty)"}"`, () => {
          expect(regex.test(addr)).toBe(false);
        });
      }
    });
  }
});
