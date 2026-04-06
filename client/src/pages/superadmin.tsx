import { useState } from "react";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import {
  ShieldAlert, Loader2, RefreshCw, Eye, Lock, Database,
} from "lucide-react";
import { CurrencyIcon } from "@/components/currency-icon";

export default function SuperAdminPage() {
  const [superadminKey, setSuperadminKey] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<"orders" | "stakes" | "fees">("orders");
  const { toast } = useToast();

  const stats = useQuery({
    queryKey: ["/api/superadmin/stats"],
    queryFn: async () => {
      const res = await fetch("/api/superadmin/stats", {
        headers: { "x-superadmin-key": superadminKey },
      });
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    },
    enabled: authenticated,
  });

  const orders = useQuery({
    queryKey: ["/api/superadmin/orders"],
    queryFn: async () => {
      const res = await fetch("/api/superadmin/orders", {
        headers: { "x-superadmin-key": superadminKey },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: authenticated && activeTab === "orders",
  });

  const stakesQuery = useQuery({
    queryKey: ["/api/superadmin/stakes"],
    queryFn: async () => {
      const res = await fetch("/api/superadmin/stakes", {
        headers: { "x-superadmin-key": superadminKey },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: authenticated && activeTab === "stakes",
  });

  const fees = useQuery({
    queryKey: ["/api/superadmin/fees"],
    queryFn: async () => {
      const res = await fetch("/api/superadmin/fees", {
        headers: { "x-superadmin-key": superadminKey },
      });
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: authenticated && activeTab === "fees",
  });

  const handleLogin = async () => {
    if (!superadminKey.trim()) {
      toast({ title: "Please enter a superadmin key", variant: "destructive" });
      return;
    }
    try {
      const res = await fetch("/api/superadmin/stats", { headers: { "x-superadmin-key": superadminKey } });
      if (res.ok) {
        setAuthenticated(true);
      } else {
        toast({ title: "Invalid superadmin key", variant: "destructive" });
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
              <ShieldAlert className="w-8 h-8 text-destructive" />
              <h1 className="text-2xl font-bold">Superadmin Access</h1>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              This panel provides full decrypted access to all sensitive data. Authorized personnel only.
            </p>
            <div className="space-y-4">
              <div>
                <Label htmlFor="superadmin-key">Superadmin Key</Label>
                <Input
                  id="superadmin-key"
                  type="password"
                  value={superadminKey}
                  onChange={(e) => setSuperadminKey(e.target.value)}
                  placeholder="Enter superadmin key"
                  onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                  data-testid="input-superadmin-key"
                />
              </div>
              <Button className="w-full" onClick={handleLogin} data-testid="button-superadmin-login">
                <Eye className="w-4 h-4 mr-2" />
                Access Decrypted Data
              </Button>
            </div>
          </Card>
        </main>
      </Layout>
    );
  }

  const refetchAll = () => {
    stats.refetch();
    if (activeTab === "orders") orders.refetch();
    if (activeTab === "stakes") stakesQuery.refetch();
    if (activeTab === "fees") fees.refetch();
  };

  return (
    <Layout>
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <main className="container max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-8 h-8 text-destructive" />
            <div>
              <h1 className="text-3xl font-bold">Superadmin Panel</h1>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Eye className="w-3 h-3" />
                Full decrypted data access
              </p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={refetchAll} data-testid="button-superadmin-refresh">
            <RefreshCw className="w-4 h-4 mr-1" />
            Refresh
          </Button>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-8">
          <Card className="p-4" data-testid="stat-superadmin-orders">
            <Database className="w-5 h-5 text-muted-foreground mb-2" />
            <p className="text-2xl font-bold font-mono">{stats.data?.totalOrders || 0}</p>
            <p className="text-xs text-muted-foreground">Total Orders</p>
          </Card>
          <Card className="p-4" data-testid="stat-superadmin-stakes">
            <Database className="w-5 h-5 text-muted-foreground mb-2" />
            <p className="text-2xl font-bold font-mono">{stats.data?.totalStakes || 0}</p>
            <p className="text-xs text-muted-foreground">Total Stakes</p>
          </Card>
          <Card className="p-4" data-testid="stat-superadmin-fees">
            <Database className="w-5 h-5 text-muted-foreground mb-2" />
            <p className="text-2xl font-bold font-mono">{stats.data?.totalFees || 0}</p>
            <p className="text-xs text-muted-foreground">Total Fees</p>
          </Card>
        </div>

        <div className="flex gap-2 mb-6">
          {(["orders", "stakes", "fees"] as const).map(tab => (
            <Button
              key={tab}
              variant={activeTab === tab ? "default" : "outline"}
              size="sm"
              onClick={() => setActiveTab(tab)}
              data-testid={`button-tab-${tab}`}
            >
              {tab === "orders" && <Lock className="w-3 h-3 mr-1" />}
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Button>
          ))}
        </div>

        {activeTab === "orders" && (
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-4 h-4 text-destructive" />
              <h3 className="font-semibold">Decrypted Orders (Recent 50)</h3>
            </div>
            {orders.isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2">Session</th>
                      <th className="text-left py-2 px-2">Currency</th>
                      <th className="text-left py-2 px-2">Amount</th>
                      <th className="text-left py-2 px-2">Status</th>
                      <th className="text-left py-2 px-2">Deposit Address</th>
                      <th className="text-left py-2 px-2">Destinations</th>
                      <th className="text-left py-2 px-2">Webhook</th>
                      <th className="text-left py-2 px-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.data?.map((order: any) => (
                      <tr key={order.id} className="border-b border-border/50">
                        <td className="py-2 px-2 font-mono text-xs">{order.sessionCode}</td>
                        <td className="py-2 px-2">
                          <div className="flex items-center gap-1">
                            <CurrencyIcon currency={order.currency} className="w-4 h-4" />
                            {order.currency.toUpperCase()}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono">{parseFloat(order.amount).toFixed(6)}</td>
                        <td className="py-2 px-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            order.status === "completed" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                            order.status === "failed" ? "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200" :
                            "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200"
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="py-2 px-2 font-mono text-xs break-all max-w-[200px]" data-testid={`text-decrypted-deposit-${order.sessionCode}`}>
                          {order.depositAddress}
                        </td>
                        <td className="py-2 px-2">
                          <div className="space-y-0.5">
                            {(order.destinationAddresses as string[]).map((addr: string, i: number) => (
                              <div key={i} className="font-mono text-xs break-all max-w-[200px]" data-testid={`text-decrypted-dest-${order.sessionCode}-${i}`}>
                                {addr}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono text-xs break-all max-w-[150px]">
                          {order.webhookUrl || "—"}
                        </td>
                        <td className="py-2 px-2 text-muted-foreground text-xs">{new Date(order.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {orders.data?.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">No orders found.</p>
                )}
              </div>
            )}
          </Card>
        )}

        {activeTab === "stakes" && (
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-4 h-4 text-destructive" />
              <h3 className="font-semibold">Decrypted Stakes (Recent 50)</h3>
            </div>
            {stakesQuery.isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2">Session</th>
                      <th className="text-left py-2 px-2">Currency</th>
                      <th className="text-left py-2 px-2">Amount</th>
                      <th className="text-left py-2 px-2">Status</th>
                      <th className="text-left py-2 px-2">Deposit Address</th>
                      <th className="text-left py-2 px-2">Staker Address</th>
                      <th className="text-left py-2 px-2">Rewards</th>
                      <th className="text-left py-2 px-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stakesQuery.data?.map((stake: any) => (
                      <tr key={stake.id} className="border-b border-border/50">
                        <td className="py-2 px-2 font-mono text-xs">{stake.sessionCode}</td>
                        <td className="py-2 px-2">
                          <div className="flex items-center gap-1">
                            <CurrencyIcon currency={stake.currency} className="w-4 h-4" />
                            {stake.currency.toUpperCase()}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono">{parseFloat(stake.amount).toFixed(6)}</td>
                        <td className="py-2 px-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                            stake.status === "active" ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200" :
                            "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200"
                          }`}>
                            {stake.status}
                          </span>
                        </td>
                        <td className="py-2 px-2 font-mono text-xs break-all max-w-[200px]" data-testid={`text-decrypted-stake-deposit-${stake.sessionCode}`}>
                          {stake.depositAddress}
                        </td>
                        <td className="py-2 px-2 font-mono text-xs break-all max-w-[200px]" data-testid={`text-decrypted-staker-${stake.sessionCode}`}>
                          {stake.stakerAddress || "—"}
                        </td>
                        <td className="py-2 px-2 font-mono text-primary">{parseFloat(stake.rewardBalance).toFixed(8)}</td>
                        <td className="py-2 px-2 text-muted-foreground text-xs">{new Date(stake.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {stakesQuery.data?.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">No stakes found.</p>
                )}
              </div>
            )}
          </Card>
        )}

        {activeTab === "fees" && (
          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Eye className="w-4 h-4 text-destructive" />
              <h3 className="font-semibold">Decrypted Owner Fees (Recent 50)</h3>
            </div>
            {fees.isLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left py-2 px-2">Order ID</th>
                      <th className="text-left py-2 px-2">Currency</th>
                      <th className="text-left py-2 px-2">Amount</th>
                      <th className="text-left py-2 px-2">Owner Wallet</th>
                      <th className="text-left py-2 px-2">Created</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fees.data?.map((fee: any) => (
                      <tr key={fee.id} className="border-b border-border/50">
                        <td className="py-2 px-2 font-mono text-xs">{fee.mixOrderId.slice(0, 8)}...</td>
                        <td className="py-2 px-2">
                          <div className="flex items-center gap-1">
                            <CurrencyIcon currency={fee.currency} className="w-4 h-4" />
                            {fee.currency.toUpperCase()}
                          </div>
                        </td>
                        <td className="py-2 px-2 font-mono">{parseFloat(fee.amount).toFixed(8)}</td>
                        <td className="py-2 px-2 font-mono text-xs break-all max-w-[250px]" data-testid={`text-decrypted-owner-wallet-${fee.id}`}>
                          {fee.ownerWallet}
                        </td>
                        <td className="py-2 px-2 text-muted-foreground text-xs">{new Date(fee.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {fees.data?.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-6">No fees found.</p>
                )}
              </div>
            )}
          </Card>
        )}
      </main>
    </Layout>
  );
}
