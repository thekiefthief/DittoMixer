import { derivePath } from "ed25519-hd-key";
import { ed25519 } from "@noble/curves/ed25519.js";
import bs58 from "bs58";

const SOL_COIN_TYPE = 501;

export function deriveSolAddress(masterSeed: Uint8Array, index: number): string {
  const path = `m/44'/${SOL_COIN_TYPE}'/${index}'/0'`;
  const derived = derivePath(path, Buffer.from(masterSeed).toString("hex"));
  const privateKey = derived.key;
  const publicKey = ed25519.getPublicKey(privateKey);
  return bs58.encode(publicKey);
}
