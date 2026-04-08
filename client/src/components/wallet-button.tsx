import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/use-wallet";
import { Wallet, LogOut, Copy, Check, ChevronDown, Mail, AlertTriangle } from "lucide-react";
import { SiGoogle, SiX, SiDiscord } from "react-icons/si";

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

export function ConnectionChooser() {
  const { setShowChooser, connectSocial, connectTraditional, web3AuthAvailable, web3ModalAvailable } = useWallet();
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setShowChooser(false);
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [setShowChooser]);

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) setShowChooser(false);
  };

  const neitherAvailable = !web3AuthAvailable && !web3ModalAvailable;

  return (
    <div
      ref={overlayRef}
      onClick={handleOverlayClick}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm"
      data-testid="modal-connection-chooser"
    >
      <div className="w-full max-w-sm mx-4 rounded-2xl border-2 border-border bg-card p-6 shadow-2xl">
        <h3 className="text-lg font-bold mb-1 text-center">Connect to DittoTumbler</h3>
        <p className="text-sm text-muted-foreground mb-5 text-center">
          Choose how you'd like to connect
        </p>

        {neitherAvailable && (
          <div className="flex items-start gap-2 p-3 mb-4 rounded-lg bg-destructive/10 border border-destructive/20" data-testid="alert-no-providers">
            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
            <p className="text-xs text-destructive">
              No connection methods are currently available. Please check your configuration or try again later.
            </p>
          </div>
        )}

        <div className="space-y-3">
          {web3AuthAvailable && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Social & Email Login
              </p>
              <Button
                variant="outline"
                className="w-full justify-start gap-3 h-12 text-sm font-medium"
                onClick={connectSocial}
                data-testid="button-connect-social"
              >
                <div className="flex items-center gap-1.5">
                  <SiGoogle className="w-4 h-4 text-red-500" />
                  <SiX className="w-4 h-4" />
                  <SiDiscord className="w-4 h-4 text-indigo-500" />
                  <Mail className="w-4 h-4 text-blue-500" />
                </div>
                Continue with Social / Email
              </Button>
            </div>
          )}

          {web3AuthAvailable && web3ModalAvailable && (
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">or</span>
              </div>
            </div>
          )}

          {web3ModalAvailable && (
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
                Crypto Wallet
              </p>
              <Button
                variant="outline"
                className="w-full justify-start gap-3 h-12 text-sm font-medium"
                onClick={connectTraditional}
                data-testid="button-connect-traditional"
              >
                <Wallet className="w-5 h-5 pop-mint" />
                MetaMask, WalletConnect, Coinbase…
              </Button>
            </div>
          )}
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="w-full mt-4 text-xs text-muted-foreground"
          onClick={() => setShowChooser(false)}
          data-testid="button-close-chooser"
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}

export function WalletButton() {
  const { address, chainName, isConnected, isConnecting, connect, disconnect, connectionMethod } = useWallet();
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
        className="gap-1.5"
      >
        <Wallet className="w-4 h-4 pop-mint" />
        {isConnecting ? "Connecting..." : "Connect Wallet"}
      </Button>
    );
  }

  const methodLabel = connectionMethod === "web3auth" ? "Social Login" : "Wallet";

  return (
    <div className="relative" ref={menuRef}>
      <Button
        size="sm"
        variant="outline"
        onClick={() => setMenuOpen(!menuOpen)}
        data-testid="button-wallet-menu"
        className="gap-1.5 font-mono text-xs"
      >
        <div className="w-2 h-2 rounded-full bg-pop-mint" />
        {truncateAddress(address!)}
        <ChevronDown className="w-3 h-3" />
      </Button>

      {menuOpen && (
        <div className="absolute right-0 top-full mt-2 w-64 rounded-lg border border-border bg-popover p-3 z-50 shadow-lg" data-testid="wallet-dropdown">
          <div className="mb-3">
            <p className="text-xs text-muted-foreground mb-1 font-medium">Connected via {methodLabel}</p>
            <p className="font-mono text-xs break-all" data-testid="text-wallet-address">{address}</p>
          </div>

          {chainName && (
            <div className="mb-3">
              <p className="text-xs text-muted-foreground mb-1 font-medium">Network</p>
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
