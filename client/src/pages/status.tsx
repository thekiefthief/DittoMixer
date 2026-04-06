import { useState, useEffect, useCallback } from "react";
import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { ArrowLeft, Search, Copy, Check, Clock, Shield, AlertCircle, Loader2, Download, Wifi, WifiOff, ExternalLink, Lock } from "lucide-react";
import { CurrencyIcon } from "@/components/currency-icon";
import { Layout } from "@/components/layout";
import { formatDelay, copyToClipboard } from "@/lib/utils";
import { motion } from "framer-motion";
import type { MixOrder } from "@shared/schema";
import { useOrderWebSocket } from "@/hooks/use-websocket";
import { SEO } from "@/components/seo";
import { findTokenByAddress } from "@shared/uniswap-tokens";
import { EncryptionBadge, EncryptionIndicator } from "@/components/encryption-badge";
import { CURRENCY_REGISTRY } from "@shared/currencies";

const STATUS_CONFIG: Record<string, { label: string; color: string; progress: number }> = {
  pending: { label: "Awaiting Deposit", color: "pop-coral", progress: 10 },
  received: { label: "Deposit Received", color: "text-[var(--memphis-purple)]", progress: 30 },
  mixing: { label: "Mixing in Progress", color: "text-[var(--memphis-purple)]", progress: 60 },
  sending: { label: "Sending to Destinations", color: "text-[var(--memphis-mint)]", progress: 85 },
  completed: { label: "Completed", color: "text-[var(--memphis-mint)]", progress: 100 },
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

  const { data: order, isLoading, error, refetch } = useQuery<MixOrder & {
    depositProgress?: { amountDetected: string; expectedAmount: string; confirmations: number; requiredConfirmations: number; confirmed: boolean } | null;
    payoutTxHashes?: Array<{ destination: string; txHash: string; amount: string }> | null;
  }>({
    queryKey: ["/api/mix", searchCode],
    enabled: searchCode.length > 0,
    refetchInterval: searchCode ? 10000 : false,
  });

  const handleWsUpdate = useCallback((updatedOrder: unknown) => {
    queryClient.setQueryData(["/api/mix", searchCode], updatedOrder);
  }, [searchCode]);

  const { connected: wsConnected } = useOrderWebSocket({
    sessionCode: searchCode,
    enabled: searchCode.length > 0,
    onOrderUpdate: handleWsUpdate,
  });

  const handleSearch = () => {
    if (code.trim()) {
      setSearchCode(code.trim());
    }
  };

  const handleCopy = (text: string) => {
    copyToClipboard(text, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const downloadReceipt = () => {
    if (!searchCode) return;
    window.open(`/api/mix/${searchCode}/receipt`, "_blank");
  };

  const statusInfo = order ? STATUS_CONFIG[order.status] || STATUS_CONFIG.pending : null;

  return (
    <Layout
      logoTestId="link-status-logo"
      actions={
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-status-back-home">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Home
          </Button>
        </Link>
      }
    >
      <SEO
        title="Track Order - Real-Time Tumbler Status"
        description="Track your DittoTumbler tumbler order in real-time. Enter your session code to see the current status, progress, and details of your crypto mixing transaction."
        canonical="/status"
        keywords="crypto tumbler status, Bitcoin mixer tracking, mix order status, tumbler transaction tracker"
      />
      <main className="pt-16 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-xl bg-[var(--memphis-yellow)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4">
              <Search className="w-7 h-7 text-black" />
            </div>
            <h2 className="text-2xl font-bold mb-2">Track your order</h2>
            <p className="text-muted-foreground">Enter your session code to check the status of your order</p>
          </div>

          <div className="flex gap-2 mb-8">
            <Input
              placeholder="Enter session code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="font-mono border-[3px] border-black/20 dark:border-white/20 rounded-xl"
              data-testid="input-session-code"
            />
            <button
              onClick={handleSearch}
              disabled={!code.trim()}
              className="memphis-btn rounded-xl px-5 py-2 text-sm disabled:opacity-50"
              data-testid="button-search-order"
            >
              <Search className="w-4 h-4 mr-1 inline" />
              Search
            </button>
          </div>

          {isLoading && searchCode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center py-16 text-muted-foreground"
            >
              <Loader2 className="w-8 h-8 animate-spin mb-3" />
              <p className="text-sm font-bold uppercase tracking-wider">Looking up order...</p>
            </motion.div>
          )}

          {error && searchCode && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="p-6 text-center memphis-card">
                <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                {(error as Error).message?.includes("404") ? (
                  <>
                    <h3 className="font-bold mb-1">Order not found</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      No order matches that session code. Please check the code and try again.
                    </p>
                    <Link href="/mix">
                      <button className="memphis-btn-mint rounded-xl px-6 py-2 text-sm" data-testid="button-create-new">
                        Create a new order
                      </button>
                    </Link>
                  </>
                ) : (
                  <>
                    <h3 className="font-bold mb-1">Connection error</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Unable to reach the server. Please check your connection and try again.
                    </p>
                    <button className="memphis-btn rounded-xl px-6 py-2 text-sm" onClick={() => refetch()} data-testid="button-retry">
                      Retry
                    </button>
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
              <Card className="p-5 memphis-card">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <CurrencyIcon currency={order.currency} className="w-6 h-6" />
                    <span className="font-bold text-lg uppercase">{order.currency} Mix</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {wsConnected ? (
                      <Wifi className="w-3.5 h-3.5 text-green-500" aria-label="Live updates active" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5 text-muted-foreground" aria-label="Polling for updates" />
                    )}
                    <span className={`text-sm font-bold uppercase tracking-wider ${statusInfo.color}`} data-testid="text-order-status">
                      {statusInfo.label}
                    </span>
                  </div>
                </div>

                <Progress value={statusInfo.progress} className="h-2.5 mb-2" />
                <p className="text-xs text-muted-foreground text-right font-mono">{statusInfo.progress}%</p>
              </Card>

              {order.status === "pending" && order.depositProgress && (
                <Card className="p-5 memphis-card border-l-4 border-l-amber-400" data-testid="deposit-progress-card">
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="w-4 h-4 text-amber-500" />
                    <span className="font-bold text-sm uppercase tracking-wider">Deposit Progress</span>
                  </div>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Detected</span>
                      <span className="font-mono" data-testid="text-amount-detected">
                        {parseFloat(order.depositProgress.amountDetected).toFixed(8)} {order.currency.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Expected</span>
                      <span className="font-mono" data-testid="text-amount-expected">
                        {parseFloat(order.depositProgress.expectedAmount).toFixed(8)} {order.currency.toUpperCase()}
                      </span>
                    </div>
                    {parseFloat(order.depositProgress.amountDetected) < parseFloat(order.depositProgress.expectedAmount) && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-amber-600 dark:text-amber-400 font-medium">Remaining</span>
                        <span className="font-mono text-amber-600 dark:text-amber-400" data-testid="text-amount-remaining">
                          {(parseFloat(order.depositProgress.expectedAmount) - parseFloat(order.depositProgress.amountDetected)).toFixed(8)} {order.currency.toUpperCase()}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Confirmations</span>
                      <span className={`font-mono ${order.depositProgress.confirmed ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}`} data-testid="text-confirmations">
                        {order.depositProgress.confirmations}/{order.depositProgress.requiredConfirmations}
                        {order.depositProgress.confirmed && " ✓"}
                      </span>
                    </div>
                    <Progress
                      value={Math.min(100, (order.depositProgress.confirmations / order.depositProgress.requiredConfirmations) * 100)}
                      className="h-1.5 mt-1"
                    />
                  </div>
                </Card>
              )}

              <Card className="p-5 space-y-3 memphis-card">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-muted-foreground font-bold uppercase text-xs tracking-wider">Session Code</span>
                  <div className="flex items-center gap-1.5">
                    <code className="font-mono text-[var(--memphis-purple)]" data-testid="text-status-session-code">{order.sessionCode}</code>
                    <button
                      onClick={() => handleCopy(order.sessionCode)}
                      className="text-muted-foreground"
                      data-testid="button-copy-status-session"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[var(--memphis-mint)]" /> : <Copy className="w-3.5 h-3.5" />}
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

                {order.outputCurrency && order.outputCurrency !== order.currency && !order.swapOutputToken && (
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="text-muted-foreground">Output Currency</span>
                    <span className="font-mono text-[var(--memphis-purple)]">{order.outputCurrency.toUpperCase()}</span>
                  </div>
                )}

                {order.swapOutputToken && (() => {
                  const swapToken = findTokenByAddress(order.swapOutputToken);
                  const tokenSymbol = swapToken?.symbol || "ERC-20";
                  return (
                    <>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                          <ExternalLink className="w-3 h-3" />
                          DEX Swap Output
                        </span>
                        <span className="font-mono text-[var(--memphis-purple)]">{tokenSymbol}</span>
                      </div>
                      {order.swapRate && (
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-muted-foreground">Swap Rate</span>
                          <span className="font-mono text-muted-foreground">
                            1 {order.currency.toUpperCase()} ≈ {parseFloat(order.swapRate).toFixed(6)} {tokenSymbol}
                          </span>
                        </div>
                      )}
                      {order.swapFee && (
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-muted-foreground">Swap Fee</span>
                          <span className="font-mono text-muted-foreground">
                            {parseFloat(order.swapFee).toFixed(6)} {tokenSymbol}
                          </span>
                        </div>
                      )}
                      {order.swapEstimatedOutput && (
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-muted-foreground">Estimated Output</span>
                          <span className="font-mono text-primary font-semibold">
                            {parseFloat(order.swapEstimatedOutput).toFixed(6)} {tokenSymbol}
                          </span>
                        </div>
                      )}
                      {order.swapRoute && (
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <span className="text-muted-foreground">Route</span>
                          <span className="font-mono text-xs text-muted-foreground">{order.swapRoute}</span>
                        </div>
                      )}
                    </>
                  );
                })()}

                <div className="border-t-[3px] border-black/10 dark:border-white/10 pt-3 flex items-center justify-between gap-2">
                  <span className="font-bold text-sm uppercase tracking-wider">You receive</span>
                  <span className="font-mono font-bold gradient-text text-lg">
                    {order.swapEstimatedOutput
                      ? `${parseFloat(order.swapEstimatedOutput).toFixed(6)} ${findTokenByAddress(order.swapOutputToken || "")?.symbol || "ERC-20"}`
                      : `${(parseFloat(order.amount) - parseFloat(order.serviceFee) - parseFloat(order.networkFee)).toFixed(8)} ${(order.outputCurrency || order.currency).toUpperCase()}`
                    }
                  </span>
                </div>
              </Card>

              <Card className="p-5 memphis-card">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">Deposit Address</Label>
                  <EncryptionIndicator />
                </div>
                <code className="font-mono text-sm break-all block" data-testid="text-status-deposit-address">
                  {order.depositAddress}
                </code>
              </Card>

              <Card className="p-5 memphis-card">
                <div className="flex items-center justify-between mb-2">
                  <Label className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">
                    Destination Addresses ({(order.destinationAddresses as string[]).length})
                  </Label>
                  <EncryptionIndicator />
                </div>
                <div className="space-y-2">
                  {(order.destinationAddresses as string[]).map((addr: string, i: number) => (
                    <code key={i} className="font-mono text-sm break-all block text-muted-foreground" data-testid={`text-dest-address-${i}`}>
                      {addr}
                    </code>
                  ))}
                </div>
              </Card>

              {order.payoutTxHashes && order.payoutTxHashes.length > 0 && (
                <Card className="p-5 memphis-card border-l-4 border-l-green-400" data-testid="payout-tx-card">
                  <div className="flex items-center gap-2 mb-3">
                    <ExternalLink className="w-4 h-4 text-green-500" />
                    <span className="font-bold text-sm uppercase tracking-wider">Payout Transactions</span>
                  </div>
                  <div className="space-y-3">
                    {order.payoutTxHashes.map((tx: { destination: string; txHash: string; amount: string }, i: number) => {
                      const payoutCurrency = (order.outputCurrency && order.outputCurrency !== order.currency) ? order.outputCurrency : order.currency;
                      const currencyConfig = CURRENCY_REGISTRY[payoutCurrency];
                      const explorerUrl = currencyConfig?.explorerTxUrl ? `${currencyConfig.explorerTxUrl}${tx.txHash}` : null;
                      return (
                        <div key={i} className="space-y-1" data-testid={`payout-tx-${i}`}>
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Amount</span>
                            <span className="font-mono">{tx.amount} {payoutCurrency.toUpperCase()}</span>
                          </div>
                          <div className="text-xs">
                            <span className="text-muted-foreground">TX: </span>
                            {explorerUrl ? (
                              <a
                                href={explorerUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-mono text-[var(--memphis-purple)] hover:underline inline-flex items-center gap-1"
                                data-testid={`link-explorer-tx-${i}`}
                              >
                                {tx.txHash.slice(0, 16)}...{tx.txHash.slice(-8)}
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <code className="font-mono text-xs break-all">{tx.txHash}</code>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              <div className="flex items-center justify-center mb-2">
                <EncryptionBadge />
              </div>

              <div className="flex items-start gap-2 p-3 rounded-xl bg-[var(--memphis-mint)]/10 border-[3px] border-black/10 dark:border-white/10 text-sm">
                <Shield className="w-4 h-4 pop-mint mt-0.5 shrink-0" />
                <p className="text-muted-foreground">
                  {wsConnected
                    ? "Live updates active via WebSocket. All data is encrypted at rest and automatically purged 72 hours after creation."
                    : "This page auto-refreshes every 10 seconds. All data is encrypted at rest and automatically purged 72 hours after creation."
                  }
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  className="memphis-btn-yellow rounded-xl flex-1 py-3 text-sm"
                  onClick={() => refetch()}
                  data-testid="button-refresh-status"
                >
                  Refresh Status
                </button>
                <Button
                  variant="outline"
                  className="flex items-center gap-1.5 py-3 px-4"
                  onClick={downloadReceipt}
                  data-testid="button-download-receipt"
                >
                  <Download className="w-4 h-4" />
                  Receipt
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
              <div className="w-16 h-16 rounded-xl bg-muted border-[3px] border-black/10 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-muted-foreground/40" />
              </div>
              <p className="text-muted-foreground text-sm">
                Enter your session code above to track your order
              </p>
            </motion.div>
          )}
        </div>
      </main>
    </Layout>
  );
}
