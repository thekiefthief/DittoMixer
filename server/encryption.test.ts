import { describe, it, expect, beforeAll } from "vitest";
import { encrypt, decrypt, encryptJsonArray, decryptJsonArray, maskValue, maskAddress, isEncrypted, validateEncryptionKey } from "./encryption";
import { randomBytes } from "crypto";

beforeAll(() => {
  process.env.ENCRYPTION_KEY = randomBytes(32).toString("hex");
  validateEncryptionKey();
});

describe("encrypt / decrypt round-trip", () => {
  it("encrypts and decrypts a simple string", () => {
    const plain = "bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4";
    const cipher = encrypt(plain);
    expect(cipher).not.toBe(plain);
    expect(decrypt(cipher)).toBe(plain);
  });

  it("handles empty string", () => {
    const cipher = encrypt("");
    expect(decrypt(cipher)).toBe("");
  });

  it("handles unicode text", () => {
    const plain = "🔒 PrivateKey™ ñ";
    expect(decrypt(encrypt(plain))).toBe(plain);
  });

  it("produces different ciphertexts for the same plaintext (random IV)", () => {
    const plain = "same-input";
    const c1 = encrypt(plain);
    const c2 = encrypt(plain);
    expect(c1).not.toBe(c2);
    expect(decrypt(c1)).toBe(plain);
    expect(decrypt(c2)).toBe(plain);
  });
});

describe("tamper detection", () => {
  it("rejects modified ciphertext", () => {
    const cipher = encrypt("sensitive data");
    const buf = Buffer.from(cipher, "base64");
    buf[buf.length - 1] ^= 0xff;
    const tampered = buf.toString("base64");
    expect(() => decrypt(tampered)).toThrow();
  });

  it("rejects truncated ciphertext", () => {
    const cipher = encrypt("test");
    const short = cipher.slice(0, 10);
    expect(() => decrypt(short)).toThrow();
  });
});

describe("JSON array helpers", () => {
  it("round-trips a string array", () => {
    const arr = ["0xabc123", "0xdef456", "0x789012"];
    const cipher = encryptJsonArray(arr);
    expect(decryptJsonArray(cipher)).toEqual(arr);
  });

  it("handles empty array", () => {
    expect(decryptJsonArray(encryptJsonArray([]))).toEqual([]);
  });
});

describe("isEncrypted", () => {
  it("returns true for encrypted values", () => {
    expect(isEncrypted(encrypt("test"))).toBe(true);
  });

  it("returns false for short strings", () => {
    expect(isEncrypted("hello")).toBe(false);
  });
});

describe("masking utilities", () => {
  it("masks a long value", () => {
    expect(maskValue("bc1qw508d6qejxtdg")).toBe("bc1q****xtdg");
  });

  it("masks a short value", () => {
    expect(maskValue("short")).toBe("****");
  });

  it("masks an address", () => {
    expect(maskAddress("bc1qw508d6qejxtdg4y5r3zarvary0c5xw7kv8f3t4")).toBe("bc1q...f3t4");
  });
});

describe("invalid key rejection", () => {
  it("rejects non-hex key", () => {
    const original = process.env.ENCRYPTION_KEY;
    process.env.ENCRYPTION_KEY = "not-a-valid-hex-key";
    expect(() => validateEncryptionKey()).toThrow("64 hex characters");
    process.env.ENCRYPTION_KEY = original;
    validateEncryptionKey();
  });

  it("rejects short key", () => {
    const original = process.env.ENCRYPTION_KEY;
    process.env.ENCRYPTION_KEY = "abcd1234";
    expect(() => validateEncryptionKey()).toThrow("64 hex characters");
    process.env.ENCRYPTION_KEY = original;
    validateEncryptionKey();
  });
});
