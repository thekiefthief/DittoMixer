import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import type { ReactNode } from "react";
import {
  useWeb3Modal,
  useWeb3ModalAccount,
  useDisconnect,
  useWeb3ModalEvents,
} from "@web3modal/ethers/react";
import { BrowserProvider } from "ethers";

import "@/lib/web3modal";
import { web3ModalReady, web3ModalError } from "@/lib/web3modal";
import {
  connectWeb3Auth,
  disconnectWeb3Auth,
  isWeb3AuthAvailable,
  getWeb3Auth,
  getWeb3AuthInitError,
} from "@/lib/web3auth";
import { toast } from "@/hooks/use-toast";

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
  web3ModalAvailable: boolean;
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
  web3ModalAvailable: false,
});

function isUserCancelError(message: string): boolean {
  const cancelPatterns = [
    "user closed the modal",
    "user closed",
    "user rejected",
    "user denied",
    "user cancelled",
    "user canceled",
    "rejected the request",
  ];
  const lower = message.toLowerCase();
  return cancelPatterns.some((p) => lower.includes(p));
}

function Web3ModalWalletProvider({ children }: { children: ReactNode }) {
  const { open } = useWeb3Modal();
  const { address: w3mAddress, isConnected: w3mConnected, chainId: w3mChainId, status } = useWeb3ModalAccount();
  const { disconnect: web3Disconnect } = useDisconnect();
  const modalEvents = useWeb3ModalEvents();

  const [w3aAddress, setW3aAddress] = useState<string | null>(null);
  const [w3aChainId, setW3aChainId] = useState<number | null>(null);
  const [w3aConnected, setW3aConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [activeMethod, setActiveMethod] = useState<ConnectionMethod>(null);
  const [showChooser, setShowChooser] = useState(false);
  const [w3aInitialized, setW3aInitialized] = useState(!isWeb3AuthAvailable());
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
    if (!modalEvents?.data) return;
    const { event } = modalEvents.data;
    if (event === "MODAL_CLOSE" && !w3mConnected && activeMethod !== "web3auth") {
      toast({
        title: "Connection Cancelled",
        description: "Wallet connection was cancelled.",
      });
    }
    if (event === "CONNECT_ERROR") {
      toast({
        title: "Connection Failed",
        description: "Failed to connect wallet. Please try again.",
        variant: "destructive",
      });
    }
  }, [modalEvents?.data?.timestamp]);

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
      } finally {
        if (!cancelled && mountedRef.current) {
          setW3aInitialized(true);
        }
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

  const connectWallet = useCallback(async () => {
    const socialAvail = isWeb3AuthAvailable() && !getWeb3AuthInitError();
    if (socialAvail) {
      setShowChooser(true);
    } else {
      try {
        await open();
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        if (isUserCancelError(message)) {
          toast({
            title: "Connection Cancelled",
            description: "Wallet connection was cancelled.",
          });
        } else {
          console.error("[DittoTumbler] Web3Modal open failed:", err);
          toast({
            title: "Connection Failed",
            description: message || "Failed to open wallet connection. Please try again.",
            variant: "destructive",
          });
        }
      }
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
        toast({
          title: "Connected",
          description: `Social login connected: ${addr.slice(0, 6)}...${addr.slice(-4)}`,
        });
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      if (isUserCancelError(message)) {
        toast({
          title: "Connection Cancelled",
          description: "Social login was cancelled.",
        });
      } else {
        console.error("[DittoTumbler] Web3Auth connect failed:", err);
        toast({
          title: "Social Login Failed",
          description: message || "Could not connect via social login. Please try again.",
          variant: "destructive",
        });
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

    try {
      await open();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (isUserCancelError(message)) {
        toast({
          title: "Connection Cancelled",
          description: "Wallet connection was cancelled.",
        });
      } else {
        console.error("[DittoTumbler] Web3Modal connect failed:", err);
        toast({
          title: "Connection Failed",
          description: message || "Failed to open wallet connection. Please try again.",
          variant: "destructive",
        });
      }
    }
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
    if (mountedRef.current) {
      setActiveMethod(null);
      toast({
        title: "Disconnected",
        description: "Wallet has been disconnected.",
      });
    }
  }, [activeMethod, w3aConnected, w3mConnected, web3Disconnect, clearWeb3AuthState]);

  const isConnectedFinal = activeMethod === "web3auth" ? w3aConnected : w3mConnected;
  const address = activeMethod === "web3auth" ? w3aAddress : (w3mAddress ?? null);
  const chainId = activeMethod === "web3auth" ? w3aChainId : (w3mChainId ?? null);
  const chainName = chainId ? CHAIN_NAMES[chainId] || `Chain ${chainId}` : null;
  const connectingFinal = isConnecting || status === "reconnecting";

  const w3aAvailable = isWeb3AuthAvailable() && (w3aInitialized ? !getWeb3AuthInitError() : true);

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
        web3AuthAvailable: w3aAvailable,
        web3ModalAvailable: web3ModalReady,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

function FallbackWalletProvider({ children }: { children: ReactNode }) {
  const [showChooser, setShowChooser] = useState(false);
  const [w3aChecked, setW3aChecked] = useState(false);
  const [w3aAddress, setW3aAddress] = useState<string | null>(null);
  const [w3aChainId, setW3aChainId] = useState<number | null>(null);
  const [w3aConnected, setW3aConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function init() {
      if (!isWeb3AuthAvailable()) {
        setW3aChecked(true);
        return;
      }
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
        }
      } catch (err) {
        console.error("[DittoTumbler] Web3Auth init check failed in fallback:", err);
      } finally {
        if (!cancelled && mountedRef.current) {
          setW3aChecked(true);
        }
      }
    }
    init();
    return () => { cancelled = true; };
  }, []);

  const socialAvailable = isWeb3AuthAvailable() && (w3aChecked ? !getWeb3AuthInitError() : true);

  const handleConnect = useCallback(() => {
    if (socialAvailable) {
      setShowChooser(true);
      return;
    }
    toast({
      title: "Wallet Unavailable",
      description: web3ModalError || "No wallet connection methods are available. Please check your configuration.",
      variant: "destructive",
    });
  }, [socialAvailable]);

  const handleConnectTraditional = useCallback(() => {
    toast({
      title: "Wallet Unavailable",
      description: web3ModalError || "Wallet connection via WalletConnect is not available.",
      variant: "destructive",
    });
  }, []);

  const handleConnectSocial = useCallback(async () => {
    setShowChooser(false);
    if (!isWeb3AuthAvailable() || getWeb3AuthInitError()) {
      toast({
        title: "Social Login Unavailable",
        description: getWeb3AuthInitError() || "Social login is not configured.",
        variant: "destructive",
      });
      return;
    }
    setIsConnecting(true);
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
        toast({
          title: "Connected",
          description: `Social login connected: ${addr.slice(0, 6)}...${addr.slice(-4)}`,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      if (isUserCancelError(message)) {
        toast({
          title: "Connection Cancelled",
          description: "Social login was cancelled.",
        });
      } else {
        console.error("[DittoTumbler] Web3Auth connect failed:", err);
        toast({
          title: "Social Login Failed",
          description: message || "Could not connect via social login.",
          variant: "destructive",
        });
      }
    } finally {
      if (mountedRef.current) setIsConnecting(false);
    }
  }, []);

  const handleDisconnect = useCallback(async () => {
    if (w3aConnected) {
      try {
        await disconnectWeb3Auth();
      } catch (err) {
        console.error("[DittoTumbler] Web3Auth disconnect failed:", err);
      }
      if (mountedRef.current) {
        setW3aAddress(null);
        setW3aChainId(null);
        setW3aConnected(false);
        toast({
          title: "Disconnected",
          description: "Wallet has been disconnected.",
        });
      }
    }
  }, [w3aConnected]);

  const chainName = w3aChainId ? CHAIN_NAMES[w3aChainId] || `Chain ${w3aChainId}` : null;

  return (
    <WalletContext.Provider
      value={{
        address: w3aAddress,
        chainId: w3aChainId,
        chainName,
        isConnected: w3aConnected,
        isConnecting,
        connectionMethod: w3aConnected ? "web3auth" : null,
        connect: handleConnect,
        connectSocial: handleConnectSocial,
        connectTraditional: handleConnectTraditional,
        disconnect: handleDisconnect,
        showChooser,
        setShowChooser,
        web3AuthAvailable: socialAvailable,
        web3ModalAvailable: false,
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
