import { createContext, useContext } from "react";
import type { ReactNode } from "react";
import {
  useWeb3Modal,
  useWeb3ModalAccount,
  useDisconnect,
} from "@web3modal/ethers/react";

import "@/lib/web3modal";

type WalletState = {
  address: string | null;
  chainId: number | null;
  chainName: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => void;
  disconnect: () => void;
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
  connect: () => {},
  disconnect: () => {},
});

export function WalletProvider({ children }: { children: ReactNode }) {
  const { open } = useWeb3Modal();
  const { address, isConnected, chainId, status } = useWeb3ModalAccount();
  const { disconnect: web3Disconnect } = useDisconnect();

  const connect = () => {
    open();
  };

  const disconnect = () => {
    web3Disconnect();
  };

  const chainName = chainId ? CHAIN_NAMES[chainId] || `Chain ${chainId}` : null;

  return (
    <WalletContext.Provider
      value={{
        address: address ?? null,
        chainId: chainId ?? null,
        chainName,
        isConnected,
        isConnecting: status === "reconnecting",
        connect,
        disconnect,
      }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export const useWallet = () => useContext(WalletContext);
