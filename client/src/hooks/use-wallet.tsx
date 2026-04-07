import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  useWeb3Modal,
  useWeb3ModalAccount,
  useDisconnect,
} from "@web3modal/ethers/react";
import { BrowserProvider } from "ethers";

import "@/lib/web3modal";
import { web3ModalReady } from "@/lib/web3modal";
import {
  connectWeb3Auth,
  disconnectWeb3Auth,
  isWeb3AuthAvailable,
  getWeb3Auth,
} from "@/lib/web3auth";

type ConnectionMethod = "web3modal" | "web3auth" | null;

type WalletState = {
  address: string | null;
  chainId: number | null;
  chainName: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connectionMethod: ConnectionMethod;
  connect: () => void;
  connectSocial: () => void;
  connectTraditional: () => void;
  disconnect: () => void;
  showChooser: boolean;
  setShowChooser: (show: boolean) => void;
  web3AuthAvailable: boolean;
};

const CHAIN_NAMES: Record<number, string> = {
  1: "Ethereum Mainnet",
  5: "Goerli Testnet",
  11155111: "Sepolia Testnet",
  137: "Polygon",
  56: "BNB Chain",
  42161: "Arbitrum One",
  10: "Optimism",
  8453: "Base",
  43114: "Avalanche",
};

const WalletContext = createContext<WalletState>({
  address: null,
  chainId: null,
  chainName: null,
  isConnected: false,
  isConnecting: false,
  connectionMethod: null,
  connect: () => {},
  connectSocial: () => {},
  connectTraditional: () => {},
  disconnect: () => {},
  showChooser: false,
  setShowChooser: () => {},
  web3AuthAvailable: false,
});

function Web3ModalWalletProvider({ children }: { children: ReactNode }) {
  const { open } = useWeb3Modal();
  const { address: w3mAddress, isConnected: w3mConnected, chainId: w3mChainId, status } = useWeb3ModalAccount();
  const { disconnect: web3Disconnect } = useDisconnect();

  const [w3aAddress, setW3aAddress] = useState<string | null>(null);
  const [w3aChainId, setW3aChainId] = useState<number | null>(null);
  const [w3aConnected, setW3aConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [activeMethod, setActiveMethod] = useState<ConnectionMethod>(null);
  const [showChooser, setShowChooser] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (w3mConnected && w3mAddress && activeMethod !== "web3auth") {
      setActiveMethod("web3modal");
    }
    if (!w3mConnected && activeMethod === "web3modal") {
      setActiveMethod(null);
    }
  }, [w3mConnected, w3mAddress, activeMethod]);

  useEffect(() => {
    let cancelled = false;
    async function checkExistingWeb3Auth() {
      if (!isWeb3AuthAvailable()) return;
      try {
        const w3a = await getWeb3Auth();
        if (cancelled || !mountedRef.current) return;
        if (w3a?.connected && w3a.provider) {
          const provider = new BrowserProvider(w3a.provider);
          const signer = await provider.getSigner();
          if (cancelled || !mountedRef.current) return;
          const addr = await signer.getAddress();
          const network = await provider.getNetwork();
          if (cancelled || !mountedRef.current) return;
          setW3aAddress(addr);
          setW3aChainId(Number(network.chainId));
          setW3aConnected(true);
          setActiveMethod("web3auth");
        }
      } catch (err) {
        console.error("[DittoTumbler] Web3Auth reconnect check failed:", err);
      }
    }
    checkExistingWeb3Auth();
    return () => { cancelled = true; };
  }, []);

  const clearWeb3AuthState = useCallback(() => {
    setW3aAddress(null);
    setW3aChainId(null);
    setW3aConnected(false);
  }, []);

  const connectWallet = useCallback(() => {
    if (isWeb3AuthAvailable()) {
      setShowChooser(true);
    } else {
      open();
    }
  }, [open]);

  const connectSocial = useCallback(async () => {
    setShowChooser(false);
    setIsConnecting(true);

    if (w3mConnected) {
      web3Disconnect();
    }

    try {
      const provider = await connectWeb3Auth();
      if (!mountedRef.current) return;
      if (provider) {
        const ethersProvider = new BrowserProvider(provider);
        const signer = await ethersProvider.getSigner();
        if (!mountedRef.current) return;
        const addr = await signer.getAddress();
        const network = await ethersProvider.getNetwork();
        if (!mountedRef.current) return;
        setW3aAddress(addr);
        setW3aChainId(Number(network.chainId));
        setW3aConnected(true);
        setActiveMethod("web3auth");
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (message !== "User closed the modal") {
        console.error("[DittoTumbler] Web3Auth connect failed:", err);
      }
    } finally {
      if (mountedRef.current) setIsConnecting(false);
    }
  }, [w3mConnected, web3Disconnect]);

  const connectTraditional = useCallback(async () => {
    setShowChooser(false);

    if (w3aConnected) {
      try {
        await disconnectWeb3Auth();
      } catch (err) {
        console.warn("[DittoTumbler] Web3Auth disconnect during switch:", err);
      }
      if (mountedRef.current) {
        clearWeb3AuthState();
        setActiveMethod(null);
      }
    }

    open();
  }, [w3aConnected, open, clearWeb3AuthState]);

  const disconnect = useCallback(async () => {
    if (activeMethod === "web3auth" || w3aConnected) {
      try {
        await disconnectWeb3Auth();
      } catch (err) {
        console.error("[DittoTumbler] Web3Auth disconnect failed:", err);
      }
      if (mountedRef.current) clearWeb3AuthState();
    }
    if (activeMethod === "web3modal" || w3mConnected) {
      web3Disconnect();
    }
    if (mountedRef.current) setActiveMethod(null);
  }, [activeMethod, w3aConnected, w3mConnected, web3Disconnect, clearWeb3AuthState]);

  const isConnectedFinal = activeMethod === "web3auth" ? w3aConnected : w3mConnected;
  const address = activeMethod === "web3auth" ? w3aAddress : (w3mAddress ?? null);
  const chainId = activeMethod === "web3auth" ? w3aChainId : (w3mChainId ?? null);
  const chainName = chainId ? CHAIN_NAMES[chainId] || `Chain ${chainId}` : null;
  const connectingFinal = isConnecting || status === "reconnecting";

  return (
    <WalletContext.Provider
      value={{
        address,
        chainId,
        chainName,
        isConnected: isConnectedFinal,
        isConnecting: connectingFinal,
        connectionMethod: activeMethod,
        connect: connectWallet,
        connectSocial,
        connectTraditional,
        disconnect,
        showChooser,
        setShowChooser,
        web3AuthAvailable: isWeb3AuthAvailable(),
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

function FallbackWalletProvider({ children }: { children: ReactNode }) {
  const [showChooser, setShowChooser] = useState(false);

  return (
    <WalletContext.Provider
      value={{
        address: null,
        chainId: null,
        chainName: null,
        isConnected: false,
        isConnecting: false,
        connectionMethod: null,
        connect: () => {
          console.warn("[DittoTumbler] Wallet connection unavailable — Web3Modal failed to initialize.");
        },
        connectSocial: () => {},
        connectTraditional: () => {},
        disconnect: () => {},
        showChooser,
        setShowChooser,
        web3AuthAvailable: false,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function WalletProvider({ children }: { children: ReactNode }) {
  if (!web3ModalReady) {
    return <FallbackWalletProvider>{children}</FallbackWalletProvider>;
  }
  return <Web3ModalWalletProvider>{children}</Web3ModalWalletProvider>;
}

export const useWallet = () => useContext(WalletContext);
