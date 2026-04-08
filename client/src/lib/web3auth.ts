import { Web3Auth } from "@web3auth/modal";
import { EthereumPrivateKeyProvider } from "@web3auth/ethereum-provider";
import { CHAIN_NAMESPACES, WEB3AUTH_NETWORK } from "@web3auth/base";
import type { IProvider } from "@web3auth/base";

const clientId = import.meta.env.VITE_WEB3AUTH_CLIENT_ID || "";

const chainConfig = {
  chainNamespace: CHAIN_NAMESPACES.EIP155,
  chainId: "0x1",
  rpcTarget: "https://ethereum-rpc.publicnode.com",
  displayName: "Ethereum Mainnet",
  blockExplorerUrl: "https://etherscan.io",
  ticker: "ETH",
  tickerName: "Ethereum",
};

const EXPECTED_PROD_DOMAIN = "dittotumbler.com";

if (import.meta.env.PROD && typeof window !== "undefined") {
  const currentHost = window.location.hostname;
  if (currentHost !== EXPECTED_PROD_DOMAIN && !currentHost.endsWith(`.${EXPECTED_PROD_DOMAIN}`)) {
    console.warn(
      `[DittoTumbler] Running on "${currentHost}" which differs from expected domain "${EXPECTED_PROD_DOMAIN}". ` +
      `Ensure this domain is whitelisted in the Web3Auth dashboard (https://dashboard.web3auth.io) ` +
      `for social login to work.`
    );
  }
}

let web3authInstance: Web3Auth | null = null;
let initPromise: Promise<void> | null = null;
let _initError: string | null = clientId ? null : "Web3Auth client ID is not configured. Social login is unavailable.";

export function isWeb3AuthAvailable(): boolean {
  return !!clientId;
}

export function getWeb3AuthInitError(): string | null {
  return _initError;
}

export async function getWeb3Auth(): Promise<Web3Auth | null> {
  if (!clientId) {
    return null;
  }

  if (web3authInstance) {
    if (!initPromise) {
      return web3authInstance;
    }
    await initPromise;
    return web3authInstance;
  }

  const privateKeyProvider = new EthereumPrivateKeyProvider({
    config: { chainConfig },
  });

  const isProduction = import.meta.env.PROD;

  web3authInstance = new Web3Auth({
    clientId,
    web3AuthNetwork: isProduction ? WEB3AUTH_NETWORK.SAPPHIRE_MAINNET : WEB3AUTH_NETWORK.SAPPHIRE_DEVNET,
    privateKeyProvider,
    uiConfig: {
      appName: "DittoTumbler",
      mode: "dark",
      loginMethodsOrder: ["google", "twitter", "discord", "email_passwordless"],
      primaryButton: "socialLogin",
    },
  });

  initPromise = web3authInstance.initModal().then(() => {
    initPromise = null;
    _initError = null;
  }).catch((err) => {
    const message = err instanceof Error ? err.message : String(err);
    _initError = `Web3Auth initialization failed: ${message}`;
    console.error("[DittoTumbler]", _initError);
    web3authInstance = null;
    initPromise = null;
  });

  await initPromise;
  return web3authInstance;
}

export async function connectWeb3Auth(): Promise<IProvider | null> {
  const w3a = await getWeb3Auth();
  if (!w3a) {
    throw new Error(_initError || "Web3Auth is not available");
  }
  const provider = await w3a.connect();
  return provider;
}

export async function disconnectWeb3Auth(): Promise<void> {
  if (web3authInstance?.connected) {
    await web3authInstance.logout();
  }
}

export async function getWeb3AuthProvider(): Promise<IProvider | null> {
  if (web3authInstance?.connected && web3authInstance.provider) {
    return web3authInstance.provider;
  }
  return null;
}

export function isWeb3AuthConnected(): boolean {
  return !!web3authInstance?.connected;
}
