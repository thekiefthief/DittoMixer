import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import {
  ArrowLeft, ArrowRight, Copy, Check, Search, Wallet,
  TrendingUp, AlertCircle, Loader2, LogOut, Brain, Sparkles,
} from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { Layout } from "@/components/layout";
import { copyToClipboard } from "@/lib/utils";
import { motion } from "framer-motion";
import type { Stake } from "@shared/schema";
import { MIN_STAKE_AMOUNTS, FEE_RATE, FEE_SPLIT } from "@shared/constants";
import { useWallet } from "@/hooks/use-wallet";

type Currency = "btc" | "eth";
type PoolStats = {
  btc: { totalStaked: string; totalRewards: string; providers: number };
  eth: { totalStaked: string; totalRewards: string; providers: number };
};

function PoolStatsSection({ pool }: { pool: PoolStats | undefined }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
      <Card className="p-5 border-border/50 bg-card/50" data-testid="card-pool-btc">
        <div className="flex items-center gap-2 mb-3">
          <SiBitcoin className="w-6 h-6 text-amber-500" />
          <span className="font-semibold">Bitcoin Pool</span>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total Staked</span>
            <span className="font-mono" data-testid="text-pool-btc-staked">
              {pool ? parseFloat(pool.btc.totalStaked).toFixed(4) : "0"} BTC
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total Rewards</span>
            <span className="font-mono text-primary" data-testid="text-pool-btc-rewards">
              {pool ? parseFloat(pool.btc.totalRewards).toFixed(8) : "0"} BTC
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Providers</span>
            <span className="font-mono" data-testid="text-pool-btc-providers">{pool?.btc.providers || 0}</span>
          </div>
        </div>
      </Card>

      <Card className="p-5 border-border/50 bg-card/50" data-testid="card-pool-eth">
        <div className="flex items-center gap-2 mb-3">
          <SiEthereum className="w-6 h-6 text-blue-400" />
          <span className="font-semibold">Ethereum Pool</span>
        </div>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total Staked</span>
            <span className="font-mono" data-testid="text-pool-eth-staked">
              {pool ? parseFloat(pool.eth.totalStaked).toFixed(4) : "0"} ETH
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Total Rewards</span>
            <span className="font-mono text-primary" data-testid="text-pool-eth-rewards">
              {pool ? parseFloat(pool.eth.totalRewards).toFixed(8) : "0"} ETH
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Providers</span>
            <span className="font-mono" data-testid="text-pool-eth-providers">{pool?.eth.providers || 0}</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

function PoolInsightsPanel() {
  const insights = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("GET", "/api/ai/pool-insights");
      return await res.json();
    },
  });

  return (
    <Card className="p-4 border-primary/20 bg-primary/5 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-4 h-4 text-primary" />
        <span className="text-sm font-semibold text-primary">AI Pool Insights</span>
      </div>
      {!insights.data && !insights.isPending && (
        <div className="space-y-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() => insights.mutate()}
            data-testid="button-get-insights"
          >
            <Sparkles className="w-3 h-3 mr-1" />
            {insights.isError ? "Retry pool analysis" : "Get AI-powered pool analysis"}
          </Button>
          {insights.isError && (
            <p className="text-xs text-destructive">Pool analysis failed. Please try again.</p>
          )}
        </div>
      )}
      {insights.isPending && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          Analyzing pool data...
        </div>
      )}
      {insights.data && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Pool Health:</span>
            <span className="text-xs font-mono font-semibold text-primary" data-testid="text-health-score">
              {insights.data.healthScore}/10
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed" data-testid="text-pool-summary">
            {insights.data.summary}
          </p>
          <div className="bg-background/50 rounded-md p-3">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp className="w-3 h-3 text-primary" />
              <span className="text-xs font-semibold">Recommendation</span>
            </div>
            <p className="text-xs text-muted-foreground" data-testid="text-pool-recommendation">
              {insights.data.recommendation}
            </p>
          </div>
        </div>
      )}
    </Card>
  );
}

export default function StakePage() {
  const [tab, setTab] = useState<"deposit" | "check">("deposit");
  const [currency, setCurrency] = useState<Currency>("btc");
  const [amount, setAmount] = useState("");
  const [stakeResult, setStakeResult] = useState<Stake | null>(null);
  const [copied, setCopied] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [searchCode, setSearchCode] = useState("");
  const { toast } = useToast();
  const { address: walletAddress, isConnected: walletConnected } = useWallet();

  const { data: pool } = useQuery<PoolStats>({
    queryKey: ["/api/pool"],
    refetchInterval: 15000,
  });

  const { data: foundStake, isLoading: isLoadingStake, error: stakeError } = useQuery<Stake>({
    queryKey: ["/api/stake", searchCode],
    enabled: searchCode.length > 0,
  });

  const createStake = useMutation({
    mutationFn: async () => {
      const payload: Record<string, string | undefined> = { currency, amount };
      if (walletAddress && currency === "eth") {
        payload.stakerAddress = walletAddress;
      }
      const res = await apiRequest("POST", "/api/stake", payload);
      return (await res.json()) as Stake;
    },
    onSuccess: (data) => {
      setStakeResult(data);
      queryClient.invalidateQueries({ queryKey: ["/api/pool"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const withdrawStake = useMutation({
    mutationFn: async (sessionCode: string) => {
      const res = await apiRequest("POST", `/api/stake/${sessionCode}/withdraw`, {});
      return (await res.json()) as Stake;
    },
    onSuccess: () => {
      toast({ title: "Withdrawn", description: "Your stake and rewards have been withdrawn." });
      queryClient.invalidateQueries({ queryKey: ["/api/pool"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stake", searchCode] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });

  const handleCopy = (text: string) => {
    copyToClipboard(text, () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const parsedAmount = parseFloat(amount) || 0;
  const canStake = parsedAmount >= MIN_STAKE_AMOUNTS[currency];
  const currentPoolSize = pool ? parseFloat(pool[currency].totalStaked) : 0;
  const projectedPoolShare = currentPoolSize + parsedAmount > 0
    ? parsedAmount / (currentPoolSize + parsedAmount)
    : 0;
  const providerFeePerUnit = FEE_RATE * FEE_SPLIT;
  const estimatedRewardPerUnitMixed = projectedPoolShare * providerFeePerUnit;

  return (
    <Layout
      logoTestId="link-stake-logo"
      actions={
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-stake-back-home">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Home
          </Button>
        </Link>
      }
    >
      <main className="pt-14 pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-7 h-7 text-primary" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Provide Liquidity</h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Deposit BTC or ETH into the liquidity pool. Earn a share of the {(FEE_RATE * 100).toFixed(1)}% transaction fee
              every time the pool is used for mixing — proportional to your contribution.
            </p>
          </div>

          <PoolStatsSection pool={pool} />

          <PoolInsightsPanel />

          <div className="flex gap-2 mb-6">
            <Button
              variant={tab === "deposit" ? "default" : "secondary"}
              className="flex-1"
              onClick={() => { setTab("deposit"); setStakeResult(null); }}
              data-testid="button-tab-deposit"
            >
              <Wallet className="w-4 h-4 mr-1" />
              Deposit
            </Button>
            <Button
              variant={tab === "check" ? "default" : "secondary"}
              className="flex-1"
              onClick={() => setTab("check")}
              data-testid="button-tab-check"
            >
              <Search className="w-4 h-4 mr-1" />
              Check Stake
            </Button>
          </div>

          {tab === "deposit" && !stakeResult && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-6 border-border/50 bg-card/50">
                <h3 className="text-lg font-semibold mb-4">Deposit to Pool</h3>

                <div className="grid grid-cols-2 gap-3 mb-6">
                  <button
                    onClick={() => setCurrency("btc")}
                    className={`p-4 rounded-md border-2 transition-all text-left ${
                      currency === "btc" ? "border-primary bg-primary/5" : "border-border/50 bg-card/30"
                    }`}
                    data-testid="button-stake-btc"
                  >
                    <SiBitcoin className="w-8 h-8 text-amber-500 mb-2" />
                    <p className="font-semibold">Bitcoin</p>
                    <p className="text-xs text-muted-foreground">BTC</p>
                  </button>
                  <button
                    onClick={() => setCurrency("eth")}
                    className={`p-4 rounded-md border-2 transition-all text-left ${
                      currency === "eth" ? "border-primary bg-primary/5" : "border-border/50 bg-card/30"
                    }`}
                    data-testid="button-stake-eth"
                  >
                    <SiEthereum className="w-8 h-8 text-blue-400 mb-2" />
                    <p className="font-semibold">Ethereum</p>
                    <p className="text-xs text-muted-foreground">ETH</p>
                  </button>
                </div>

                {walletConnected && currency === "eth" && walletAddress && (
                  <Card className="p-3 border-primary/20 bg-primary/5 mb-6">
                    <div className="flex items-center gap-2">
                      <Wallet className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs text-muted-foreground">Staking as connected wallet</p>
                        <p className="font-mono text-xs truncate" data-testid="text-stake-wallet-address">
                          {walletAddress}
                        </p>
                      </div>
                    </div>
                  </Card>
                )}

                <div className="mb-6">
                  <Label htmlFor="stake-amount" className="text-sm font-medium mb-2 block">
                    Amount ({currency.toUpperCase()})
                  </Label>
                  <Input
                    id="stake-amount"
                    type="number"
                    placeholder={`Min: ${MIN_STAKE_AMOUNTS[currency]}`}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    step="any"
                    min={MIN_STAKE_AMOUNTS[currency]}
                    className="font-mono text-lg"
                    data-testid="input-stake-amount"
                  />
                </div>

                {parsedAmount > 0 && (
                  <Card className="p-4 border-border/50 bg-muted/30 mb-6">
                    <h4 className="text-sm font-medium mb-2">Earnings estimate</h4>
                    <p className="text-xs text-muted-foreground">
                      Your projected pool share: <span className="font-mono text-primary">{(projectedPoolShare * 100).toFixed(2)}%</span>.
                      For every 1 {currency.toUpperCase()} mixed through the pool, you would earn approximately{" "}
                      <span className="font-mono text-primary">{estimatedRewardPerUnitMixed.toFixed(8)} {currency.toUpperCase()}</span>{" "}
                      in fees.
                    </p>
                  </Card>
                )}

                <Button
                  className="w-full"
                  disabled={!canStake || createStake.isPending}
                  onClick={() => createStake.mutate()}
                  data-testid="button-confirm-stake"
                >
                  {createStake.isPending ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    <>
                      Deposit {parsedAmount > 0 ? `${parsedAmount} ${currency.toUpperCase()}` : ""}
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </>
                  )}
                </Button>
              </Card>
            </motion.div>
          )}

          {tab === "deposit" && stakeResult && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
            >
              <div className="text-center mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-primary" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Stake created</h2>
                <p className="text-muted-foreground">
                  Send your {stakeResult.currency.toUpperCase()} to the deposit address below
                </p>
              </div>

              <div className="space-y-4">
                <Card className="p-4 border-border/50 bg-card/50">
                  <Label className="text-xs text-muted-foreground mb-2 block">Session Code</Label>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-lg font-bold text-primary flex-1" data-testid="text-stake-session-code">
                      {stakeResult.sessionCode}
                    </code>
                    <Button size="icon" variant="ghost" onClick={() => handleCopy(stakeResult.sessionCode)} data-testid="button-copy-stake-session">
                      {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Save this code to check your stake and withdraw. It will not be shown again.
                  </p>
                </Card>

                <Card className="p-4 border-border/50 bg-card/50">
                  <Label className="text-xs text-muted-foreground mb-2 block">Deposit Address</Label>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-sm break-all flex-1" data-testid="text-stake-deposit-address">
                      {stakeResult.depositAddress}
                    </code>
                    <Button size="icon" variant="ghost" onClick={() => handleCopy(stakeResult.depositAddress)} data-testid="button-copy-stake-deposit">
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>

                <Card className="p-4 border-border/50 bg-card/50 space-y-2 text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="font-mono">{stakeResult.amount} {stakeResult.currency.toUpperCase()}</span>
                  </div>
                  {stakeResult.stakerAddress && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Staker Wallet</span>
                      <code className="font-mono text-xs truncate max-w-[200px]" data-testid="text-stake-result-staker-address">
                        {stakeResult.stakerAddress}
                      </code>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-muted-foreground">Status</span>
                    <span className="font-mono text-primary">Active</span>
                  </div>
                </Card>

                <div className="flex gap-3 pt-2">
                  <Button
                    className="flex-1"
                    onClick={() => {
                      setTab("check");
                      setLookupCode(stakeResult.sessionCode);
                      setSearchCode(stakeResult.sessionCode);
                    }}
                    data-testid="button-check-my-stake"
                  >
                    Check My Stake
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                  <Button variant="secondary" onClick={() => { setStakeResult(null); setAmount(""); }} data-testid="button-new-stake">
                    New Stake
                  </Button>
                </div>
              </div>
            </motion.div>
          )}

          {tab === "check" && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="flex gap-2 mb-6">
                <Input
                  placeholder="Enter stake session code"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && lookupCode.trim() && setSearchCode(lookupCode.trim())}
                  className="font-mono"
                  data-testid="input-stake-lookup"
                />
                <Button
                  onClick={() => lookupCode.trim() && setSearchCode(lookupCode.trim())}
                  disabled={!lookupCode.trim()}
                  data-testid="button-stake-search"
                >
                  <Search className="w-4 h-4 mr-1" />
                  Search
                </Button>
              </div>

              {isLoadingStake && searchCode && (
                <div className="flex flex-col items-center py-16 text-muted-foreground">
                  <Loader2 className="w-8 h-8 animate-spin mb-3" />
                  <p className="text-sm">Looking up stake...</p>
                </div>
              )}

              {stakeError && searchCode && (
                <Card className="p-6 border-border/50 bg-card/50 text-center">
                  <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-semibold mb-1">Stake not found</h3>
                  <p className="text-sm text-muted-foreground">
                    No stake matches that session code. Please check and try again.
                  </p>
                </Card>
              )}

              {foundStake && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-4"
                >
                  <Card className="p-5 border-border/50 bg-card/50">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        {foundStake.currency === "btc" ? (
                          <SiBitcoin className="w-6 h-6 text-amber-500" />
                        ) : (
                          <SiEthereum className="w-6 h-6 text-blue-400" />
                        )}
                        <span className="font-bold text-lg">{foundStake.currency.toUpperCase()} Stake</span>
                      </div>
                      <span
                        className={`text-sm font-medium ${foundStake.status === "active" ? "text-primary" : "text-muted-foreground"}`}
                        data-testid="text-stake-status"
                      >
                        {foundStake.status === "active" ? "Active" : "Withdrawn"}
                      </span>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Session Code</span>
                        <code className="font-mono text-primary" data-testid="text-found-stake-session">{foundStake.sessionCode}</code>
                      </div>
                      {foundStake.stakerAddress && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-muted-foreground">Staker Wallet</span>
                          <code className="font-mono text-xs truncate max-w-[200px]" data-testid="text-found-staker-address">
                            {foundStake.stakerAddress}
                          </code>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Staked Amount</span>
                        <span className="font-mono" data-testid="text-staked-amount">
                          {foundStake.amount} {foundStake.currency.toUpperCase()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">Earned Rewards</span>
                        <span className="font-mono font-bold text-primary" data-testid="text-reward-balance">
                          {parseFloat(foundStake.rewardBalance).toFixed(8)} {foundStake.currency.toUpperCase()}
                        </span>
                      </div>
                      <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
                        <span className="font-medium">Total Value</span>
                        <span className="font-mono font-bold text-primary" data-testid="text-total-value">
                          {(parseFloat(foundStake.amount) + parseFloat(foundStake.rewardBalance)).toFixed(8)} {foundStake.currency.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </Card>

                  {foundStake.status === "active" && (
                    <Button
                      variant="destructive"
                      className="w-full"
                      disabled={withdrawStake.isPending}
                      onClick={() => withdrawStake.mutate(foundStake.sessionCode)}
                      data-testid="button-withdraw-stake"
                    >
                      {withdrawStake.isPending ? (
                        <span className="flex items-center gap-2">
                          <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                          Withdrawing...
                        </span>
                      ) : (
                        <>
                          <LogOut className="w-4 h-4 mr-1" />
                          Withdraw Stake + Rewards
                        </>
                      )}
                    </Button>
                  )}
                </motion.div>
              )}

              {!searchCode && !isLoadingStake && (
                <div className="text-center py-16">
                  <Search className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    Enter your session code above to check your stake
                  </p>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </main>
    </Layout>
  );
}
