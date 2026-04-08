import { describe, it, expect } from "vitest";
import { createMixRequestSchema, createStakeRequestSchema } from "@shared/schema";

describe("createMixRequestSchema validation", () => {
  const validRequest = {
    currency: "btc",
    amount: "0.5",
    destinationAddresses: ["bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"],
    delayMinutes: 30,
  };

  it("accepts a valid mix request", () => {
    const result = createMixRequestSchema.safeParse(validRequest);
    expect(result.success).toBe(true);
  });

  it("accepts valid request with optional fields", () => {
    const result = createMixRequestSchema.safeParse({
      ...validRequest,
      outputCurrency: "eth",
      referralCode: "ABC123",
      webhookUrl: "https://example.com/hook",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing currency", () => {
    const { currency, ...rest } = validRequest;
    const result = createMixRequestSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("rejects invalid currency", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, currency: "doge" });
    expect(result.success).toBe(false);
  });

  it("rejects missing amount", () => {
    const { amount, ...rest } = validRequest;
    const result = createMixRequestSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("rejects zero amount", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, amount: "0" });
    expect(result.success).toBe(false);
  });

  it("rejects negative amount", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, amount: "-1.0" });
    expect(result.success).toBe(false);
  });

  it("rejects empty destinationAddresses array", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, destinationAddresses: [] });
    expect(result.success).toBe(false);
  });

  it("rejects more than 5 destination addresses", () => {
    const result = createMixRequestSchema.safeParse({
      ...validRequest,
      destinationAddresses: Array(6).fill("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4"),
    });
    expect(result.success).toBe(false);
  });

  it("rejects destination address shorter than 10 chars", () => {
    const result = createMixRequestSchema.safeParse({
      ...validRequest,
      destinationAddresses: ["short"],
    });
    expect(result.success).toBe(false);
  });

  it("rejects delayMinutes below 0", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, delayMinutes: -5 });
    expect(result.success).toBe(false);
  });

  it("rejects delayMinutes above 1440", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, delayMinutes: 2000 });
    expect(result.success).toBe(false);
  });

  it("defaults delayMinutes to 30 if not provided", () => {
    const { delayMinutes, ...rest } = validRequest;
    const result = createMixRequestSchema.safeParse(rest);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.delayMinutes).toBe(30);
    }
  });

  it("rejects invalid webhookUrl format", () => {
    const result = createMixRequestSchema.safeParse({ ...validRequest, webhookUrl: "not-a-url" });
    expect(result.success).toBe(false);
  });

  it("rejects referralCode longer than 12 characters", () => {
    const result = createMixRequestSchema.safeParse({
      ...validRequest,
      referralCode: "TOOLONGCODE1234",
    });
    expect(result.success).toBe(false);
  });

  it("accepts all supported currencies", () => {
    for (const cur of ["btc", "eth", "ltc", "xmr", "sol", "usdt"]) {
      const result = createMixRequestSchema.safeParse({ ...validRequest, currency: cur });
      expect(result.success).toBe(true);
    }
  });
});

describe("createStakeRequestSchema validation", () => {
  const validStake = {
    currency: "eth",
    amount: "1.0",
  };

  it("accepts a valid stake request", () => {
    const result = createStakeRequestSchema.safeParse(validStake);
    expect(result.success).toBe(true);
  });

  it("accepts valid stake with optional stakerAddress", () => {
    const result = createStakeRequestSchema.safeParse({
      ...validStake,
      stakerAddress: "0x742d35Cc6634C0532925a3b844Bc9e7595f2bD18",
    });
    expect(result.success).toBe(true);
  });

  it("rejects missing currency", () => {
    const { currency, ...rest } = validStake;
    const result = createStakeRequestSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("rejects invalid currency", () => {
    const result = createStakeRequestSchema.safeParse({ ...validStake, currency: "abc" });
    expect(result.success).toBe(false);
  });

  it("rejects missing amount", () => {
    const { amount, ...rest } = validStake;
    const result = createStakeRequestSchema.safeParse(rest);
    expect(result.success).toBe(false);
  });

  it("rejects zero amount", () => {
    const result = createStakeRequestSchema.safeParse({ ...validStake, amount: "0" });
    expect(result.success).toBe(false);
  });

  it("rejects negative amount", () => {
    const result = createStakeRequestSchema.safeParse({ ...validStake, amount: "-5" });
    expect(result.success).toBe(false);
  });

  it("accepts all supported currencies", () => {
    for (const cur of ["btc", "eth", "ltc", "xmr", "sol", "usdt"]) {
      const result = createStakeRequestSchema.safeParse({ ...validStake, currency: cur });
      expect(result.success).toBe(true);
    }
  });
});
