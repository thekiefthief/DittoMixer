import { createWeb3Modal, defaultConfig } from "@web3modal/ethers/react";
import { checkDomainWhitelist } from "./domain-check";

const projectId = import.meta.env.VITE_WALLETCONNECT_API_KEY || import.meta.env.VITE_WALLETCONNECT_PROJECT_ID;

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

checkDomainWhitelist("WalletConnect Cloud", "https://cloud.walletconnect.com");

export let web3ModalReady = false;
export let web3ModalError: string | null = null;

if (!projectId) {
  web3ModalError = "WalletConnect project ID is not configured. Wallet connection via WalletConnect is unavailable.";
  console.warn("[DittoTumbler]", web3ModalError);
} else {
  try {
    createWeb3Modal({
      ethersConfig,
      chains: import.meta.env.PROD
        ? [mainnet, polygon, arbitrum]
        : [mainnet, sepolia, polygon, arbitrum],
      projectId,
      enableAnalytics: false,
      themeMode: "dark",
      themeVariables: {
        "--w3m-accent": "#10b981",
      },
      featuredWalletIds: [],
    });
    web3ModalReady = true;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    web3ModalError = `Web3Modal initialization failed: ${message}`;
    console.warn("[DittoTumbler]", web3ModalError);
  }
}
