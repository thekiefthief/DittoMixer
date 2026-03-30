import { HDKey } from "@scure/bip32";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";

const BIP44_PURPOSE = 44;
const ETH_COIN_TYPE = 60;

export function deriveEthAddress(masterSeed: Uint8Array, index: number, account: number = 0): string {
  const root = HDKey.fromMasterSeed(masterSeed);
  const path = `m/${BIP44_PURPOSE}'/${ETH_COIN_TYPE}'/${account}'/0/${index}`;
  const child = root.derive(path);
  if (!child.privateKey) throw new Error("ETH derivation failed: no private key");

  const uncompressedPub = secp256k1.getPublicKey(child.privateKey, false).slice(1);
  const hash = keccak_256(uncompressedPub);
  const addressBytes = hash.slice(12);
  const hexAddress = Array.from(addressBytes).map(b => b.toString(16).padStart(2, "0")).join("");

  const checksumHash = keccak_256(new TextEncoder().encode(hexAddress));
  let checksummed = "";
  for (let i = 0; i < hexAddress.length; i++) {
    checksummed += checksumHash[Math.floor(i / 2)] & (i % 2 === 0 ? 0x80 : 0x08)
      ? hexAddress[i].toUpperCase()
      : hexAddress[i];
  }

  return `0x${checksummed}`;
}
