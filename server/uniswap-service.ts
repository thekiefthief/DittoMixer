import {
  UNISWAP_TOKEN_LIST,
  findTokenByAddress,
  WETH_ADDRESS,
  type UniswapToken,
} from "@shared/uniswap-tokens";
import Decimal from "decimal.js";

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

const SIMULATED_PRICES_USD: Record<string, number> = {
  "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2": 3500,    // WETH
  "0xdAC17F958D2ee523a2206206994597C13D831ec7": 1.0,      // USDT
  "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48": 1.0,      // USDC
  "0x6B175474E89094C44Da98b954EedeAC495271d0F": 1.0,      // DAI
  "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599": 67000,    // WBTC
  "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984": 12.5,     // UNI
  "0x514910771AF9Ca656af840dff83E8264EcF986CA": 18.0,     // LINK
  "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9": 95.0,     // AAVE
  "0xD533a949740bb3306d119CC777fa900bA034cd52": 0.85,     // CRV
  "0xC011a73ee8576Fb46F5E1c5751cA3B9Fe0af2a6F": 3.2,      // SNX
  "0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2": 1650,     // MKR
  "0x4d224452801ACEd8B2F0aebE155379bb5D594381": 1.8,      // APE
  "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE": 0.000025, // SHIB
  "0x85F17Cf997934a597031b2E18a9aB6ebD4B9f6a4": 7.5,      // NEAR
  "0x111111111117dC0aa78b770fA6A738034120C302": 0.55,     // 1INCH
  "0x0D8775F648430679A709E98d2b0Cb6250d2887EF": 0.28,     // BAT
  "0xC18360217D8F7Ab5e7c516566761Ea12Ce7F9D72": 28.0,     // ENS
  "0x6982508145454Ce325dDbE47a25d4ec3d2311933": 0.000015,  // PEPE
  "0x5A98FcBEA516Cf06857215779Fd812CA3beF1B32": 2.4,      // LDO
  "0xae78736Cd615f374D3085123A210448E74Fc6393": 3700,     // rETH
};

const PLATFORM_CURRENCY_PRICES_USD: Record<string, number> = {
  eth: 3500,
  usdt: 1.0,
  btc: 67000,
  ltc: 85,
  xmr: 165,
  sol: 175,
};

function getTokenPriceUsd(address: string): number {
  return SIMULATED_PRICES_USD[address] || 1.0;
}

function getPlatformCurrencyPriceUsd(currency: string): number {
  return PLATFORM_CURRENCY_PRICES_USD[currency.toLowerCase()] || 1.0;
}

function addJitter(value: number, jitterPercent: number = 0.5): number {
  const jitter = (Math.random() - 0.5) * 2 * (jitterPercent / 100);
  return value * (1 + jitter);
}

export function getSwapQuote(
  inputTokenAddress: string,
  outputTokenAddress: string,
  inputAmount: string
): SwapQuote {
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

  const inputPriceUsd = getTokenPriceUsd(inputTokenAddress);
  const outputPriceUsd = getTokenPriceUsd(outputTokenAddress);

  const exchangeRate = addJitter(inputPriceUsd / outputPriceUsd);
  const rawOutput = amount.mul(exchangeRate);

  const uniswapFeeRate = 0.003;
  const swapFee = rawOutput.mul(uniswapFeeRate);
  const estimatedOutput = rawOutput.minus(swapFee);

  const inputValueUsd = amount.mul(inputPriceUsd).toNumber();
  let priceImpact: number;
  if (inputValueUsd > 100000) {
    priceImpact = addJitter(0.8, 20);
  } else if (inputValueUsd > 10000) {
    priceImpact = addJitter(0.3, 20);
  } else {
    priceImpact = addJitter(0.05, 30);
  }

  const gasEstimateGwei = addJitter(150000);
  const gasPriceGwei = addJitter(30);
  const gasEstimateEth = (gasEstimateGwei * gasPriceGwei) / 1e9;
  const gasEstimateUsd = gasEstimateEth * 3500;

  const needsMultiHop =
    inputTokenAddress !== WETH_ADDRESS && outputTokenAddress !== WETH_ADDRESS;
  const route = needsMultiHop
    ? `${inputToken.symbol} → WETH → ${outputToken.symbol}`
    : `${inputToken.symbol} → ${outputToken.symbol}`;

  return {
    inputToken: inputTokenAddress,
    outputToken: outputTokenAddress,
    inputAmount: amount.toFixed(inputToken.decimals > 8 ? 8 : inputToken.decimals),
    estimatedOutput: estimatedOutput.toFixed(
      outputToken.decimals > 8 ? 8 : outputToken.decimals
    ),
    priceImpact: priceImpact.toFixed(4),
    swapFee: swapFee.toFixed(outputToken.decimals > 8 ? 8 : outputToken.decimals),
    gasEstimate: gasEstimateEth.toFixed(6),
    gasEstimateUsd: gasEstimateUsd.toFixed(2),
    exchangeRate: new Decimal(exchangeRate).toFixed(8),
    route,
    validUntil: Date.now() + 30000,
  };
}

export function getSwapQuoteFromPlatformCurrency(
  platformCurrency: string,
  outputTokenAddress: string,
  inputAmount: string
): SwapQuote {
  const outputToken = findTokenByAddress(outputTokenAddress);
  if (!outputToken) {
    throw new Error("Unsupported output token");
  }

  const amount = new Decimal(inputAmount);
  if (amount.lte(0)) {
    throw new Error("Amount must be positive");
  }

  const inputPriceUsd = getPlatformCurrencyPriceUsd(platformCurrency);
  const outputPriceUsd = getTokenPriceUsd(outputTokenAddress);

  const exchangeRate = addJitter(inputPriceUsd / outputPriceUsd);
  const rawOutput = amount.mul(exchangeRate);

  const uniswapFeeRate = 0.003;
  const swapFee = rawOutput.mul(uniswapFeeRate);
  const estimatedOutput = rawOutput.minus(swapFee);

  const inputValueUsd = amount.mul(inputPriceUsd).toNumber();
  let priceImpact: number;
  if (inputValueUsd > 100000) {
    priceImpact = addJitter(0.8, 20);
  } else if (inputValueUsd > 10000) {
    priceImpact = addJitter(0.3, 20);
  } else {
    priceImpact = addJitter(0.05, 30);
  }

  const gasEstimateGwei = addJitter(150000);
  const gasPriceGwei = addJitter(30);
  const gasEstimateEth = (gasEstimateGwei * gasPriceGwei) / 1e9;
  const gasEstimateUsd = gasEstimateEth * 3500;

  const currencySymbol = platformCurrency.toUpperCase();
  const route = `${currencySymbol} → WETH → ${outputToken.symbol}`;

  return {
    inputToken: platformCurrency,
    outputToken: outputTokenAddress,
    inputAmount: amount.toFixed(8),
    estimatedOutput: estimatedOutput.toFixed(
      outputToken.decimals > 8 ? 8 : outputToken.decimals
    ),
    priceImpact: priceImpact.toFixed(4),
    swapFee: swapFee.toFixed(outputToken.decimals > 8 ? 8 : outputToken.decimals),
    gasEstimate: gasEstimateEth.toFixed(6),
    gasEstimateUsd: gasEstimateUsd.toFixed(2),
    exchangeRate: new Decimal(exchangeRate).toFixed(8),
    route,
    validUntil: Date.now() + 30000,
  };
}

export function buildSwapTransaction(
  inputTokenAddress: string,
  outputTokenAddress: string,
  inputAmount: string,
  recipientAddress: string,
  slippageTolerance: number = 0.5
): SwapTransaction {
  const quote = getSwapQuote(inputTokenAddress, outputTokenAddress, inputAmount);
  const minOutput = new Decimal(quote.estimatedOutput).mul(
    1 - slippageTolerance / 100
  );

  const encodedData = `0x${Buffer.from(
    JSON.stringify({
      method: "exactInputSingle",
      params: {
        tokenIn: inputTokenAddress,
        tokenOut: outputTokenAddress,
        fee: 3000,
        recipient: recipientAddress,
        deadline: Math.floor(Date.now() / 1000) + 1800,
        amountIn: inputAmount,
        amountOutMinimum: minOutput.toFixed(8),
        sqrtPriceLimitX96: "0",
      },
    })
  ).toString("hex")}`;

  return {
    to: "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    data: encodedData,
    value: inputTokenAddress === WETH_ADDRESS ? inputAmount : "0",
    gasLimit: "250000",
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
