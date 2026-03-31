export interface CurrencyConfig {
  symbol: string;
  name: string;
  iconColor: string;
  networkFee: number;
  minMixAmount: number;
  minStakeAmount: number;
  addressRegex: RegExp;
  mockAddressPrefix: string;
  mockAddressLength: number;
  mockAddressChars: string;
  ownerWallet: string;
  decimals: number;
  explorerTxUrl: string;
  explorerAddressUrl: string;
}

export const CURRENCY_REGISTRY: Record<string, CurrencyConfig> = {
  btc: {
    symbol: "BTC",
    name: "Bitcoin",
    iconColor: "text-amber-500",
    networkFee: 0.00005,
    minMixAmount: 0.001,
    minStakeAmount: 0.001,
    addressRegex: /^(bc1|1|3)[a-zA-HJ-NP-Z0-9]{25,62}$/,
    mockAddressPrefix: "bc1q",
    mockAddressLength: 38,
    mockAddressChars: "abcdefghijklmnopqrstuvwxyz023456789",
    ownerWallet: "bc1qownerwallet000000000000000000000000000",
    decimals: 8,
    explorerTxUrl: "https://mempool.space/tx/",
    explorerAddressUrl: "https://mempool.space/address/",
  },
  eth: {
    symbol: "ETH",
    name: "Ethereum",
    iconColor: "text-blue-400",
    networkFee: 0.002,
    minMixAmount: 0.01,
    minStakeAmount: 0.01,
    addressRegex: /^0x[a-fA-F0-9]{40}$/,
    mockAddressPrefix: "0x",
    mockAddressLength: 42,
    mockAddressChars: "abcdef0123456789",
    ownerWallet: "0x000000000000000000000000000000000000dead",
    decimals: 18,
    explorerTxUrl: "https://etherscan.io/tx/",
    explorerAddressUrl: "https://etherscan.io/address/",
  },
  ltc: {
    symbol: "LTC",
    name: "Litecoin",
    iconColor: "text-gray-400",
    networkFee: 0.0001,
    minMixAmount: 0.01,
    minStakeAmount: 0.01,
    addressRegex: /^(L|M|ltc1)[a-zA-HJ-NP-Z0-9]{25,62}$/,
    mockAddressPrefix: "ltc1q",
    mockAddressLength: 43,
    mockAddressChars: "abcdefghijklmnopqrstuvwxyz023456789",
    ownerWallet: "ltc1qownerwallet0000000000000000000000000",
    decimals: 8,
    explorerTxUrl: "https://litecoinspace.org/tx/",
    explorerAddressUrl: "https://litecoinspace.org/address/",
  },
  xmr: {
    symbol: "XMR",
    name: "Monero",
    iconColor: "text-orange-500",
    networkFee: 0.0001,
    minMixAmount: 0.01,
    minStakeAmount: 0.01,
    addressRegex: /^4[0-9AB][1-9A-HJ-NP-Za-km-z]{93}$/,
    mockAddressPrefix: "4A",
    mockAddressLength: 95,
    mockAddressChars: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    ownerWallet: "4A111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111",
    decimals: 12,
    explorerTxUrl: "https://xmrchain.net/tx/",
    explorerAddressUrl: "https://xmrchain.net/search?value=",
  },
  sol: {
    symbol: "SOL",
    name: "Solana",
    iconColor: "text-purple-500",
    networkFee: 0.00025,
    minMixAmount: 0.1,
    minStakeAmount: 0.1,
    addressRegex: /^[1-9A-HJ-NP-Za-km-z]{32,44}$/,
    mockAddressPrefix: "So1",
    mockAddressLength: 44,
    mockAddressChars: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz",
    ownerWallet: "So111111111111111111111111111111111111111111",
    decimals: 9,
    explorerTxUrl: "https://solscan.io/tx/",
    explorerAddressUrl: "https://solscan.io/account/",
  },
  usdt: {
    symbol: "USDT",
    name: "Tether",
    iconColor: "text-emerald-500",
    networkFee: 1.0,
    minMixAmount: 10,
    minStakeAmount: 10,
    addressRegex: /^0x[a-fA-F0-9]{40}$/,
    mockAddressPrefix: "0x",
    mockAddressLength: 42,
    mockAddressChars: "abcdef0123456789",
    ownerWallet: "0x0000000000000000000000000000000000000001",
    decimals: 6,
    explorerTxUrl: "https://etherscan.io/tx/",
    explorerAddressUrl: "https://etherscan.io/address/",
  },
};

export const SUPPORTED_CURRENCIES = Object.keys(CURRENCY_REGISTRY) as string[];

export function getCurrency(key: string): CurrencyConfig {
  const config = CURRENCY_REGISTRY[key];
  if (!config) throw new Error(`Unsupported currency: ${key}`);
  return config;
}
