import { useState, useEffect } from "react";
import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { Shuffle, ArrowLeft, Search, Copy, Check, Clock, Shield, AlertCircle, Loader2 } from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { ThemeToggle } from "@/components/theme-toggle";
import { motion } from "framer-motion";
import type { MixOrder } from "@shared/schema";

const STATUS_CONFIG: Record<string, { label: string; color: string; progress: number }> = {
  pending: { label: "Awaiting Deposit", color: "text-amber-500", progress: 10 },
  received: { label: "Deposit Received", color: "text-blue-400", progress: 30 },
  mixing: { label: "Mixing in Progress", color: "text-primary", progress: 60 },
  sending: { label: "Sending to Destinations", color: "text-primary", progress: 85 },
  completed: { label: "Completed", color: "text-primary", progress: 100 },
  failed: { label: "Failed", color: "text-destructive", progress: 0 },
};

export default function StatusPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const codeFromUrl = params.get("code") || "";
  const [code, setCode] = useState(codeFromUrl);
  const [searchCode, setSearchCode] = useState(codeFromUrl);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (codeFromUrl) {
      setCode(codeFromUrl);
      setSearchCode(codeFromUrl);
    }
  }, [codeFromUrl]);

  const { data: order, isLoading, error, refetch } = useQuery<MixOrder>({
    queryKey: ["/api/mix", searchCode],
    enabled: searchCode.length > 0,
    refetchInterval: searchCode ? 10000 : false,
  });

  const handleSearch = () => {
    if (code.trim()) {
      setSearchCode(code.trim());
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusInfo = order ? STATUS_CONFIG[order.status] || STATUS_CONFIG.pending : null;

  const formatDelay = (minutes: number) => {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  };

  return (
    <div className="min-h-screen bg-background grid-bg">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer" data-testid="link-status-logo">
              <Shuffle className="w-5 h-5 text-primary" />
              <span className="font-bold text-lg tracking-tight">MixVault</span>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-status-back-home">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Home
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-14 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <h2 className="text-2xl font-bold mb-2">Track your order</h2>
          <p className="text-muted-foreground mb-6">Enter your session code to check the status of your mix</p>

          <div className="flex gap-2 mb-8">
            <Input
              placeholder="Enter session code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="font-mono"
              data-testid="input-session-code"
            />
            <Button onClick={handleSearch} disabled={!code.trim()} data-testid="button-search-order">
              <Search className="w-4 h-4 mr-1" />
              Search
            </Button>
          </div>

          {isLoading && searchCode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-16 text-muted-foreground"
            >
              <Loader2 className="w-8 h-8 animate-spin mb-3" />
              <p className="text-sm">Looking up order...</p>
            </motion.div>
          )}

          {error && searchCode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="p-6 border-border/50 bg-card/50 text-center">
                <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                {(error as Error).message?.includes("404") ? (
                  <>
                    <h3 className="font-semibold mb-1">Order not found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      No mix order matches that session code. Please check the code and try again.
                    </p>
                    <Link href="/mix">
                      <Button size="sm" data-testid="button-create-new">
                        Create a new mix
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <h3 className="font-semibold mb-1">Connection error</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Unable to reach the server. Please check your connection and try again.
                    </p>
                    <Button size="sm" onClick={() => refetch()} data-testid="button-retry">
                      Retry
                    </Button>
                  </>
                )}
              </Card>
            </motion.div>
          )}

          {order && statusInfo && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-4"
            >
              <Card className="p-5 border-border/50 bg-card/50">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    {order.currency === "btc" ? (
                      <SiBitcoin className="w-6 h-6 text-amber-500" />
                    ) : (
                      <SiEthereum className="w-6 h-6 text-blue-400" />
                    )}
                    <span className="font-bold text-lg">{order.currency.toUpperCase()} Mix</span>
                  </div>
                  <span className={`text-sm font-medium ${statusInfo.color}`} data-testid="text-order-status">
                    {statusInfo.label}
                  </span>
                </div>

                <Progress value={statusInfo.progress} className="h-2 mb-2" />
                <p className="text-xs text-muted-foreground text-right">{statusInfo.progress}%</p>
              </Card>

              <Card className="p-5 border-border/50 bg-card/50 space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">Session Code</span>
                  <div className="flex items-center gap-1.5">
                    <code className="font-mono text-primary" data-testid="text-status-session-code">{order.sessionCode}</code>
                    <button
                      onClick={() => copyToClipboard(order.sessionCode)}
                      className="text-muted-foreground"
                      data-testid="button-copy-status-session"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-primary" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-mono">{order.amount} {order.currency.toUpperCase()}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">Service Fee</span>
                  <span className="font-mono text-muted-foreground">-{order.serviceFee}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground">Network Fee</span>
                  <span className="font-mono text-muted-foreground">-{order.networkFee}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    Delay
                  </span>
                  <span className="font-mono">{formatDelay(order.delayMinutes)}</span>
                </div>

                <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
                  <span className="font-medium text-sm">You receive</span>
                  <span className="font-mono font-bold text-primary">
                    {(parseFloat(order.amount) - parseFloat(order.serviceFee) - parseFloat(order.networkFee)).toFixed(8)} {order.currency.toUpperCase()}
                  </span>
                </div>
              </Card>

              <Card className="p-5 border-border/50 bg-card/50">
                <Label className="text-xs text-muted-foreground mb-2 block">Deposit Address</Label>
                <code className="font-mono text-sm break-all block" data-testid="text-status-deposit-address">
                  {order.depositAddress}
                </code>
              </Card>

              <Card className="p-5 border-border/50 bg-card/50">
                <Label className="text-xs text-muted-foreground mb-2 block">
                  Destination Addresses ({(order.destinationAddresses as string[]).length})
                </Label>
                <div className="space-y-2">
                  {(order.destinationAddresses as string[]).map((addr: string, i: number) => (
                    <code key={i} className="font-mono text-sm break-all block text-muted-foreground" data-testid={`text-dest-address-${i}`}>
                      {addr}
                    </code>
                  ))}
                </div>
              </Card>

              <div className="flex items-start gap-2 p-3 rounded-md bg-primary/5 border border-primary/10 text-sm">
                <Shield className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <p className="text-muted-foreground">
                  This page auto-refreshes every 10 seconds. All order data is automatically purged 72 hours after completion.
                </p>
              </div>

              <div className="pt-2">
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => refetch()}
                  data-testid="button-refresh-status"
                >
                  Refresh Status
                </Button>
              </div>
            </motion.div>
          )}

          {!searchCode && !isLoading && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16"
            >
              <Search className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">
                Enter your session code above to track your mix order
              </p>
            </motion.div>
          )}
        </div>
      </main>
    </div>
  );
}
