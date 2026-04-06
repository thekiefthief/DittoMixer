import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Layout } from "@/components/layout";
import {
  Shield, Activity, TrendingUp, Users, DollarSign,
  Plus, ToggleLeft, ToggleRight, RefreshCw, Loader2,
  ArrowUpDown, Wifi, Server, ExternalLink, Send,
} from "lucide-react";
import { CURRENCY_REGISTRY } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { findTokenByAddress } from "@shared/uniswap-tokens";

export default function AdminPage() {
  const [adminKey, setAdminKey] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [discountPercent, setDiscountPercent] = useState("10");
  const [statusUpdate, setStatusUpdate] = useState<{ code: string; status: string }>({ code: "", status: "mixing" });
  const { toast } = useToast();

  const stats = useQuery({
    queryKey: ["/api/admin/stats"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/stats`, {
        headers: { "x-admin-key": adminKey },
      });
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    },
    enabled: authenticated,
    refetchInterval: 15000,
  });

  const referrals = useQuery({
    queryKey: ["/api/admin/referrals"],
    queryFn: async () => {
      const res = await fetch(`/api/admin/referrals`, {
        headers: { "x-admin-key": adminKey },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: authenticated,
  });

  const createReferral = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/admin/referral", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
        body: JSON.stringify({ discountPercent: parseFloat(discountPercent) }),
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/referrals"] });
      toast({ title: "Referral code created" });
    },
    onError: () => {
      toast({ title: "Failed to create referral code", variant: "destructive" });
    },
  });

  const toggleReferral = useMutation({
    mutationFn: async (code: string) => {
      const res = await fetch(`/api/admin/referral/${code}/toggle`, {
        method: "PATCH",
        headers: { "x-admin-key": adminKey },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/referrals"] });
    },
    onError: () => {
      toast({ title: "Failed to toggle referral code", variant: "destructive" });
    },
  });

  const updateOrderStatus = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/admin/order/${statusUpdate.code}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-admin-key": adminKey },
        body: JSON.stringify({ status: statusUpdate.status }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Failed");
      }
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Order status updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleLogin = async () => {
    if (!adminKey.trim()) {
      toast({ title: "Please enter an admin key", variant: "destructive" });
      return;
    }
    try {
      const res = await fetch("/api/admin/stats", { headers: { "x-admin-key": adminKey } });
      if (res.ok) {
        setAuthenticated(true);
      } else {
        toast({ title: "Invalid admin key", variant: "destructive" });
      }
    } catch {
      toast({ title: "Connection error", variant: "destructive" });
    }
  };

  if (!authenticated) {
    return (
      <Layout>
        <main className="container max-w-md mx-auto px-4 py-20">
          <Card className="p-8">
            <div className="flex items-center gap-3 mb-6">
              <Shield className="w-8 h-8 pop-mint" />
              <h1 className="text-2xl font-bold">Admin Dashboard</h1>
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="admin-key">Admin Key</Label>
                <Input
                  id="admin-key"
                  type="password"
                  value={adminKey}
                  onChange={(e) => setAdminKey(e.target.value)}
                  placeholder="Enter admin key"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  data-testid="input-admin-key"
                />
              </div>
              <Button className="w-full" onClick={handleLogin} data-testid="button-admin-login">
                Access Dashboard
              </Button>
            </div>
          </Card>
        </main>
      </Layout>
    );
  }

  const overview = stats.data?.overview;

  return (
    <Layout>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="container max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <Shield className="w-8 h-8 pop-mint" />
            <h1 className="text-3xl font-bold">Admin Dashboard</h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => stats.refetch()} data-testid="button-refresh-stats">
            <RefreshCw className="w-4 h-4 mr-1" />
            Refresh
          </Button>
        </div>

        {stats.isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : stats.error ? (
          <Card className="p-6 text-center">
            <p className="text-destructive">Failed to load stats. Check your admin key.</p>
            <Button variant="outline" className="mt-4" onClick={() => setAuthenticated(false)}>Re-enter Key</Button>
          </Card>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              <Card className="p-4" data-testid="stat-total-orders">
                <Activity className="w-5 h-5 text-muted-foreground mb-2" />
                <p className="text-2xl font-bold font-mono">{overview?.totalOrders || 0}</p>
                <p className="text-xs text-muted-foreground">Total Orders</p>
              </Card>
              <Card className="p-4" data-testid="stat-active-orders">
                <ArrowUpDown className="w-5 h-5 pop-coral mb-2" />
                <p className="text-2xl font-bold font-mono">{overview?.activeOrders || 0}</p>
                <p className="text-xs text-muted-foreground">Active Orders</p>
              </Card>
              <Card className="p-4" data-testid="stat-active-stakes">
                <Users className="w-5 h-5 pop-mint mb-2" />
                <p className="text-2xl font-bold font-mono">{overview?.activeStakes || 0}</p>
                <p className="text-xs text-muted-foreground">Active Stakes</p>
              </Card>
              <Card className="p-4" data-testid="stat-total-volume">
                <TrendingUp className="w-5 h-5 text-primary mb-2" />
                <p className="text-2xl font-bold font-mono">{parseFloat(overview?.totalVolumeMixed || "0").toFixed(4)}</p>
                <p className="text-xs text-muted-foreground">Total Volume</p>
              </Card>
              <Card className="p-4" data-testid="stat-owner-fees">
                <DollarSign className="w-5 h-5 text-amber-500 mb-2" />
                <p className="text-2xl font-bold font-mono">{parseFloat(overview?.totalOwnerFees || "0").toFixed(6)}</p>
                <p className="text-xs text-muted-foreground">Owner Fees</p>
              </Card>
              <Card className="p-4" data-testid="stat-ws-connections">
                <Wifi className="w-5 h-5 text-green-500 mb-2" />
                <p className="text-2xl font-bold font-mono">{overview?.websocketConnections || 0}</p>
                <p className="text-xs text-muted-foreground">WS Connections</p>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card className="p-6">
                <h3 className="font-semibold mb-4">Pool Overview</h3>
                <div className="space-y-3">
                  {stats.data?.pools && Object.entries(stats.data.pools).map(([key, pool]: [string, any]) => (
                    <div key={key} className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <CurrencyIcon currency={key} className="w-5 h-5" />
                        <span className="font-medium">{CURRENCY_REGISTRY[key]?.symbol}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono">{parseFloat(pool.totalStaked).toFixed(4)}</span>
                        <span className="text-muted-foreground ml-2">({pool.providers} providers)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold mb-4">Volume by Currency</h3>
                <div className="space-y-3">
                  {stats.data?.currencyVolume?.map((cv: any) => (
                    <div key={cv.currency} className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex items-center gap-2">
                        <CurrencyIcon currency={cv.currency} className="w-5 h-5" />
                        <span className="font-medium">{CURRENCY_REGISTRY[cv.currency]?.symbol}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono">{parseFloat(cv.totalVolume).toFixed(4)}</span>
                        <span className="text-muted-foreground ml-2">({cv.orderCount} orders)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            {stats.data?.blockchainProviders && (
              <Card className="p-6 mb-8" data-testid="card-blockchain-health">
                <div className="flex items-center gap-2 mb-4">
                  <Server className="w-5 h-5 text-muted-foreground" />
                  <h3 className="font-semibold">Blockchain Provider Health</h3>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  {Object.entries(stats.data.blockchainProviders as Record<string, { provider: string; health: string; blockHeight: number | null; latencyMs: number | null }>).map(([currency, info]) => (
                    <div key={currency} className="flex flex-col items-center gap-1 p-3 rounded-lg border border-border" data-testid={`provider-health-${currency}`}>
                      <CurrencyIcon currency={currency} className="w-6 h-6" />
                      <span className="text-xs font-semibold uppercase">{currency}</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${
                        info.health === "connected" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                        info.health === "degraded" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400" :
                        "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${
                          info.health === "connected" ? "bg-green-500" :
                          info.health === "degraded" ? "bg-yellow-500" : "bg-red-500"
                        }`} />
                        {info.health}
                      </span>
                      <span className="text-[10px] text-muted-foreground">{info.provider}</span>
                      {info.latencyMs != null && (
                        <span className="text-[10px] text-muted-foreground font-mono">{info.latencyMs}ms</span>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              <Card className="p-6">
                <h3 className="font-semibold mb-4">Update Order Status</h3>
                <div className="space-y-3">
                  <div>
                    <Label>Session Code</Label>
                    <Input
                      value={statusUpdate.code}
                      onChange={(e) => setStatusUpdate(s => ({ ...s, code: e.target.value.toUpperCase() }))}
                      placeholder="e.g. A3F7B2C9D1E4"
                      data-testid="input-order-session-code"
                    />
                  </div>
                  <div>
                    <Label>New Status</Label>
                    <select
                      value={statusUpdate.status}
                      onChange={(e) => setStatusUpdate(s => ({ ...s, status: e.target.value }))}
                      className="w-full px-3 py-2 border border-border rounded-md bg-background text-sm"
                      data-testid="select-order-status"
                    >
                      <option value="pending">Pending</option>
                      <option value="received">Received</option>
                      <option value="mixing">Mixing</option>
                      <option value="sending">Sending</option>
                      <option value="completed">Completed</option>
                      <option value="failed">Failed</option>
                    </select>
                  </div>
                  <Button
                    className="w-full"
                    onClick={() => updateOrderStatus.mutate()}
                    disabled={!statusUpdate.code || updateOrderStatus.isPending}
                    data-testid="button-update-order-status"
                  >
                    {updateOrderStatus.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
                    Update Status
                  </Button>
                </div>
              </Card>

              <Card className="p-6">
                <h3 className="font-semibold mb-4">Referral Codes</h3>
                <div className="flex gap-2 mb-4">
                  <Input
                    type="number"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    placeholder="Discount %"
                    className="w-24"
                    data-testid="input-referral-discount"
                  />
                  <Button
                    onClick={() => createReferral.mutate()}
                    disabled={createReferral.isPending}
                    data-testid="button-create-referral"
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Create
                  </Button>
                </div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {referrals.data?.map((ref: any) => (
                    <div key={ref.id} className="flex items-center justify-between gap-2 text-sm p-2 rounded border border-border">
                      <div>
                        <span className="font-mono font-semibold">{ref.code}</span>
                        <span className="text-muted-foreground ml-2">{ref.discountPercent}% off</span>
                        <span className="text-muted-foreground ml-2">({ref.usageCount} uses)</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleReferral.mutate(ref.code)}
                        data-testid={`button-toggle-referral-${ref.code}`}
                      >
                        {ref.isActive === "true" ? (
                          <ToggleRight className="w-5 h-5 text-green-500" />
                        ) : (
                          <ToggleLeft className="w-5 h-5 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  ))}
                  {referrals.data?.length === 0 && (
                    <p className="text-sm text-muted-foreground">No referral codes yet.</p>
                  )}
                </div>
              </Card>
            </div>

            <Card className="p-6">
              <h3 className="font-semibold mb-4">Recent Orders</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2">Session</th>
                      <th className="text-left py-2 px-2">Currency</th>
                      <th className="text-left py-2 px-2">Amount</th>
                      <th className="text-left py-2 px-2">Deposit</th>
                      <th className="text-left py-2 px-2">Swap</th>
                      <th className="text-left py-2 px-2">Payout</th>
                      <th className="text-left py-2 px-2">Status</th>
                      <th className="text-left py-2 px-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.data?.recentOrders?.map((order: any) => {
                      const swapToken = order.swapOutputToken ? findTokenByAddress(order.swapOutputToken) : null;
                      return (
                        <tr key={order.sessionCode} className="border-b border-border/50">
                          <td className="py-2 px-2 font-mono text-xs">{order.sessionCode}</td>
                          <td className="py-2 px-2">
                            <div className="flex items-center gap-1">
                              <CurrencyIcon currency={order.currency} className="w-4 h-4" />
                              {order.currency.toUpperCase()}
                              {swapToken ? (
                                <span className="text-primary">→ {swapToken.symbol}</span>
                              ) : order.outputCurrency !== order.currency ? (
                                <span className="text-muted-foreground">→ {order.outputCurrency?.toUpperCase()}</span>
                              ) : null}
                            </div>
                          </td>
                          <td className="py-2 px-2 font-mono">{parseFloat(order.amount).toFixed(6)}</td>
                          <td className="py-2 px-2 text-xs" data-testid={`deposit-progress-${order.sessionCode}`}>
                            {order.depositProgress ? (
                              <div className="space-y-0.5">
                                <div className="font-mono">
                                  {parseFloat(order.depositProgress.amountDetected).toFixed(6)}/{parseFloat(order.depositProgress.expectedAmount).toFixed(6)}
                                </div>
                                <div className={order.depositProgress.confirmed ? "text-green-600 dark:text-green-400" : "text-amber-600 dark:text-amber-400"}>
                                  {order.depositProgress.confirmed ? "Confirmed" : `${order.depositProgress.confirmations}/${order.depositProgress.requiredConfirmations} confs`}
                                </div>
                              </div>
                            ) : order.totalReceived && parseFloat(order.totalReceived) > 0 ? (
                              <span className="text-green-600 dark:text-green-400 font-mono">{parseFloat(order.totalReceived).toFixed(6)}</span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-xs">
                            {swapToken ? (
                              <div className="space-y-0.5">
                                <span className="text-primary font-medium">DEX</span>
                                {order.swapRate && (
                                  <div className="text-muted-foreground font-mono">
                                    Rate: {parseFloat(order.swapRate).toFixed(4)}
                                  </div>
                                )}
                                {order.swapFee && (
                                  <div className="text-muted-foreground font-mono">
                                    Fee: {parseFloat(order.swapFee).toFixed(6)}
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2 text-xs" data-testid={`payout-info-${order.sessionCode}`}>
                            {order.payoutTxHashes && order.payoutTxHashes.length > 0 ? (
                              <div className="space-y-0.5">
                                {order.payoutTxHashes.map((tx: { destination: string; txHash: string; amount: string }, i: number) => {
                                  const payoutCurr = (order.outputCurrency && order.outputCurrency !== order.currency) ? order.outputCurrency : order.currency;
                                  const cc = CURRENCY_REGISTRY[payoutCurr];
                                  const url = cc?.explorerTxUrl ? `${cc.explorerTxUrl}${tx.txHash}` : null;
                                  return (
                                    <div key={i}>
                                      {url ? (
                                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-0.5" data-testid={`link-admin-tx-${order.sessionCode}-${i}`}>
                                          {tx.txHash.slice(0, 8)}...
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      ) : (
                                        <span className="font-mono">{tx.txHash.slice(0, 8)}...</span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : order.payoutError ? (
                              <div className="space-y-0.5">
                                <span className="text-red-500 dark:text-red-400">{order.payoutAttempts}/{3} attempts</span>
                                <div className="text-muted-foreground truncate max-w-[120px]" title={order.payoutError}>{order.payoutError}</div>
                              </div>
                            ) : order.status === "sending" || order.status === "mixing" ? (
                              <span className="text-amber-600 dark:text-amber-400 inline-flex items-center gap-1">
                                <Send className="w-3 h-3" />
                                In progress
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="py-2 px-2">
                            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                              order.status === "completed" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                              order.status === "failed" ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" :
                              "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                            }`}>
                              {order.status}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-muted-foreground text-xs">{new Date(order.createdAt).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </main>
    </Layout>
  );
}
