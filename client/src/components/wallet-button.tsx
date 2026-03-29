import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/use-wallet";
import { Wallet, LogOut, Copy, Check, ExternalLink, ChevronDown } from "lucide-react";

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function WalletButton() {
  const { address, chainName, isConnected, isConnecting, connect, disconnect } = useWallet();
  const [menuOpen, setMenuOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [menuOpen]);

  const handleCopy = () => {
    if (address) {
      navigator.clipboard.writeText(address);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!isConnected) {
    return (
      <Button
        size="sm"
        variant="outline"
        onClick={connect}
        disabled={isConnecting}
        data-testid="button-connect-wallet"
        className="gap-1.5 border-2"
      >
        <Wallet className="w-4 h-4 retro-turquoise-accent" />
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </Button>
    );
  }

  return (
    <div className="relative" ref={menuRef}>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setMenuOpen(!menuOpen)}
        data-testid="button-wallet-menu"
        className="gap-1.5 font-mono text-xs border-2"
      >
        <div className="w-2 h-2 rounded-sm bg-retro-turquoise" />
        {truncateAddress(address!)}
        <ChevronDown className="w-3 h-3" />
      </Button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-sm border-2 border-border bg-popover p-3 z-50 retro-card" data-testid="wallet-dropdown">
          <div className="mb-3">
            <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Connected Wallet</p>
            <p className="font-mono text-xs break-all" data-testid="text-wallet-address">{address}</p>
          </div>

          {chainName && (
            <div className="mb-3">
              <p className="text-xs text-muted-foreground mb-1 uppercase tracking-wider font-semibold">Network</p>
              <p className="text-sm font-medium" data-testid="text-wallet-network">{chainName}</p>
            </div>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              variant="ghost"
              className="flex-1 text-xs h-8"
              onClick={handleCopy}
              data-testid="button-copy-wallet-address"
            >
              {copied ? <Check className="w-3 h-3 mr-1" /> : <Copy className="w-3 h-3 mr-1" />}
              {copied ? "Copied" : "Copy"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="flex-1 text-xs h-8 text-destructive hover:text-destructive"
              onClick={() => { disconnect(); setMenuOpen(false); }}
              data-testid="button-disconnect-wallet"
            >
              <LogOut className="w-3 h-3 mr-1" />
              Disconnect
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
