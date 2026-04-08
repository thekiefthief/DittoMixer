import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

const XMR_BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SECOND_CHAR_SET = "0123456789AB";

function sha256Hex(input: string): string {
  return bytesToHex(sha256(new TextEncoder().encode(input)));
}

function hashToBase58Chars(hashHex: string, count: number): string {
  let result = "";
  for (let i = 0; i < count; i++) {
    const offset = (i * 2) % hashHex.length;
    const byte = parseInt(hashHex.substring(offset, offset + 2), 16);
    result += XMR_BASE58_ALPHABET[byte % XMR_BASE58_ALPHABET.length];
  }
  return result;
}

export function deriveXmrSubaddress(index: number): string {
  console.warn(
    `[wallet] XMR subaddress generation requires monero-wallet-rpc with private keys. ` +
    `Generating deterministic hash-based placeholder for index ${index}. ` +
    `Set RPC_XMR_WALLET_URL to enable real subaddress derivation.`
  );

  const hash1 = sha256Hex(`xmr-subaddress-derive-v1-${index}-spend`);
  const hash2 = sha256Hex(`xmr-subaddress-derive-v1-${index}-view`);
  const hash3 = sha256Hex(`xmr-subaddress-derive-v1-${index}-checksum`);

  const secondCharByte = parseInt(hash1.substring(0, 2), 16);
  const secondChar = SECOND_CHAR_SET[secondCharByte % SECOND_CHAR_SET.length];

  let addr = "4" + secondChar;
  addr += hashToBase58Chars(hash1, 47);
  addr += hashToBase58Chars(hash2, 32);
  addr += hashToBase58Chars(hash3, 14);

  return addr;
}
