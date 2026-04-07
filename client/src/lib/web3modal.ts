import { createWeb3Modal, defaultConfig } from "@web3modal/ethers/react";

const projectId = import.meta.env.VITE_WALLETCONNECT_API_KEY || import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

if (!projectId) {
  console.warn(
    "[DittoTumbler] VITE_WALLETCONNECT_API_KEY is not set. " +
    "WalletConnect features may not work. Get a free project ID at https://cloud.walletconnect.com"
  );
}

const mainnet = {
  chainId: 1,
  name: "Ethereum",
  currency: "ETH",
  explorerUrl: "https://etherscan.io",
  rpcUrl: "https://ethereum-rpc.publicnode.com",
};

const sepolia = {
  chainId: 11155111,
  name: "Sepolia",
  currency: "ETH",
  explorerUrl: "https://sepolia.etherscan.io",
  rpcUrl: "https://rpc.sepolia.org",
};

const polygon = {
  chainId: 137,
  name: "Polygon",
  currency: "MATIC",
  explorerUrl: "https://polygonscan.com",
  rpcUrl: "https://polygon-rpc.com",
};

const arbitrum = {
  chainId: 42161,
  name: "Arbitrum",
  currency: "ETH",
  explorerUrl: "https://arbiscan.io",
  rpcUrl: "https://arb1.arbitrum.io/rpc",
};

const metadata = {
  name: "DittoTumbler",
  description: "Privacy-first crypto tumbler & mixer",
  url: typeof window !== "undefined" ? window.location.origin : "https://dittotumbler.com",
  icons: [],
};

let isIframe = false;
try {
  isIframe = typeof window !== "undefined" && window.self !== window.top;
} catch {
  isIframe = true;
}

const ethersConfig = defaultConfig({
  metadata,
  enableEIP6963: true,
  enableInjected: true,
  enableCoinbase: !isIframe,
});

export let web3ModalReady = false;

try {
  createWeb3Modal({
    ethersConfig,
    chains: [mainnet, sepolia, polygon, arbitrum],
    projectId: projectId || "PLACEHOLDER",
    enableAnalytics: false,
    themeMode: "dark",
    themeVariables: {
      "--w3m-accent": "#10b981",
    },
    featuredWalletIds: [],
  });
  web3ModalReady = true;
} catch (err) {
  console.warn(
    "[DittoTumbler] Web3Modal initialization failed. Wallet features may be unavailable.",
    err
  );
}
