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
  TrendingUp, AlertCircle, Loader2, LogOut, Brain, Sparkles, ExternalLink, X, Lock,
} from "lucide-react";
import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { Layout } from "@/components/layout";
import { copyToClipboard } from "@/lib/utils";
import { motion } from "framer-motion";
import type { Stake } from "@shared/schema";
import { MIN_STAKE_AMOUNTS, FEE_RATE, FEE_SPLIT } from "@shared/constants";
import { useWallet } from "@/hooks/use-wallet";
import { isEvmCurrency } from "@shared/uniswap-tokens";
import { SEO } from "@/components/seo";
import type { UniswapToken } from "@shared/uniswap-tokens";
import { EncryptionBadge, EncryptionIndicator } from "@/components/encryption-badge";

type PoolEntry = { totalStaked: string; totalRewards: string; providers: number };
type PoolResponse = Record<string, PoolEntry> & { _meta?: { xmrAvailable?: boolean } };
type PoolStats = Record<string, PoolEntry>;
type ApyData = Record<string, { apy: string; dailyRate: string; totalStaked: string; totalRewards: string; providers: number }>;

function PoolStatsSection({ pool, currency, onSelect, xmrAvailable = false }: { pool: PoolStats | undefined; currency: string; onSelect: (key: string) => void; xmrAvailable?: boolean }) {
  const { data: apyData } = useQuery<ApyData>({
    queryKey: ["/api/pool/apy"],
    refetchInterval: 60000,
  });

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
      {SUPPORTED_CURRENCIES.map(key => {
        const config = CURRENCY_REGISTRY[key];
        const entry = pool?.[key];
        const apy = apyData?.[key];
        const isSelected = currency === key;
        const isDisabled = key === "xmr" && !xmrAvailable;
        return (
          <Card
            key={key}
            role="button"
            tabIndex={isDisabled ? -1 : 0}
            onKeyDown={(e) => { if (!isDisabled && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onSelect(key); } }}
            className={`p-5 memphis-card transition-all ${
              isDisabled
                ? "opacity-50 cursor-not-allowed border-[3px] border-transparent"
                : isSelected
                ? "cursor-pointer border-[3px] border-black dark:border-white/30 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)] bg-[var(--memphis-mint)]/10"
                : "cursor-pointer border-[3px] border-transparent hover:border-black/40 dark:hover:border-white/20"
            }`}
            onClick={() => !isDisabled && onSelect(key)}
            data-testid={`card-pool-${key}`}
          >
            <div className="flex items-center gap-2 mb-3">
              <CurrencyIcon currency={key} className="w-6 h-6" />
              <span className="font-semibold">{config.name} Pool</span>
              {isSelected && !isDisabled && <Check className="w-4 h-4 text-primary ml-auto" />}
              {isDisabled && <span className="text-xs text-destructive ml-auto">Unavailable</span>}
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">{key === "btc" ? "Total Liquidity" : "Total Staked"}</span>
                <span className="font-mono" data-testid={`text-pool-${key}-staked`}>
                  {entry ? parseFloat(entry.totalStaked).toFixed(4) : "0"} {config.symbol}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Total Rewards</span>
                <span className="font-mono text-primary" data-testid={`text-pool-${key}-rewards`}>
                  {entry ? parseFloat(entry.totalRewards).toFixed(8) : "0"} {config.symbol}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Providers</span>
                <span className="font-mono" data-testid={`text-pool-${key}-providers`}>{entry?.providers || 0}</span>
              </div>
              {apy && Number.isFinite(Number(apy.apy)) && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-border">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" />
                    Est. APY
                  </span>
                  <span className="font-mono font-semibold text-primary" data-testid={`text-pool-${key}-apy`}>
                    {Number(apy.apy).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
          </Card>
        );
      })}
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
    <Card className="p-4 memphis-card mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Brain className="w-4 h-4 pop-mint" />
        <span className="text-sm font-bold text-[var(--memphis-purple)] uppercase tracking-wider">AI Pool Insights</span>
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
          <div className="bg-background/50 rounded-xl p-3">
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

type SwapQuoteData = {
  estimatedOutput: string;
  priceImpact: string;
  swapFee: string;
  gasEstimateUsd: string;
  exchangeRate: string;
  route: string;
};

function WithdrawSection({
  stake,
  withdrawStake,
}: {
  stake: Stake;
  withdrawStake: { mutate: (args: { sessionCode: string; swapOutputToken?: string }) => void; isPending: boolean };
}) {
  const [showTokenPicker, setShowTokenPicker] = useState(false);
  const [selectedToken, setSelectedToken] = useState<UniswapToken | null>(null);
  const [tokenSearch, setTokenSearch] = useState("");
  const isEvm = isEvmCurrency(stake.currency);
  const totalValue = parseFloat(stake.amount) + parseFloat(stake.rewardBalance);

  const { data: tokens } = useQuery<UniswapToken[]>({
    queryKey: ["/api/swap/tokens"],
    enabled: isEvm && showTokenPicker,
  });

  const filteredTokens = tokens?.filter(t => {
    if (!tokenSearch.trim()) return true;
    const q = tokenSearch.toLowerCase();
    return t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q);
  }) || [];

  const { data: quote } = useQuery<SwapQuoteData>({
    queryKey: ["/api/swap/quote", stake.currency, selectedToken?.address, totalValue.toFixed(8)],
    queryFn: async () => {
      const params = new URLSearchParams({
        inputCurrency: stake.currency,
        outputToken: selectedToken!.address,
        amount: totalValue.toFixed(8),
      });
      const res = await fetch(`/api/swap/quote?${params}`);
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
    enabled: !!selectedToken && totalValue > 0,
    refetchInterval: 15000,
  });

  return (
    <div className="space-y-3" data-testid="withdraw-section">
      {isEvm && (
        <Card className="p-4 memphis-card">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider">Withdraw as different token</span>
            <button
              onClick={() => {
                setShowTokenPicker(!showTokenPicker);
                if (showTokenPicker) setSelectedToken(null);
              }}
              className="text-xs text-primary font-medium flex items-center gap-1 hover:underline"
              data-testid="button-toggle-withdraw-token"
            >
              <ExternalLink className="w-3 h-3" />
              {showTokenPicker ? "Use same currency" : "Pick ERC-20 token"}
            </button>
          </div>

          {showTokenPicker && (
            <div className="space-y-2 mt-3">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search tokens..."
                  value={tokenSearch}
                  onChange={(e) => setTokenSearch(e.target.value)}
                  className="pl-8 text-xs h-9"
                  data-testid="input-withdraw-token-search"
                />
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 rounded-lg border border-border p-2 bg-background">
                {filteredTokens.map(token => (
                  <button
                    key={token.address}
                    onClick={() => setSelectedToken(token)}
                    className={`flex items-center gap-2 w-full px-2.5 py-1.5 rounded-lg text-left text-xs transition-all ${
                      selectedToken?.address === token.address
                        ? "bg-primary/10 border border-primary"
                        : "hover:bg-muted border border-transparent"
                    }`}
                    data-testid={`button-withdraw-token-${token.symbol}`}
                  >
                    <span className={`w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[9px] font-bold ${token.logoColor}`}>
                      {token.symbol.slice(0, 2)}
                    </span>
                    <span className="font-semibold">{token.symbol}</span>
                    <span className="text-muted-foreground">{token.name}</span>
                    {selectedToken?.address === token.address && (
                      <Check className="w-3 h-3 text-primary ml-auto shrink-0" />
                    )}
                  </button>
                ))}
              </div>

              {selectedToken && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                  <span className={`w-4 h-4 rounded-full bg-muted flex items-center justify-center text-[9px] font-bold ${selectedToken.logoColor}`}>
                    {selectedToken.symbol.slice(0, 2)}
                  </span>
                  <span className="font-medium">Withdraw as {selectedToken.symbol}</span>
                  <button
                    onClick={() => setSelectedToken(null)}
                    className="ml-auto text-muted-foreground hover:text-foreground"
                    data-testid="button-clear-withdraw-token"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {selectedToken && quote && (
                <Card className="p-3 border-primary/20 bg-primary/5" data-testid="card-withdraw-quote">
                  <div className="flex items-center gap-2 mb-2">
                    <ExternalLink className="w-3.5 h-3.5 pop-mint" />
                    <span className="text-xs font-bold text-primary uppercase tracking-wider">Swap Quote</span>
                  </div>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">You receive</span>
                      <span className="font-mono font-semibold text-primary" data-testid="text-withdraw-swap-output">
                        {parseFloat(quote.estimatedOutput).toFixed(6)} {selectedToken.symbol}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Rate</span>
                      <span className="font-mono">
                        1 {stake.currency.toUpperCase()} ≈ {parseFloat(quote.exchangeRate).toFixed(6)} {selectedToken.symbol}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Swap fee</span>
                      <span className="font-mono text-muted-foreground">{parseFloat(quote.swapFee).toFixed(6)} {selectedToken.symbol}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Price impact</span>
                      <span className={`font-mono ${parseFloat(quote.priceImpact) > 1 ? "text-destructive" : "text-muted-foreground"}`}>
                        {parseFloat(quote.priceImpact).toFixed(2)}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Route</span>
                      <span className="font-mono text-muted-foreground">{quote.route}</span>
                    </div>
                  </div>
                </Card>
              )}
            </div>
          )}
        </Card>
      )}

      <button
        className="memphis-btn-yellow rounded-xl w-full py-3 text-sm disabled:opacity-50"
        disabled={withdrawStake.isPending}
        onClick={() => withdrawStake.mutate({ sessionCode: stake.sessionCode, swapOutputToken: selectedToken?.address })}
        data-testid="button-withdraw-stake"
      >
        {withdrawStake.isPending ? (
          <span className="flex items-center justify-center gap-2">
            <span className="w-4 h-4 border-2 border-black/30 border-t-black rounded-full animate-spin" />
            Withdrawing...
          </span>
        ) : (
          <>
            <LogOut className="w-4 h-4 mr-1 inline" />
            Withdraw Stake + Rewards
            {selectedToken && <span className="ml-1 text-xs">(as {selectedToken.symbol})</span>}
          </>
        )}
      </button>
    </div>
  );
}

export default function StakePage() {
  const [tab, setTab] = useState<"deposit" | "check">("deposit");
  const [currency, setCurrency] = useState("btc");
  const [amount, setAmount] = useState("");
  const [stakeResult, setStakeResult] = useState<Stake | null>(null);
  const [copied, setCopied] = useState(false);
  const [lookupCode, setLookupCode] = useState("");
  const [searchCode, setSearchCode] = useState("");
  const { toast } = useToast();
  const { address: walletAddress, isConnected: walletConnected } = useWallet();

  const { data: poolResponse } = useQuery<PoolResponse>({
    queryKey: ["/api/pool"],
    refetchInterval: 15000,
  });
  const pool: PoolStats | undefined = poolResponse;
  const xmrAvailable = poolResponse?._meta?.xmrAvailable ?? false;

  const { data: foundStake, isLoading: isLoadingStake, error: stakeError } = useQuery<Stake>({
    queryKey: ["/api/stake", searchCode],
    enabled: searchCode.length > 0,
  });

  const createStake = useMutation({
    mutationFn: async () => {
      const payload: Record<string, string | undefined> = { currency, amount };
      if (walletAddress && CURRENCY_REGISTRY[currency]?.mockAddressPrefix === "0x") {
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
    mutationFn: async ({ sessionCode, swapOutputToken }: { sessionCode: string; swapOutputToken?: string }) => {
      const body = swapOutputToken ? { swapOutputToken } : {};
      const res = await apiRequest("POST", `/api/stake/${sessionCode}/withdraw`, body);
      return (await res.json()) as Stake & { swapDetails?: { token: string; rate: string; estimatedOutput: string; route: string } };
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
      <SEO
        title="Earn Rewards - Provide Tumbler Liquidity & Earn Crypto"
        description="Deposit cryptocurrency into DittoTumbler's tumbler liquidity pool and earn a share of mixing fees. No lock-ups, no slashing — withdraw anytime with accumulated rewards."
        canonical="/stake"
        keywords="crypto tumbler liquidity pool, earn crypto rewards, DeFi staking, tumbler liquidity provider, passive crypto income, mixer yield"
      />
      <main className="pt-16 pb-20">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-xl bg-[var(--memphis-mint)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4">
              <TrendingUp className="w-7 h-7 text-black" />
            </div>
            <h1 className="text-3xl font-bold mb-2">Provide Liquidity</h1>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Deposit assets into the liquidity pool. Earn a share of the {(FEE_RATE * 100).toFixed(1)}% transaction fee
              every time the pool is used for mixing — proportional to your contribution.
            </p>
          </div>

          <PoolStatsSection pool={pool} currency={currency} onSelect={setCurrency} xmrAvailable={xmrAvailable} />

          <PoolInsightsPanel />

          <div className="flex gap-3 mb-6">
            <button
              className={`flex-1 px-4 py-3 rounded-xl border-[3px] font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all ${
                tab === "deposit" 
                  ? "border-black dark:border-white/30 bg-[var(--memphis-pink)] text-white shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]" 
                  : "border-black/20 dark:border-white/15 bg-card hover:border-black dark:hover:border-white/30"
              }`}
              onClick={() => { setTab("deposit"); setStakeResult(null); }}
              data-testid="button-tab-deposit"
            >
              <Wallet className="w-4 h-4" />
              Deposit
            </button>
            <button
              className={`flex-1 px-4 py-3 rounded-xl border-[3px] font-bold uppercase tracking-wider text-sm flex items-center justify-center gap-2 transition-all ${
                tab === "check" 
                  ? "border-black dark:border-white/30 bg-[var(--memphis-yellow)] text-black shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]" 
                  : "border-black/20 dark:border-white/15 bg-card hover:border-black dark:hover:border-white/30"
              }`}
              onClick={() => setTab("check")}
              data-testid="button-tab-check"
            >
              <Search className="w-4 h-4" />
              Check Stake
            </button>
          </div>

          {tab === "deposit" && !stakeResult && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="p-6 memphis-card">
                <div className="flex items-center gap-3 mb-4">
                  <h3 className="text-lg font-bold uppercase tracking-wider">Deposit to Pool</h3>
                  <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-muted/50 border border-border">
                    <CurrencyIcon currency={currency} className="w-5 h-5" />
                    <span className="font-semibold text-sm" data-testid="text-selected-currency">{CURRENCY_REGISTRY[currency].symbol}</span>
                  </div>
                </div>

                {walletConnected && CURRENCY_REGISTRY[currency]?.mockAddressPrefix === "0x" && walletAddress && (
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
                  <Card className="p-4 memphis-card mb-6">
                    <h4 className="text-sm font-bold mb-2 uppercase tracking-wider">Earnings estimate</h4>
                    <p className="text-xs text-muted-foreground">
                      Your projected pool share: <span className="font-mono text-primary">{(projectedPoolShare * 100).toFixed(2)}%</span>.
                      For every 1 {currency.toUpperCase()} mixed through the pool, you would earn approximately{" "}
                      <span className="font-mono text-primary">{estimatedRewardPerUnitMixed.toFixed(8)} {currency.toUpperCase()}</span>{" "}
                      in fees.
                    </p>
                  </Card>
                )}

                <button
                  className="memphis-btn rounded-xl w-full py-3 text-sm disabled:opacity-50"
                  disabled={!canStake || createStake.isPending}
                  onClick={() => createStake.mutate()}
                  data-testid="button-confirm-stake"
                >
                  {createStake.isPending ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Creating...
                    </span>
                  ) : (
                    <>
                      Deposit {parsedAmount > 0 ? `${parsedAmount} ${currency.toUpperCase()}` : ""}
                      <ArrowRight className="w-4 h-4 ml-1 inline" />
                    </>
                  )}
                </button>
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
                <div className="w-16 h-16 rounded-xl bg-[var(--memphis-mint)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4">
                  <Check className="w-8 h-8 text-black" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Stake created</h2>
                <p className="text-muted-foreground">
                  Send your {stakeResult.currency.toUpperCase()} to the deposit address below
                </p>
                <div className="mt-3">
                  <EncryptionBadge />
                </div>
              </div>

              <div className="space-y-4">
                <Card className="p-4 memphis-card">
                  <Label className="text-xs text-muted-foreground mb-2 block font-bold uppercase tracking-wider">Session Code</Label>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-lg font-bold text-[var(--memphis-purple)] flex-1" data-testid="text-stake-session-code">
                      {stakeResult.sessionCode}
                    </code>
                    <Button size="icon" variant="ghost" onClick={() => handleCopy(stakeResult.sessionCode)} data-testid="button-copy-stake-session">
                      {copied ? <Check className="w-4 h-4 text-[var(--memphis-mint)]" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    Save this code to check your stake and withdraw. It will not be shown again.
                  </p>
                </Card>

                <Card className="p-4 memphis-card">
                  <div className="flex items-center justify-between mb-2">
                    <Label className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">Deposit Address</Label>
                    <EncryptionIndicator />
                  </div>
                  <div className="flex items-center gap-2">
                    <code className="font-mono text-sm break-all flex-1" data-testid="text-stake-deposit-address">
                      {stakeResult.depositAddress}
                    </code>
                    <Button size="icon" variant="ghost" onClick={() => handleCopy(stakeResult.depositAddress)} data-testid="button-copy-stake-deposit">
                      <Copy className="w-4 h-4" />
                    </Button>
                  </div>
                </Card>

                <Card className="p-4 space-y-2 text-sm memphis-card">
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
                    <span className="font-mono text-[var(--memphis-mint)] font-bold">Active</span>
                  </div>
                </Card>

                <div className="flex gap-3 pt-2">
                  <button
                    className="memphis-btn rounded-xl flex-1 py-3 text-sm"
                    onClick={() => {
                      setTab("check");
                      setLookupCode(stakeResult.sessionCode);
                      setSearchCode(stakeResult.sessionCode);
                    }}
                    data-testid="button-check-my-stake"
                  >
                    Check My Stake
                    <ArrowRight className="w-4 h-4 ml-1 inline" />
                  </button>
                  <button className="memphis-btn-yellow rounded-xl px-6 py-3 text-sm" onClick={() => { setStakeResult(null); setAmount(""); }} data-testid="button-new-stake">
                    New Stake
                  </button>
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
                <Card className="p-6 text-center memphis-card">
                  <AlertCircle className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                  <h3 className="font-bold mb-1">Stake not found</h3>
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
                  <Card className="p-5 memphis-card">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <CurrencyIcon currency={foundStake.currency} className="w-6 h-6" />
                        <span className="font-bold text-lg uppercase">{foundStake.currency} Stake</span>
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
                          <span className="text-muted-foreground flex items-center gap-1">
                            Staker Wallet
                            <Lock className="w-3 h-3 text-[var(--memphis-mint)]" />
                          </span>
                          <code className="font-mono text-xs truncate max-w-[200px]" data-testid="text-found-staker-address">
                            {foundStake.stakerAddress}
                          </code>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground">{foundStake.currency === "btc" ? "Liquidity Provided" : "Staked Amount"}</span>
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
                    <WithdrawSection
                      stake={foundStake}
                      withdrawStake={withdrawStake}
                    />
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
