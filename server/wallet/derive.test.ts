import { describe, it, expect } from "vitest";
import { mnemonicToSeedSync } from "@scure/bip39";
import { deriveBtcAddress } from "./derive-btc";
import { deriveEthAddress } from "./derive-eth";
import { deriveSolAddress } from "./derive-sol";
import { deriveLtcAddress } from "./derive-ltc";

const TEST_MNEMONIC = "abandon ".repeat(11) + "about";
const seed = mnemonicToSeedSync(TEST_MNEMONIC.trim(), "");

describe("BTC address derivation", () => {
  it("produces expected address at index 0 (known vector)", () => {
    expect(deriveBtcAddress(seed, 0)).toBe("bc1qmxrw6qdh5g3ztfcwm0et5l8mvws4eva24kmp8m");
  });

  it("produces expected address at index 1 (known vector)", () => {
    expect(deriveBtcAddress(seed, 1)).toBe("bc1qdtsnq885fjjj2agaza36cnl0ztg32wvxqg5x0c");
  });

  it("produces a valid bech32 address format", () => {
    const addr = deriveBtcAddress(seed, 0);
    expect(addr).toMatch(/^bc1q[a-z0-9]{38,42}$/);
  });

  it("produces different addresses at different indexes", () => {
    const a0 = deriveBtcAddress(seed, 0);
    const a1 = deriveBtcAddress(seed, 1);
    expect(a0).not.toBe(a1);
  });

  it("is deterministic for the same seed and index", () => {
    const a1 = deriveBtcAddress(seed, 5);
    const a2 = deriveBtcAddress(seed, 5);
    expect(a1).toBe(a2);
  });
});

describe("ETH address derivation", () => {
  it("produces expected address at index 0 (known vector)", () => {
    expect(deriveEthAddress(seed, 0)).toBe("0x9858EfFD232B4033E47d90003D41EC34EcaEda94");
  });

  it("produces expected address at index 1 (known vector)", () => {
    expect(deriveEthAddress(seed, 1)).toBe("0x6Fac4D18c912343BF86fa7049364Dd4E424Ab9C0");
  });

  it("produces a valid EIP-55 checksummed address format", () => {
    const addr = deriveEthAddress(seed, 0);
    expect(addr).toMatch(/^0x[0-9a-fA-F]{40}$/);
  });

  it("produces different addresses at different indexes", () => {
    const a0 = deriveEthAddress(seed, 0);
    const a1 = deriveEthAddress(seed, 1);
    expect(a0).not.toBe(a1);
  });

  it("is deterministic", () => {
    expect(deriveEthAddress(seed, 3)).toBe(deriveEthAddress(seed, 3));
  });
});

describe("SOL address derivation", () => {
  it("produces expected address at index 0 (known vector)", () => {
    expect(deriveSolAddress(seed, 0)).toBe("HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk");
  });

  it("produces expected address at index 1 (known vector)", () => {
    expect(deriveSolAddress(seed, 1)).toBe("Hh8QwFUA6MtVu1qAoq12ucvFHNwCcVTV7hpWjeY1Hztb");
  });

  it("produces a valid base58 address format", () => {
    const addr = deriveSolAddress(seed, 0);
    expect(addr).toMatch(/^[1-9A-HJ-NP-Za-km-z]{32,44}$/);
  });

  it("produces different addresses at different indexes", () => {
    const a0 = deriveSolAddress(seed, 0);
    const a1 = deriveSolAddress(seed, 1);
    expect(a0).not.toBe(a1);
  });

  it("is deterministic", () => {
    expect(deriveSolAddress(seed, 2)).toBe(deriveSolAddress(seed, 2));
  });
});

describe("LTC address derivation", () => {
  it("produces expected address at index 0 (known vector)", () => {
    expect(deriveLtcAddress(seed, 0)).toBe("ltc1qvh20q3zqd8ecsy3puf9md2vmr4f7qzx0gr07tr");
  });

  it("produces expected address at index 1 (known vector)", () => {
    expect(deriveLtcAddress(seed, 1)).toBe("ltc1qe95rsmq6evahegkz7t5mqw67c3gw4qrgluvg6n");
  });

  it("produces a valid ltc bech32 address format", () => {
    const addr = deriveLtcAddress(seed, 0);
    expect(addr).toMatch(/^ltc1q[a-z0-9]{38,42}$/);
  });

  it("produces different addresses at different indexes", () => {
    const a0 = deriveLtcAddress(seed, 0);
    const a1 = deriveLtcAddress(seed, 1);
    expect(a0).not.toBe(a1);
  });

  it("is deterministic", () => {
    expect(deriveLtcAddress(seed, 4)).toBe(deriveLtcAddress(seed, 4));
  });
});
