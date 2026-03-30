import { HDKey } from "@scure/bip32";
import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import { bech32 } from "@scure/base";

const BIP44_PURPOSE = 44;
const LTC_COIN_TYPE = 2;

export function deriveLtcAddress(masterSeed: Uint8Array, index: number): string {
  const root = HDKey.fromMasterSeed(masterSeed);
  const path = `m/${BIP44_PURPOSE}'/${LTC_COIN_TYPE}'/0'/0/${index}`;
  const child = root.derive(path);
  if (!child.publicKey) throw new Error("LTC derivation failed: no public key");

  const pubkeyHash = ripemd160(sha256(child.publicKey));
  const words = bech32.toWords(pubkeyHash);
  words.unshift(0);
  return bech32.encode("ltc", words);
}
