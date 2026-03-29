export interface UniswapToken {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoColor: string;
  isPopular: boolean;
}

export const WETH_ADDRESS = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2";

export const UNISWAP_TOKEN_LIST: UniswapToken[] = [
  {
    address: "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2",
    symbol: "WETH",
    name: "Wrapped Ether",
    decimals: 18,
    logoColor: "text-blue-400",
    isPopular: true,
  },
  {
    address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    symbol: "USDT",
    name: "Tether USD",
    decimals: 6,
    logoColor: "text-emerald-500",
    isPopular: true,
  },
  {
    address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    symbol: "USDC",
    name: "USD Coin",
    decimals: 6,
    logoColor: "text-blue-500",
    isPopular: true,
  },
  {
    address: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
    symbol: "DAI",
    name: "Dai Stablecoin",
    decimals: 18,
    logoColor: "text-amber-500",
    isPopular: true,
  },
  {
    address: "0x2260FAC5E5542a773Aa44fBCfeDf7C193bc2C599",
    symbol: "WBTC",
    name: "Wrapped Bitcoin",
    decimals: 8,
    logoColor: "text-orange-500",
    isPopular: true,
  },
  {
    address: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984",
    symbol: "UNI",
    name: "Uniswap",
    decimals: 18,
    logoColor: "text-pink-500",
    isPopular: true,
  },
  {
    address: "0x514910771AF9Ca656af840dff83E8264EcF986CA",
    symbol: "LINK",
    name: "Chainlink",
    decimals: 18,
    logoColor: "text-blue-600",
    isPopular: true,
  },
  {
    address: "0x7Fc66500c84A76Ad7e9c93437bFc5Ac33E2DDaE9",
    symbol: "AAVE",
    name: "Aave",
    decimals: 18,
    logoColor: "text-purple-500",
    isPopular: true,
  },
  {
    address: "0xD533a949740bb3306d119CC777fa900bA034cd52",
    symbol: "CRV",
    name: "Curve DAO Token",
    decimals: 18,
    logoColor: "text-yellow-500",
    isPopular: false,
  },
  {
    address: "0xC011a73ee8576Fb46F5E1c5751cA3B9Fe0af2a6F",
    symbol: "SNX",
    name: "Synthetix",
    decimals: 18,
    logoColor: "text-cyan-500",
    isPopular: false,
  },
  {
    address: "0x9f8F72aA9304c8B593d555F12eF6589cC3A579A2",
    symbol: "MKR",
    name: "Maker",
    decimals: 18,
    logoColor: "text-teal-500",
    isPopular: false,
  },
  {
    address: "0x4d224452801ACEd8B2F0aebE155379bb5D594381",
    symbol: "APE",
    name: "ApeCoin",
    decimals: 18,
    logoColor: "text-blue-400",
    isPopular: false,
  },
  {
    address: "0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE",
    symbol: "SHIB",
    name: "Shiba Inu",
    decimals: 18,
    logoColor: "text-orange-400",
    isPopular: true,
  },
  {
    address: "0x85F17Cf997934a597031b2E18a9aB6ebD4B9f6a4",
    symbol: "NEAR",
    name: "NEAR Protocol",
    decimals: 24,
    logoColor: "text-green-500",
    isPopular: false,
  },
  {
    address: "0x111111111117dC0aa78b770fA6A738034120C302",
    symbol: "1INCH",
    name: "1inch",
    decimals: 18,
    logoColor: "text-red-500",
    isPopular: false,
  },
  {
    address: "0x0D8775F648430679A709E98d2b0Cb6250d2887EF",
    symbol: "BAT",
    name: "Basic Attention Token",
    decimals: 18,
    logoColor: "text-orange-600",
    isPopular: false,
  },
  {
    address: "0xC18360217D8F7Ab5e7c516566761Ea12Ce7F9D72",
    symbol: "ENS",
    name: "Ethereum Name Service",
    decimals: 18,
    logoColor: "text-blue-500",
    isPopular: false,
  },
  {
    address: "0x6982508145454Ce325dDbE47a25d4ec3d2311933",
    symbol: "PEPE",
    name: "Pepe",
    decimals: 18,
    logoColor: "text-green-400",
    isPopular: true,
  },
  {
    address: "0x5A98FcBEA516Cf06857215779Fd812CA3beF1B32",
    symbol: "LDO",
    name: "Lido DAO",
    decimals: 18,
    logoColor: "text-cyan-400",
    isPopular: false,
  },
  {
    address: "0xae78736Cd615f374D3085123A210448E74Fc6393",
    symbol: "rETH",
    name: "Rocket Pool ETH",
    decimals: 18,
    logoColor: "text-orange-500",
    isPopular: false,
  },
];

export function findTokenByAddress(address: string): UniswapToken | undefined {
  return UNISWAP_TOKEN_LIST.find(
    (t) => t.address.toLowerCase() === address.toLowerCase()
  );
}

export function findTokenBySymbol(symbol: string): UniswapToken | undefined {
  return UNISWAP_TOKEN_LIST.find(
    (t) => t.symbol.toLowerCase() === symbol.toLowerCase()
  );
}

export function isEvmCurrency(currency: string): boolean {
  return ["eth", "usdt"].includes(currency.toLowerCase());
}

export const NON_EVM_CURRENCIES = ["btc", "ltc", "xmr", "sol"];
