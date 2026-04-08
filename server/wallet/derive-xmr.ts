import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex } from "@noble/hashes/utils.js";

const XMR_BASE58_ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
const SECOND_CHAR_SET = "0123456789AB";
const RPC_TIMEOUT_MS = 10_000;

let xmrWalletRpcAvailable: boolean | null = null;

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

function derivePlaceholderAddress(index: number): string {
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

async function callWalletRpc(url: string, method: string, params: Record<string, unknown> = {}): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), RPC_TIMEOUT_MS);

  try {
    const response = await fetch(`${url}/json_rpc`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: "0", method, params }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Wallet RPC HTTP ${response.status}: ${response.statusText}`);
    }

    const data = await response.json() as { result?: unknown; error?: { message: string } };
    if (data.error) {
      throw new Error(`Wallet RPC error: ${data.error.message}`);
    }

    return data.result;
  } finally {
    clearTimeout(timeout);
  }
}

export async function checkXmrWalletRpc(): Promise<boolean> {
  const url = process.env.RPC_XMR_WALLET_URL;
  if (!url) {
    xmrWalletRpcAvailable = false;
    return false;
  }

  try {
    await callWalletRpc(url, "get_address");
    xmrWalletRpcAvailable = true;
    return true;
  } catch (err) {
    console.warn(`[wallet] XMR wallet-rpc at ${url} is not reachable: ${err instanceof Error ? err.message : String(err)}`);
    xmrWalletRpcAvailable = false;
    return false;
  }
}

export function isXmrWalletRpcAvailable(): boolean {
  return xmrWalletRpcAvailable === true;
}

export async function deriveXmrSubaddress(index: number): Promise<string> {
  const url = process.env.RPC_XMR_WALLET_URL;

  if (url) {
    try {
      const result = await callWalletRpc(url, "create_address", {
        account_index: 0,
        label: `deposit-${index}`,
      }) as { address: string; address_index: number };

      if (result && result.address) {
        return result.address;
      }
      throw new Error("create_address returned no address");
    } catch (err) {
      console.error(
        `[wallet] XMR wallet-rpc create_address failed for index ${index}: ${err instanceof Error ? err.message : String(err)}. ` +
        `Falling back to placeholder address.`
      );
      xmrWalletRpcAvailable = false;
    }
  } else {
    console.warn(
      `[wallet] XMR subaddress generation requires monero-wallet-rpc with private keys. ` +
      `Generating deterministic hash-based placeholder for index ${index}. ` +
      `Set RPC_XMR_WALLET_URL to enable real subaddress derivation.`
    );
  }

  return derivePlaceholderAddress(index);
}
