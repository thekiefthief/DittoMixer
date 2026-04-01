import {
  UNISWAP_TOKEN_LIST,
  findTokenByAddress,
  WETH_ADDRESS,
  type UniswapToken,
} from "@shared/uniswap-tokens";
import Decimal from "decimal.js";
import { blockchainService } from "./blockchain/index";
import { EthProvider } from "./blockchain/providers/eth";

export interface SwapQuote {
  inputToken: string;
  outputToken: string;
  inputAmount: string;
  estimatedOutput: string;
  priceImpact: string;
  swapFee: string;
  gasEstimate: string;
  gasEstimateUsd: string;
  exchangeRate: string;
  route: string;
  validUntil: number;
}

export interface SwapTransaction {
  to: string;
  data: string;
  value: string;
  gasLimit: string;
}

const QUOTER_V2 = "0x61fFE014bA17989E743c5F6cB21bF9697530B21e";
const SWAP_ROUTER_02 = "0x68b3465833fb72A70ecDF485E0e4C7bD8665Fc45";
const FEE_TIERS = [500, 3000, 10000];

const quoteCache = new Map<string, { quote: SwapQuote; expiresAt: number }>();
const CACHE_TTL_MS = 30_000;

function padHex(hex: string, bytes: number): string {
  return hex.replace("0x", "").padStart(bytes * 2, "0");
}

function encodeUint256(val: bigint): string {
  return val.toString(16).padStart(64, "0");
}

function encodeAddress(addr: string): string {
  return padHex(addr, 32);
}

function toTokenUnits(amount: string, decimals: number): bigint {
  const d = new Decimal(amount);
  const shifted = d.mul(new Decimal(10).pow(decimals));
  return BigInt(shifted.toFixed(0));
}

function fromTokenUnits(raw: bigint, decimals: number): string {
  const divisor = BigInt(10) ** BigInt(decimals);
  const whole = raw / divisor;
  const frac = raw % divisor;
  const fracStr = frac.toString().padStart(decimals, "0");
  const display = decimals > 8 ? fracStr.slice(0, 8) : fracStr;
  return `${whole}.${display}`;
}

function getEthProvider(): EthProvider {
  const provider = blockchainService.getProvider("eth");
  if (!provider || !(provider instanceof EthProvider)) {
    throw new Error("ETH provider not available");
  }
  return provider;
}

async function quoteSinglePool(
  provider: EthProvider,
  tokenIn: string,
  tokenOut: string,
  amountIn: bigint,
  fee: number
): Promise<{ amountOut: bigint; sqrtPriceX96After: bigint; gasEstimate: bigint } | null> {
  const selector = "0xc6a5026a";
  const data =
    selector +
    encodeAddress(tokenIn) +
    encodeAddress(tokenOut) +
    encodeUint256(amountIn) +
    encodeUint256(BigInt(fee)) +
    encodeUint256(0n);

  try {
    const result = await provider.ethCall(QUOTER_V2, data);
    if (!result || result === "0x" || result.length < 130) return null;
    const hex = result.replace("0x", "");
    const amountOut = BigInt("0x" + hex.slice(0, 64));
    const sqrtPriceX96After = BigInt("0x" + hex.slice(64, 128));
    const gasEstimate = hex.length >= 256 ? BigInt("0x" + hex.slice(192, 256)) : 150000n;
    return { amountOut, sqrtPriceX96After, gasEstimate };
  } catch {
    return null;
  }
}

async function quoteMultiHop(
  provider: EthProvider,
  tokenIn: string,
  tokenOut: string,
  amountIn: bigint,
  fee1: number,
  fee2: number
): Promise<{ amountOut: bigint; gasEstimate: bigint } | null> {
  const path = Buffer.concat([
    Buffer.from(tokenIn.replace("0x", ""), "hex"),
    Buffer.from(fee1.toString(16).padStart(6, "0"), "hex"),
    Buffer.from(WETH_ADDRESS.replace("0x", ""), "hex"),
    Buffer.from(fee2.toString(16).padStart(6, "0"), "hex"),
    Buffer.from(tokenOut.replace("0x", ""), "hex"),
  ]);

  const pathOffset = encodeUint256(64n);
  const amountInEnc = encodeUint256(amountIn);
  const pathLengthEnc = encodeUint256(BigInt(path.length));
  const pathHex = path.toString("hex");
  const paddedPath = pathHex + "0".repeat((32 - (path.length % 32)) % 32 * 2);

  const selector = "0xcdca1753";
  const data = selector + pathOffset + amountInEnc + pathLengthEnc + paddedPath;

  try {
    const result = await provider.ethCall(QUOTER_V2, data);
    if (!result || result === "0x" || result.length < 66) return null;
    const hex = result.replace("0x", "");
    const amountOut = BigInt("0x" + hex.slice(0, 64));
    const gasEstimate = hex.length >= 256 ? BigInt("0x" + hex.slice(192, 256)) : 250000n;
    return { amountOut, gasEstimate };
  } catch {
    return null;
  }
}

interface QuoteResult {
  amountOut: bigint;
  gasEstimate: bigint;
  fee: number;
  isMultiHop: boolean;
  fee2?: number;
}

async function getBestQuote(
  tokenIn: string,
  tokenOut: string,
  amountIn: bigint
): Promise<QuoteResult> {
  const provider = getEthProvider();

  const promises: Promise<QuoteResult | null>[] = [];

  for (const fee of FEE_TIERS) {
    promises.push(
      quoteSinglePool(provider, tokenIn, tokenOut, amountIn, fee).then((r) =>
        r ? { amountOut: r.amountOut, gasEstimate: r.gasEstimate, fee, isMultiHop: false } : null
      )
    );
  }

  const isDirectWeth =
    tokenIn.toLowerCase() === WETH_ADDRESS.toLowerCase() ||
    tokenOut.toLowerCase() === WETH_ADDRESS.toLowerCase();

  if (!isDirectWeth) {
    for (const fee1 of [500, 3000]) {
      for (const fee2 of [500, 3000]) {
        promises.push(
          quoteMultiHop(provider, tokenIn, tokenOut, amountIn, fee1, fee2).then((r) =>
            r ? { amountOut: r.amountOut, gasEstimate: r.gasEstimate, fee: fee1, isMultiHop: true, fee2 } : null
          )
        );
      }
    }
  }

  const results = await Promise.all(promises);
  const valid = results.filter((r): r is QuoteResult => r !== null && r.amountOut > 0n);

  if (valid.length === 0) {
    throw new Error("No liquidity available for this token pair");
  }

  valid.sort((a, b) => (b.amountOut > a.amountOut ? 1 : b.amountOut < a.amountOut ? -1 : 0));
  return valid[0];
}

async function getEthPriceUsd(): Promise<number> {
  try {
    const provider = getEthProvider();
    const usdcAddress = "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48";
    const oneEth = BigInt("1000000000000000000");
    const result = await quoteSinglePool(provider, WETH_ADDRESS, usdcAddress, oneEth, 500);
    if (result && result.amountOut > 0n) {
      return Number(result.amountOut) / 1e6;
    }
  } catch {}
  return 3500;
}

export async function getSwapQuote(
  inputTokenAddress: string,
  outputTokenAddress: string,
  inputAmount: string
): Promise<SwapQuote> {
  const inputToken = findTokenByAddress(inputTokenAddress);
  const outputToken = findTokenByAddress(outputTokenAddress);

  if (!inputToken || !outputToken) {
    throw new Error("Unsupported token pair");
  }

  if (inputTokenAddress.toLowerCase() === outputTokenAddress.toLowerCase()) {
    throw new Error("Input and output tokens must be different");
  }

  const amount = new Decimal(inputAmount);
  if (amount.lte(0)) {
    throw new Error("Amount must be positive");
  }

  const cacheKey = `${inputTokenAddress}-${outputTokenAddress}-${inputAmount}`;
  const cached = quoteCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.quote;
  }

  const amountInRaw = toTokenUnits(inputAmount, inputToken.decimals);
  const best = await getBestQuote(inputTokenAddress, outputTokenAddress, amountInRaw);

  const estimatedOutput = fromTokenUnits(best.amountOut, outputToken.decimals);
  const exchangeRate = new Decimal(estimatedOutput).div(amount);
  const feeBps = best.fee / 10000;
  const grossOutput = new Decimal(estimatedOutput).div(1 - feeBps);
  const swapFee = grossOutput.minus(estimatedOutput);

  const ethPrice = await getEthPriceUsd();
  const gasUnits = Number(best.gasEstimate);
  let gasEstimateEth: number;
  try {
    const provider = getEthProvider();
    const { baseFee } = await provider.getGasParams();
    gasEstimateEth = (gasUnits * Number(baseFee)) / 1e18;
  } catch {
    gasEstimateEth = (gasUnits * 30e9) / 1e18;
  }
  const gasEstimateUsd = gasEstimateEth * ethPrice;

  let priceImpact = new Decimal(0);
  try {
    const spotDecimals = Math.min(inputToken.decimals, 6);
    const spotUnit = toTokenUnits("1", spotDecimals);
    const provider = getEthProvider();
    let spotOut: bigint | null = null;
    if (best.isMultiHop) {
      const r = await quoteMultiHop(provider, inputTokenAddress, outputTokenAddress, spotUnit, best.fee, best.fee2 || 3000);
      if (r) spotOut = r.amountOut;
    } else {
      const r = await quoteSinglePool(provider, inputTokenAddress, outputTokenAddress, spotUnit, best.fee);
      if (r) spotOut = r.amountOut;
    }
    if (spotOut && spotOut > 0n) {
      const spotRate = new Decimal(spotOut.toString()).div(new Decimal(spotUnit.toString()));
      const actualRate = new Decimal(best.amountOut.toString()).div(new Decimal(amountInRaw.toString()));
      if (spotRate.gt(0)) {
        priceImpact = spotRate.minus(actualRate).div(spotRate).mul(100).abs();
      }
    }
  } catch {}

  const route = best.isMultiHop
    ? `${inputToken.symbol} → WETH → ${outputToken.symbol}`
    : `${inputToken.symbol} → ${outputToken.symbol}`;

  const quote: SwapQuote = {
    inputToken: inputTokenAddress,
    outputToken: outputTokenAddress,
    inputAmount: amount.toFixed(inputToken.decimals > 8 ? 8 : inputToken.decimals),
    estimatedOutput: new Decimal(estimatedOutput).toFixed(
      outputToken.decimals > 8 ? 8 : outputToken.decimals
    ),
    priceImpact: priceImpact.toFixed(4),
    swapFee: swapFee.toFixed(outputToken.decimals > 8 ? 8 : outputToken.decimals),
    gasEstimate: gasEstimateEth.toFixed(6),
    gasEstimateUsd: gasEstimateUsd.toFixed(2),
    exchangeRate: exchangeRate.toFixed(8),
    route,
    validUntil: Date.now() + CACHE_TTL_MS,
  };

  quoteCache.set(cacheKey, { quote, expiresAt: Date.now() + CACHE_TTL_MS });
  return quote;
}

const PLATFORM_WETH_MAP: Record<string, string> = {
  eth: WETH_ADDRESS,
  usdt: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
};

export async function getSwapQuoteFromPlatformCurrency(
  platformCurrency: string,
  outputTokenAddress: string,
  inputAmount: string
): Promise<SwapQuote> {
  const inputTokenAddress = PLATFORM_WETH_MAP[platformCurrency.toLowerCase()];
  if (!inputTokenAddress) {
    throw new Error(`DEX swaps only available for EVM currencies (eth, usdt), got: ${platformCurrency}`);
  }
  return getSwapQuote(inputTokenAddress, outputTokenAddress, inputAmount);
}

export function buildSwapCalldata(
  inputTokenAddress: string,
  outputTokenAddress: string,
  amountIn: bigint,
  amountOutMin: bigint,
  recipientAddress: string,
  fee: number,
  isMultiHop: boolean,
  fee2?: number
): string {
  const deadline = BigInt(Math.floor(Date.now() / 1000) + 1800);

  if (isMultiHop) {
    const path = Buffer.concat([
      Buffer.from(inputTokenAddress.replace("0x", ""), "hex"),
      Buffer.from(fee.toString(16).padStart(6, "0"), "hex"),
      Buffer.from(WETH_ADDRESS.replace("0x", ""), "hex"),
      Buffer.from((fee2 || 3000).toString(16).padStart(6, "0"), "hex"),
      Buffer.from(outputTokenAddress.replace("0x", ""), "hex"),
    ]);

    const pathHex = path.toString("hex");
    const paddedPathLen = Math.ceil(path.length / 32) * 32;
    const paddedPath = pathHex.padEnd(paddedPathLen * 2, "0");

    const selector = "0xb858183f";
    const tupleOffset = encodeUint256(32n);
    const pathDataOffset = encodeUint256(128n);
    const recipientEnc = encodeAddress(recipientAddress);
    const amountInEnc = encodeUint256(amountIn);
    const amountOutMinEnc = encodeUint256(amountOutMin);
    const pathLenEnc = encodeUint256(BigInt(path.length));

    return (
      selector +
      tupleOffset +
      pathDataOffset +
      recipientEnc +
      amountInEnc +
      amountOutMinEnc +
      pathLenEnc +
      paddedPath
    );
  }

  const selector = "0x04e45aaf";
  return (
    selector +
    encodeAddress(inputTokenAddress) +
    encodeAddress(outputTokenAddress) +
    encodeUint256(BigInt(fee)) +
    encodeAddress(recipientAddress) +
    encodeUint256(amountIn) +
    encodeUint256(amountOutMin) +
    encodeUint256(0n)
  );
}

export function buildApproveCalldata(spender: string, amount: bigint): string {
  const selector = "0x095ea7b3";
  return selector + encodeAddress(spender) + encodeUint256(amount);
}

export async function buildSwapTransaction(
  inputTokenAddress: string,
  outputTokenAddress: string,
  inputAmount: string,
  recipientAddress: string,
  slippageTolerance: number = 0.5
): Promise<SwapTransaction & { approveData?: string; approveToken?: string; fee: number; isMultiHop: boolean; fee2?: number }> {
  const inputToken = findTokenByAddress(inputTokenAddress);
  const outputToken = findTokenByAddress(outputTokenAddress);
  if (!inputToken || !outputToken) throw new Error("Unsupported token pair");

  const amountIn = toTokenUnits(inputAmount, inputToken.decimals);
  const best = await getBestQuote(inputTokenAddress, outputTokenAddress, amountIn);

  const slippageFactor = new Decimal(1).minus(new Decimal(slippageTolerance).div(100));
  const amountOutMin = BigInt(
    new Decimal(best.amountOut.toString()).mul(slippageFactor).toFixed(0)
  );

  const swapData = buildSwapCalldata(
    inputTokenAddress,
    outputTokenAddress,
    amountIn,
    amountOutMin,
    recipientAddress,
    best.fee,
    best.isMultiHop,
    best.fee2
  );

  const isNativeEth = inputTokenAddress.toLowerCase() === WETH_ADDRESS.toLowerCase();

  let approveData: string | undefined;
  let approveToken: string | undefined;
  if (!isNativeEth) {
    approveData = buildApproveCalldata(SWAP_ROUTER_02, amountIn);
    approveToken = inputTokenAddress;
  }

  return {
    to: SWAP_ROUTER_02,
    data: "0x" + swapData.replace("0x", ""),
    value: isNativeEth ? amountIn.toString() : "0",
    gasLimit: (Number(best.gasEstimate) + 50000).toString(),
    approveData: approveData ? "0x" + approveData.replace("0x", "") : undefined,
    approveToken,
    fee: best.fee,
    isMultiHop: best.isMultiHop,
    fee2: best.fee2,
  };
}

export function getPopularTokens(): UniswapToken[] {
  return UNISWAP_TOKEN_LIST.filter((t) => t.isPopular);
}

export function getAllTokens(): UniswapToken[] {
  return [...UNISWAP_TOKEN_LIST];
}

export function searchTokens(query: string): UniswapToken[] {
  const q = query.toLowerCase().trim();
  if (!q) return UNISWAP_TOKEN_LIST;
  return UNISWAP_TOKEN_LIST.filter(
    (t) =>
      t.symbol.toLowerCase().includes(q) ||
      t.name.toLowerCase().includes(q) ||
      t.address.toLowerCase() === q
  );
}
