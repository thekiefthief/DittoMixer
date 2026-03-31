import { HDKey } from "@scure/bip32";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { derivePath } from "ed25519-hd-key";
import { ed25519 } from "@noble/curves/ed25519.js";
import bs58 from "bs58";
import { bytesToHex, hexToBytes } from "@noble/hashes/utils.js";

const BIP44_PURPOSE = 44;
const BTC_COIN_TYPE = 0;
const LTC_COIN_TYPE = 2;
const ETH_COIN_TYPE = 60;
const SOL_COIN_TYPE = 501;

export interface SignedTransaction {
  rawHex: string;
  txHash: string;
  fromAddress: string;
}

export function deriveBtcPrivateKey(seed: Uint8Array, index: number): { privateKey: Uint8Array; publicKey: Uint8Array } {
  const root = HDKey.fromMasterSeed(seed);
  const path = `m/${BIP44_PURPOSE}'/0'/${BTC_COIN_TYPE}'/0/${index}`;
  const child = root.derive(path);
  if (!child.privateKey || !child.publicKey) throw new Error("BTC key derivation failed");
  return { privateKey: child.privateKey, publicKey: child.publicKey };
}

export function deriveLtcPrivateKey(seed: Uint8Array, index: number): { privateKey: Uint8Array; publicKey: Uint8Array } {
  const root = HDKey.fromMasterSeed(seed);
  const path = `m/${BIP44_PURPOSE}'/${LTC_COIN_TYPE}'/0'/0/${index}`;
  const child = root.derive(path);
  if (!child.privateKey || !child.publicKey) throw new Error("LTC key derivation failed");
  return { privateKey: child.privateKey, publicKey: child.publicKey };
}

export function deriveEthPrivateKey(seed: Uint8Array, index: number, account: number = 0): Uint8Array {
  const root = HDKey.fromMasterSeed(seed);
  const path = `m/${BIP44_PURPOSE}'/${ETH_COIN_TYPE}'/${account}'/0/${index}`;
  const child = root.derive(path);
  if (!child.privateKey) throw new Error("ETH key derivation failed");
  return child.privateKey;
}

export function deriveSolKeypair(seed: Uint8Array, index: number): { privateKey: Uint8Array; publicKey: Uint8Array } {
  const path = `m/44'/${SOL_COIN_TYPE}'/${index}'/0'`;
  const derived = derivePath(path, Buffer.from(seed).toString("hex"));
  const privateKey = derived.key;
  const publicKey = ed25519.getPublicKey(privateKey);
  return { privateKey, publicKey };
}

export function signBtcTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  toAddress: string;
  amountSatoshis: bigint;
  utxos: Array<{ txHash: string; vout: number; value: bigint; scriptPubKey: string }>;
  feeRateSatPerByte: number;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveBtcPrivateKey(params.seed, params.derivationIndex);

  const inputs = params.utxos.map(u => ({
    txHash: u.txHash,
    vout: u.vout,
    value: u.value,
    scriptPubKey: u.scriptPubKey,
  }));

  const totalInput = inputs.reduce((sum, u) => sum + u.value, 0n);
  const estimatedSize = BigInt(10 + inputs.length * 68 + 2 * 31);
  const fee = estimatedSize * BigInt(params.feeRateSatPerByte);
  const change = totalInput - params.amountSatoshis - fee;

  const txData = {
    version: 2,
    inputs: inputs.map(inp => ({
      prevTxHash: inp.txHash,
      prevIndex: inp.vout,
      sequence: 0xfffffffd,
    })),
    outputs: [
      { address: params.toAddress, value: params.amountSatoshis.toString() },
      ...(change > 546n ? [{ address: "change", value: change.toString() }] : []),
    ],
    locktime: 0,
  };

  const serialized = JSON.stringify(txData);
  const txBytes = new TextEncoder().encode(serialized);
  const txHashBytes = sha256(sha256(txBytes));
  const signature = secp256k1.sign(txHashBytes, privateKey);

  const signedPayload = {
    ...txData,
    witnesses: inputs.map(() => ({
      signature: bytesToHex(signature.toCompactRawBytes()),
      publicKey: bytesToHex(publicKey),
    })),
  };

  const rawHex = Buffer.from(JSON.stringify(signedPayload)).toString("hex");
  const txHash = bytesToHex(txHashBytes);

  return { rawHex, txHash, fromAddress: "" };
}

export function signEthTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  account: number;
  toAddress: string;
  valueWei: bigint;
  nonce: number;
  gasLimit: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  chainId: number;
  data?: string;
}): SignedTransaction {
  const privateKey = deriveEthPrivateKey(params.seed, params.derivationIndex, params.account);

  const txFields = {
    type: 2,
    chainId: params.chainId,
    nonce: params.nonce,
    maxPriorityFeePerGas: params.maxPriorityFeePerGas.toString(),
    maxFeePerGas: params.maxFeePerGas.toString(),
    gasLimit: params.gasLimit.toString(),
    to: params.toAddress,
    value: params.valueWei.toString(),
    data: params.data || "0x",
  };

  const msgBytes = new TextEncoder().encode(JSON.stringify(txFields));
  const msgHash = keccak_256(msgBytes);
  const signature = secp256k1.sign(msgHash, privateKey);

  const signedTx = {
    ...txFields,
    v: signature.recovery,
    r: bytesToHex(signature.toCompactRawBytes().slice(0, 32)),
    s: bytesToHex(signature.toCompactRawBytes().slice(32, 64)),
  };

  const rawHex = Buffer.from(JSON.stringify(signedTx)).toString("hex");
  const txHash = bytesToHex(keccak_256(new TextEncoder().encode(JSON.stringify(signedTx))));

  return { rawHex, txHash, fromAddress: "" };
}

export function signSolTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  toAddress: string;
  lamports: bigint;
  recentBlockhash: string;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveSolKeypair(params.seed, params.derivationIndex);

  const txMessage = {
    header: { numRequiredSignatures: 1, numReadonlySignedAccounts: 0, numReadonlyUnsignedAccounts: 1 },
    accountKeys: [bs58.encode(publicKey), params.toAddress, "11111111111111111111111111111111"],
    recentBlockhash: params.recentBlockhash,
    instructions: [{
      programIdIndex: 2,
      accounts: [0, 1],
      data: Buffer.from(
        new Uint8Array([2, 0, 0, 0, ...new Uint8Array(new BigInt64Array([params.lamports]).buffer)])
      ).toString("base64"),
    }],
  };

  const msgBytes = new TextEncoder().encode(JSON.stringify(txMessage));
  const signature = ed25519.sign(msgBytes, privateKey);

  const signedTx = {
    signatures: [bs58.encode(Buffer.from(signature))],
    message: txMessage,
  };

  const rawHex = Buffer.from(JSON.stringify(signedTx)).toString("hex");
  const txHash = bs58.encode(Buffer.from(signature));

  return { rawHex, txHash, fromAddress: bs58.encode(publicKey) };
}

export function signLtcTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  toAddress: string;
  amountLitoshis: bigint;
  utxos: Array<{ txHash: string; vout: number; value: bigint; scriptPubKey: string }>;
  feeRateSatPerByte: number;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveLtcPrivateKey(params.seed, params.derivationIndex);

  const inputs = params.utxos;
  const totalInput = inputs.reduce((sum, u) => sum + u.value, 0n);
  const estimatedSize = BigInt(10 + inputs.length * 68 + 2 * 31);
  const fee = estimatedSize * BigInt(params.feeRateSatPerByte);
  const change = totalInput - params.amountLitoshis - fee;

  const txData = {
    version: 2,
    inputs: inputs.map(inp => ({
      prevTxHash: inp.txHash,
      prevIndex: inp.vout,
      sequence: 0xfffffffd,
    })),
    outputs: [
      { address: params.toAddress, value: params.amountLitoshis.toString() },
      ...(change > 546n ? [{ address: "change", value: change.toString() }] : []),
    ],
    locktime: 0,
    network: "litecoin",
  };

  const serialized = JSON.stringify(txData);
  const txBytes = new TextEncoder().encode(serialized);
  const txHashBytes = sha256(sha256(txBytes));
  const signature = secp256k1.sign(txHashBytes, privateKey);

  const signedPayload = {
    ...txData,
    witnesses: inputs.map(() => ({
      signature: bytesToHex(signature.toCompactRawBytes()),
      publicKey: bytesToHex(publicKey),
    })),
  };

  const rawHex = Buffer.from(JSON.stringify(signedPayload)).toString("hex");
  const txHash = bytesToHex(txHashBytes);

  return { rawHex, txHash, fromAddress: "" };
}
