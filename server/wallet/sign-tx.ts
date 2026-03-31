import { HDKey } from "@scure/bip32";
import { keccak_256 } from "@noble/hashes/sha3.js";
import { secp256k1 } from "@noble/curves/secp256k1.js";
import { sha256 } from "@noble/hashes/sha2.js";
import { ripemd160 } from "@noble/hashes/legacy.js";
import { derivePath } from "ed25519-hd-key";
import { ed25519 } from "@noble/curves/ed25519.js";
import { bech32, bech32m } from "@scure/base";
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

function hash160(data: Uint8Array): Uint8Array {
  return ripemd160(sha256(data));
}

function doubleSha256(data: Uint8Array): Uint8Array {
  return sha256(sha256(data));
}

function writeVarInt(n: number): Uint8Array {
  if (n < 0xfd) return new Uint8Array([n]);
  if (n <= 0xffff) {
    const buf = new Uint8Array(3);
    buf[0] = 0xfd;
    buf[1] = n & 0xff;
    buf[2] = (n >> 8) & 0xff;
    return buf;
  }
  const buf = new Uint8Array(5);
  buf[0] = 0xfe;
  new DataView(buf.buffer).setUint32(1, n, true);
  return buf;
}

function writeUint32LE(n: number): Uint8Array {
  const buf = new Uint8Array(4);
  new DataView(buf.buffer).setUint32(0, n, true);
  return buf;
}

function writeUint64LE(n: bigint): Uint8Array {
  const buf = new Uint8Array(8);
  const view = new DataView(buf.buffer);
  view.setUint32(0, Number(n & 0xffffffffn), true);
  view.setUint32(4, Number((n >> 32n) & 0xffffffffn), true);
  return buf;
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const totalLen = arrays.reduce((sum, a) => sum + a.length, 0);
  const result = new Uint8Array(totalLen);
  let offset = 0;
  for (const a of arrays) {
    result.set(a, offset);
    offset += a.length;
  }
  return result;
}

function reverseBytes(bytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) out[i] = bytes[bytes.length - 1 - i];
  return out;
}

function bytesToBigInt(bytes: Uint8Array): bigint {
  let result = 0n;
  for (const b of bytes) result = (result << 8n) | BigInt(b);
  return result;
}

function bigintToBytes(n: bigint, len: number): Uint8Array {
  const hex = n.toString(16).padStart(len * 2, "0");
  return hexToBytes(hex);
}

const SECP256K1_N = BigInt("0xFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFFEBAAEDCE6AF48A03BBFD25E8CD0364141");

function signSecp256k1LowS(hash: Uint8Array, privateKey: Uint8Array): { r: Uint8Array; s: Uint8Array; recovery: number } {
  const sigBytes = secp256k1.sign(hash, privateKey);
  let r = sigBytes.slice(0, 32);
  let s = sigBytes.slice(32, 64);
  let sBig = bytesToBigInt(s);
  let rBig = bytesToBigInt(r);
  if (sBig > SECP256K1_N / 2n) {
    sBig = SECP256K1_N - sBig;
    s = bigintToBytes(sBig, 32);
  }
  const publicKey = secp256k1.getPublicKey(privateKey, false);
  let recovery = 0;
  for (let v = 0; v < 2; v++) {
    try {
      const sigObj = new secp256k1.Signature(rBig, sBig, v);
      const recovered = sigObj.recoverPublicKey(hash);
      const recBytes = recovered.toBytes(false);
      if (recBytes.length === publicKey.length && recBytes.every((b: number, i: number) => b === publicKey[i])) {
        recovery = v;
        break;
      }
    } catch {}
  }
  return { r, s, recovery };
}

function derEncodeSig(r: Uint8Array, s: Uint8Array): Uint8Array {
  function trimLeadingZeros(b: Uint8Array): Uint8Array {
    let i = 0;
    while (i < b.length - 1 && b[i] === 0) i++;
    return b.subarray(i);
  }
  let rTrimmed = trimLeadingZeros(r);
  let sTrimmed = trimLeadingZeros(s);
  if (rTrimmed[0] & 0x80) rTrimmed = concatBytes(new Uint8Array([0]), rTrimmed);
  if (sTrimmed[0] & 0x80) sTrimmed = concatBytes(new Uint8Array([0]), sTrimmed);
  const content = concatBytes(
    new Uint8Array([0x02, rTrimmed.length]),
    rTrimmed,
    new Uint8Array([0x02, sTrimmed.length]),
    sTrimmed
  );
  return concatBytes(new Uint8Array([0x30, content.length]), content);
}

function decodeBech32Address(addr: string): { version: number; program: Uint8Array } {
  const lc = addr.toLowerCase() as `${string}1${string}`;
  let decoded: { prefix: string; words: number[] };
  try {
    decoded = bech32.decode(lc);
  } catch {
    decoded = bech32m.decode(lc);
  }
  const words = decoded.words;
  const version = words[0];
  const program = bech32.fromWords(words.slice(1));
  return { version, program: new Uint8Array(program) };
}

function addressToScriptPubKey(address: string, network: "btc" | "ltc" = "btc"): Uint8Array {
  if (address.startsWith("bc1") || address.startsWith("tb1") || address.startsWith("ltc1") || address.startsWith("tltc1")) {
    const { version, program } = decodeBech32Address(address);
    if (version === 0) {
      return concatBytes(new Uint8Array([0x00, program.length]), program);
    }
    return concatBytes(new Uint8Array([0x51, program.length]), program);
  }
  const decoded = bs58.decode(address);
  const payload = decoded.subarray(1, 21);
  if (decoded[0] === 0x00 || decoded[0] === 0x30) {
    return concatBytes(
      new Uint8Array([0x76, 0xa9, 0x14]),
      payload,
      new Uint8Array([0x88, 0xac])
    );
  }
  if (decoded[0] === 0x05 || decoded[0] === 0x32) {
    return concatBytes(
      new Uint8Array([0xa9, 0x14]),
      payload,
      new Uint8Array([0x87])
    );
  }
  throw new Error(`Unsupported address format: ${address}`);
}

type RlpInput = Uint8Array | RlpInput[];
function rlpEncode(input: RlpInput): Uint8Array {
  if (input instanceof Uint8Array) {
    if (input.length === 1 && input[0] < 0x80) return input;
    if (input.length < 56) return concatBytes(new Uint8Array([0x80 + input.length]), input);
    const lenBytes = encodeBigEndian(input.length);
    return concatBytes(new Uint8Array([0xb7 + lenBytes.length]), lenBytes, input);
  }
  const encoded = input.map(item => rlpEncode(item));
  const payload = concatBytes(...encoded);
  if (payload.length < 56) return concatBytes(new Uint8Array([0xc0 + payload.length]), payload);
  const lenBytes = encodeBigEndian(payload.length);
  return concatBytes(new Uint8Array([0xf7 + lenBytes.length]), lenBytes, payload);
}

function encodeBigEndian(n: number): Uint8Array {
  if (n === 0) return new Uint8Array([0]);
  const bytes: number[] = [];
  let val = n;
  while (val > 0) {
    bytes.unshift(val & 0xff);
    val >>= 8;
  }
  return new Uint8Array(bytes);
}

function bigintToRlpBytes(n: bigint): Uint8Array {
  if (n === 0n) return new Uint8Array(0);
  const hex = n.toString(16);
  const padded = hex.length % 2 ? "0" + hex : hex;
  return hexToBytes(padded);
}

function numberToRlpBytes(n: number): Uint8Array {
  return bigintToRlpBytes(BigInt(n));
}

function compactU16(n: number): Uint8Array {
  if (n < 0x80) return new Uint8Array([n]);
  if (n < 0x4000) return new Uint8Array([(n & 0x7f) | 0x80, n >> 7]);
  return new Uint8Array([(n & 0x7f) | 0x80, ((n >> 7) & 0x7f) | 0x80, n >> 14]);
}

export function validateAddress(address: string, currency: string): boolean {
  try {
    if (currency === "btc" || currency === "ltc") {
      if (address.startsWith("bc1") || address.startsWith("tb1") || address.startsWith("ltc1") || address.startsWith("tltc1")) {
        decodeBech32Address(address);
        return true;
      }
      const decoded = bs58.decode(address);
      if (decoded.length < 25) return false;
      const payload = decoded.subarray(0, decoded.length - 4);
      const checksum = decoded.subarray(decoded.length - 4);
      const hash = doubleSha256(payload);
      return hash[0] === checksum[0] && hash[1] === checksum[1] && hash[2] === checksum[2] && hash[3] === checksum[3];
    }
    if (currency === "eth" || currency === "usdt") {
      return /^0x[0-9a-fA-F]{40}$/.test(address);
    }
    if (currency === "sol") {
      const decoded = bs58.decode(address);
      return decoded.length === 32;
    }
    return true;
  } catch {
    return false;
  }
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
  destinations: Array<{ address: string; amountSatoshis: bigint }>;
  utxos: Array<{ txid: string; vout: number; value: number }>;
  feeRateSatPerByte: number;
  changeAddress: string;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveBtcPrivateKey(params.seed, params.derivationIndex);
  const pubkeyHash = hash160(publicKey);
  const p2wpkhScript = concatBytes(new Uint8Array([0x19, 0x76, 0xa9, 0x14]), pubkeyHash, new Uint8Array([0x88, 0xac]));

  const totalSend = params.destinations.reduce((sum, d) => sum + d.amountSatoshis, 0n);
  const numOutputs = params.destinations.length + 1;
  const sortedUtxos = [...params.utxos].sort((a, b) => b.value - a.value);
  const selectedUtxos: typeof sortedUtxos = [];
  let totalInput = 0n;
  for (const utxo of sortedUtxos) {
    selectedUtxos.push(utxo);
    totalInput += BigInt(utxo.value);
    const estSize = 10 + selectedUtxos.length * 68 + numOutputs * 31;
    const estFee = BigInt(estSize * params.feeRateSatPerByte);
    if (totalInput >= totalSend + estFee) break;
  }

  const estimatedSize = 10 + selectedUtxos.length * 68 + numOutputs * 31;
  const fee = BigInt(estimatedSize * params.feeRateSatPerByte);
  const changeAmount = totalInput - totalSend - fee;

  if (totalInput < totalSend + fee) {
    throw new Error(`Insufficient BTC funds: have ${totalInput} sat, need ${totalSend + fee} sat`);
  }

  const outputs: Array<{ value: bigint; scriptPubKey: Uint8Array }> = params.destinations.map(d => ({
    value: d.amountSatoshis,
    scriptPubKey: addressToScriptPubKey(d.address, "btc"),
  }));
  if (changeAmount > 546n) {
    const changeScript = addressToScriptPubKey(params.changeAddress, "btc");
    outputs.push({ value: changeAmount, scriptPubKey: changeScript });
  }

  const hashPrevouts = doubleSha256(concatBytes(
    ...selectedUtxos.map(u => concatBytes(reverseBytes(hexToBytes(u.txid)), writeUint32LE(u.vout)))
  ));
  const hashSequence = doubleSha256(concatBytes(
    ...selectedUtxos.map(() => writeUint32LE(0xfffffffd))
  ));
  const hashOutputs = doubleSha256(concatBytes(
    ...outputs.map(o => concatBytes(writeUint64LE(o.value), writeVarInt(o.scriptPubKey.length), o.scriptPubKey))
  ));

  const witnesses: Uint8Array[] = [];
  for (let i = 0; i < selectedUtxos.length; i++) {
    const utxo = selectedUtxos[i];
    const preimage = concatBytes(
      writeUint32LE(2),
      hashPrevouts,
      hashSequence,
      reverseBytes(hexToBytes(utxo.txid)),
      writeUint32LE(utxo.vout),
      p2wpkhScript,
      writeUint64LE(BigInt(utxo.value)),
      writeUint32LE(0xfffffffd),
      hashOutputs,
      writeUint32LE(0),
      writeUint32LE(1)
    );
    const sigHash = doubleSha256(preimage);
    const { r, s } = signSecp256k1LowS(sigHash, privateKey);
    const derSig = concatBytes(derEncodeSig(r, s), new Uint8Array([0x01]));
    witnesses.push(concatBytes(
      new Uint8Array([0x02]),
      writeVarInt(derSig.length), derSig,
      writeVarInt(publicKey.length), publicKey
    ));
  }

  const rawTx = concatBytes(
    writeUint32LE(2),
    new Uint8Array([0x00, 0x01]),
    writeVarInt(selectedUtxos.length),
    ...selectedUtxos.map(u => concatBytes(
      reverseBytes(hexToBytes(u.txid)),
      writeUint32LE(u.vout),
      new Uint8Array([0x00]),
      writeUint32LE(0xfffffffd)
    )),
    writeVarInt(outputs.length),
    ...outputs.map(o => concatBytes(
      writeUint64LE(o.value),
      writeVarInt(o.scriptPubKey.length),
      o.scriptPubKey
    )),
    ...witnesses,
    writeUint32LE(0)
  );

  const noWitnessTx = concatBytes(
    writeUint32LE(2),
    writeVarInt(selectedUtxos.length),
    ...selectedUtxos.map(u => concatBytes(
      reverseBytes(hexToBytes(u.txid)),
      writeUint32LE(u.vout),
      new Uint8Array([0x00]),
      writeUint32LE(0xfffffffd)
    )),
    writeVarInt(outputs.length),
    ...outputs.map(o => concatBytes(
      writeUint64LE(o.value),
      writeVarInt(o.scriptPubKey.length),
      o.scriptPubKey
    )),
    writeUint32LE(0)
  );
  const txid = bytesToHex(reverseBytes(doubleSha256(noWitnessTx)));

  return {
    rawHex: bytesToHex(rawTx),
    txHash: txid,
    fromAddress: params.changeAddress,
  };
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

  const dataBytes = params.data && params.data !== "0x"
    ? hexToBytes(params.data.startsWith("0x") ? params.data.slice(2) : params.data)
    : new Uint8Array(0);

  const unsignedFields = [
    numberToRlpBytes(params.chainId),
    numberToRlpBytes(params.nonce),
    bigintToRlpBytes(params.maxPriorityFeePerGas),
    bigintToRlpBytes(params.maxFeePerGas),
    bigintToRlpBytes(params.gasLimit),
    hexToBytes(params.toAddress.startsWith("0x") ? params.toAddress.slice(2) : params.toAddress),
    bigintToRlpBytes(params.valueWei),
    dataBytes,
    [],
  ];

  const unsignedRlp = rlpEncode(unsignedFields);
  const txType = new Uint8Array([0x02]);
  const msgToSign = concatBytes(txType, unsignedRlp);
  const msgHash = keccak_256(msgToSign);

  const { r, s, recovery } = signSecp256k1LowS(msgHash, privateKey);

  let rBytes = r;
  while (rBytes.length > 1 && rBytes[0] === 0) rBytes = rBytes.subarray(1);
  let sBytes = s;
  while (sBytes.length > 1 && sBytes[0] === 0) sBytes = sBytes.subarray(1);

  const signedFields = [
    ...unsignedFields,
    numberToRlpBytes(recovery),
    rBytes,
    sBytes,
  ];

  const signedRlp = rlpEncode(signedFields);
  const rawTx = concatBytes(txType, signedRlp);
  const txHash = "0x" + bytesToHex(keccak_256(rawTx));

  const pubKey = secp256k1.getPublicKey(privateKey, false).subarray(1);
  const fromAddress = "0x" + bytesToHex(keccak_256(pubKey).subarray(12));

  return {
    rawHex: "0x" + bytesToHex(rawTx),
    txHash,
    fromAddress,
  };
}

export function signSolTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  toAddress: string;
  lamports: bigint;
  recentBlockhash: string;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveSolKeypair(params.seed, params.derivationIndex);
  const toPubkey = bs58.decode(params.toAddress);
  const systemProgram = new Uint8Array(32);
  const blockhashBytes = bs58.decode(params.recentBlockhash);

  const transferInstructionData = new Uint8Array(12);
  new DataView(transferInstructionData.buffer).setUint32(0, 2, true);
  const lamportsBuf = new ArrayBuffer(8);
  new DataView(lamportsBuf).setUint32(0, Number(params.lamports & 0xffffffffn), true);
  new DataView(lamportsBuf).setUint32(4, Number((params.lamports >> 32n) & 0xffffffffn), true);
  transferInstructionData.set(new Uint8Array(lamportsBuf), 4);

  const message = concatBytes(
    new Uint8Array([1, 0, 1]),
    compactU16(3),
    publicKey,
    toPubkey,
    systemProgram,
    blockhashBytes,
    compactU16(1),
    new Uint8Array([2]),
    compactU16(2),
    new Uint8Array([0, 1]),
    compactU16(transferInstructionData.length),
    transferInstructionData
  );

  const signature = ed25519.sign(message, privateKey);

  const wireTransaction = concatBytes(
    compactU16(1),
    signature,
    message
  );

  const rawBase64 = Buffer.from(wireTransaction).toString("base64");
  const txHash = bs58.encode(Buffer.from(signature));

  return {
    rawHex: rawBase64,
    txHash,
    fromAddress: bs58.encode(Buffer.from(publicKey)),
  };
}

export function signLtcTransaction(params: {
  seed: Uint8Array;
  derivationIndex: number;
  destinations: Array<{ address: string; amountLitoshis: bigint }>;
  utxos: Array<{ txid: string; vout: number; value: number }>;
  feeRateSatPerByte: number;
  changeAddress: string;
}): SignedTransaction {
  const { privateKey, publicKey } = deriveLtcPrivateKey(params.seed, params.derivationIndex);
  const pubkeyHash = hash160(publicKey);
  const p2wpkhScript = concatBytes(new Uint8Array([0x19, 0x76, 0xa9, 0x14]), pubkeyHash, new Uint8Array([0x88, 0xac]));

  const totalSend = params.destinations.reduce((sum, d) => sum + d.amountLitoshis, 0n);
  const numOutputs = params.destinations.length + 1;
  const sortedUtxos = [...params.utxos].sort((a, b) => b.value - a.value);
  const selectedUtxos: typeof sortedUtxos = [];
  let totalInput = 0n;
  for (const utxo of sortedUtxos) {
    selectedUtxos.push(utxo);
    totalInput += BigInt(utxo.value);
    const estSize = 10 + selectedUtxos.length * 68 + numOutputs * 31;
    const estFee = BigInt(estSize * params.feeRateSatPerByte);
    if (totalInput >= totalSend + estFee) break;
  }

  const estimatedSize = 10 + selectedUtxos.length * 68 + numOutputs * 31;
  const fee = BigInt(estimatedSize * params.feeRateSatPerByte);
  const changeAmount = totalInput - totalSend - fee;

  if (totalInput < totalSend + fee) {
    throw new Error(`Insufficient LTC funds: have ${totalInput} litoshis, need ${totalSend + fee}`);
  }

  const outputs: Array<{ value: bigint; scriptPubKey: Uint8Array }> = params.destinations.map(d => ({
    value: d.amountLitoshis,
    scriptPubKey: addressToScriptPubKey(d.address, "ltc"),
  }));
  if (changeAmount > 10000n) {
    const changeScript = addressToScriptPubKey(params.changeAddress, "ltc");
    outputs.push({ value: changeAmount, scriptPubKey: changeScript });
  }

  const hashPrevouts = doubleSha256(concatBytes(
    ...selectedUtxos.map(u => concatBytes(reverseBytes(hexToBytes(u.txid)), writeUint32LE(u.vout)))
  ));
  const hashSequence = doubleSha256(concatBytes(
    ...selectedUtxos.map(() => writeUint32LE(0xfffffffd))
  ));
  const hashOutputs = doubleSha256(concatBytes(
    ...outputs.map(o => concatBytes(writeUint64LE(o.value), writeVarInt(o.scriptPubKey.length), o.scriptPubKey))
  ));

  const witnesses: Uint8Array[] = [];
  for (let i = 0; i < selectedUtxos.length; i++) {
    const utxo = selectedUtxos[i];
    const preimage = concatBytes(
      writeUint32LE(2),
      hashPrevouts,
      hashSequence,
      reverseBytes(hexToBytes(utxo.txid)),
      writeUint32LE(utxo.vout),
      p2wpkhScript,
      writeUint64LE(BigInt(utxo.value)),
      writeUint32LE(0xfffffffd),
      hashOutputs,
      writeUint32LE(0),
      writeUint32LE(1)
    );
    const sigHash = doubleSha256(preimage);
    const { r, s } = signSecp256k1LowS(sigHash, privateKey);
    const derSig = concatBytes(derEncodeSig(r, s), new Uint8Array([0x01]));
    witnesses.push(concatBytes(
      new Uint8Array([0x02]),
      writeVarInt(derSig.length), derSig,
      writeVarInt(publicKey.length), publicKey
    ));
  }

  const rawTx = concatBytes(
    writeUint32LE(2),
    new Uint8Array([0x00, 0x01]),
    writeVarInt(selectedUtxos.length),
    ...selectedUtxos.map(u => concatBytes(
      reverseBytes(hexToBytes(u.txid)),
      writeUint32LE(u.vout),
      new Uint8Array([0x00]),
      writeUint32LE(0xfffffffd)
    )),
    writeVarInt(outputs.length),
    ...outputs.map(o => concatBytes(
      writeUint64LE(o.value),
      writeVarInt(o.scriptPubKey.length),
      o.scriptPubKey
    )),
    ...witnesses,
    writeUint32LE(0)
  );

  const noWitnessTx = concatBytes(
    writeUint32LE(2),
    writeVarInt(selectedUtxos.length),
    ...selectedUtxos.map(u => concatBytes(
      reverseBytes(hexToBytes(u.txid)),
      writeUint32LE(u.vout),
      new Uint8Array([0x00]),
      writeUint32LE(0xfffffffd)
    )),
    writeVarInt(outputs.length),
    ...outputs.map(o => concatBytes(
      writeUint64LE(o.value),
      writeVarInt(o.scriptPubKey.length),
      o.scriptPubKey
    )),
    writeUint32LE(0)
  );
  const txid = bytesToHex(reverseBytes(doubleSha256(noWitnessTx)));

  return {
    rawHex: bytesToHex(rawTx),
    txHash: txid,
    fromAddress: params.changeAddress,
  };
}
