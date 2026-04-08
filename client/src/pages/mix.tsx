import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { ArrowLeft, Plus, X, Copy, Check, ArrowRight, Clock, Shield, AlertTriangle, ArrowLeftRight, Brain, Loader2, Sparkles, ShieldAlert, ShieldCheck, ShieldQuestion, Wallet, Search, ExternalLink, Lock } from "lucide-react";
import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { Layout } from "@/components/layout";
import { formatDelay, copyToClipboard } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { MixOrder } from "@shared/schema";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS } from "@shared/constants";
import { useWallet } from "@/hooks/use-wallet";
import { SEO } from "@/components/seo";
import { NON_EVM_CURRENCIES, isEvmCurrency } from "@shared/uniswap-tokens";
import type { UniswapToken } from "@shared/uniswap-tokens";
import { EncryptionBadge, EncryptionIndicator } from "@/components/encryption-badge";

type PoolEntry = { totalStaked: string; totalRewards: string; providers: number };
type PoolResponse = Record<string, PoolEntry> & { _meta?: { xmrAvailable?: boolean } };
type PoolStats = Record<string, PoolEntry>;

const stepTransition = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.2 },
};

function TokenSearchPicker({
  currency,
  outputCurrency,
  setOutputCurrency,
  selectedToken,
  setSelectedToken,
  xmrAvailable = false,
}: {
  currency: string;
  outputCurrency: string;
  setOutputCurrency: (c: string) => void;
  selectedToken: UniswapToken | null;
  setSelectedToken: (t: UniswapToken | null) => void;
  xmrAvailable?: boolean;
}) {
  const [tokenSearch, setTokenSearch] = useState("");
  const [showDexTokens, setShowDexTokens] = useState(false);
  const otherCurrencies = SUPPORTED_CURRENCIES.filter(c => c !== currency);
  const isInputEvm = isEvmCurrency(currency);

  const { data: dexTokens } = useQuery<UniswapToken[]>({
    queryKey: ["/api/swap/tokens"],
    enabled: isInputEvm && showDexTokens,
  });

  const filteredDexTokens = dexTokens?.filter(t => {
    if (!tokenSearch.trim()) return true;
    const q = tokenSearch.toLowerCase();
    return t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q);
  }) || [];

  return (
    <div className="mt-3 space-y-3">
      <div>
        <span className="text-xs text-muted-foreground font-medium block mb-2">Pool currencies:</span>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {otherCurrencies.map(c => {
            const config = CURRENCY_REGISTRY[c];
            const isDisabled = c === "xmr" && !xmrAvailable;
            return (
              <button
                key={c}
                disabled={isDisabled}
                onClick={() => {
                  if (isDisabled) return;
                  setOutputCurrency(c);
                  setSelectedToken(null);
                }}
                className={`p-6 rounded-xl border-[3px] transition-all text-left ${
                  isDisabled ? "opacity-50 cursor-not-allowed border-black/10 dark:border-white/10" :
                  outputCurrency === c && !selectedToken ? "border-black dark:border-white/30 bg-[var(--memphis-mint)]/10 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]" : "border-black/20 dark:border-white/15 hover:border-black dark:hover:border-white/30"
                }`}
                data-testid={`button-output-${c}`}
              >
                <CurrencyIcon currency={c} className="w-10 h-10 mb-3" />
                <p className="font-semibold text-lg">{config.name}</p>
                <p className="text-sm text-muted-foreground">{config.symbol}</p>
                {isDisabled && <p className="text-xs text-destructive mt-1">Unavailable</p>}
              </button>
            );
          })}
        </div>
      </div>

      {isInputEvm && (
        <div>
          <button
            onClick={() => setShowDexTokens(!showDexTokens)}
            className="flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
            data-testid="button-show-dex-tokens"
          >
            <ExternalLink className="w-3 h-3" />
            {showDexTokens ? "Hide" : "Show"} Uniswap tokens (any ERC-20)
          </button>

          {showDexTokens && (
            <div className="mt-2 space-y-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search tokens by name or symbol..."
                  value={tokenSearch}
                  onChange={(e) => setTokenSearch(e.target.value)}
                  className="pl-8 text-xs h-9"
                  data-testid="input-token-search"
                />
              </div>
              <div className="max-h-48 overflow-y-auto space-y-1 rounded-lg border border-border p-2 bg-background">
                {filteredDexTokens.map(token => (
                  <button
                    key={token.address}
                    onClick={() => {
                      setSelectedToken(token);
                      setOutputCurrency(currency);
                    }}
                    className={`flex items-center gap-2 w-full px-2.5 py-2 rounded-lg text-left text-xs transition-all ${
                      selectedToken?.address === token.address
                        ? "bg-primary/10 border border-primary"
                        : "hover:bg-muted border border-transparent"
                    }`}
                    data-testid={`button-token-${token.symbol}`}
                  >
                    <span className={`w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold ${token.logoColor}`}>
                      {token.symbol.slice(0, 2)}
                    </span>
                    <div className="flex-1 min-w-0">
                      <span className="font-semibold">{token.symbol}</span>
                      <span className="text-muted-foreground ml-1.5">{token.name}</span>
                    </div>
                    {selectedToken?.address === token.address && (
                      <Check className="w-3.5 h-3.5 text-primary shrink-0" />
                    )}
                  </button>
                ))}
                {filteredDexTokens.length === 0 && (
                  <p className="text-xs text-muted-foreground text-center py-3">No tokens found</p>
                )}
              </div>
              {selectedToken && (
                <div className="flex items-center gap-2 p-2 rounded-lg bg-primary/5 border border-primary/20 text-xs">
                  <span className={`w-5 h-5 rounded-full bg-muted flex items-center justify-center text-[10px] font-bold ${selectedToken.logoColor}`}>
                    {selectedToken.symbol.slice(0, 2)}
                  </span>
                  <span className="font-medium">Swap to {selectedToken.symbol} via Uniswap V3</span>
                  <button
                    onClick={() => setSelectedToken(null)}
                    className="ml-auto text-muted-foreground hover:text-foreground"
                    data-testid="button-clear-token"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CurrencyStep({
  currency,
  setCurrency,
  outputCurrency,
  setOutputCurrency,
  crossCurrency,
  setCrossCurrency,
  selectedToken,
  setSelectedToken,
  onNext,
  xmrAvailable = false,
}: {
  currency: string;
  setCurrency: (c: string) => void;
  outputCurrency: string;
  setOutputCurrency: (c: string) => void;
  crossCurrency: boolean;
  setCrossCurrency: (v: boolean) => void;
  selectedToken: UniswapToken | null;
  setSelectedToken: (t: UniswapToken | null) => void;
  onNext: () => void;
  xmrAvailable?: boolean;
}) {
  const outputLabel = selectedToken ? selectedToken.symbol : outputCurrency.toUpperCase();
  return (
    <motion.div key="step1" {...stepTransition}>
      <h2 className="text-2xl font-bold mb-2">Select currency</h2>
      <p className="text-muted-foreground mb-6">Which cryptocurrency would you like to mix?</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 mb-6">
        {SUPPORTED_CURRENCIES.map(key => {
          const config = CURRENCY_REGISTRY[key];
          const isDisabled = key === "xmr" && !xmrAvailable;
          return (
            <button
              key={key}
              disabled={isDisabled}
              onClick={() => {
                if (isDisabled) return;
                setCurrency(key);
                setSelectedToken(null);
                if (crossCurrency) {
                  const first = SUPPORTED_CURRENCIES.find(c => c !== key);
                  setOutputCurrency(first || key);
                } else {
                  setOutputCurrency(key);
                }
              }}
              className={`p-6 rounded-xl border-[3px] transition-all text-left ${
                isDisabled ? "opacity-50 cursor-not-allowed border-black/10 dark:border-white/10" :
                currency === key ? "border-black dark:border-white/30 bg-[var(--memphis-mint)]/10 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]" : "border-black/20 dark:border-white/15 hover:border-black dark:hover:border-white/30"
              }`}
              data-testid={`button-select-${key}`}
            >
              <CurrencyIcon currency={key} className="w-10 h-10 mb-3" />
              <p className="font-semibold text-lg">{config.name}</p>
              <p className="text-sm text-muted-foreground">{config.symbol}</p>
              {isDisabled && <p className="text-xs text-destructive mt-1">Unavailable</p>}
            </button>
          );
        })}
      </div>

      <Card className="p-4 mb-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 pop-mint" />
            <span className="text-sm font-medium">Cross-currency mixing</span>
          </div>
          <button
            onClick={() => {
              const next = !crossCurrency;
              setCrossCurrency(next);
              setSelectedToken(null);
              if (next) {
                const first = SUPPORTED_CURRENCIES.find(c => c !== currency);
                setOutputCurrency(first || currency);
              } else {
                setOutputCurrency(currency);
              }
            }}
            className={`relative w-11 h-6 rounded-full transition-colors border border-border ${
              crossCurrency ? "bg-primary" : "bg-muted"
            }`}
            data-testid="toggle-cross-currency"
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white border border-border transition-transform ${
                crossCurrency ? "translate-x-5" : ""
              }`}
            />
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {crossCurrency
            ? `Deposit ${currency.toUpperCase()}, receive ${outputLabel} at your destination addresses.`
            : "Receive the same currency you deposit. Enable to receive a different currency."}
        </p>
        {crossCurrency && (
          <TokenSearchPicker
            currency={currency}
            outputCurrency={outputCurrency}
            setOutputCurrency={setOutputCurrency}
            selectedToken={selectedToken}
            setSelectedToken={setSelectedToken}
            xmrAvailable={xmrAvailable}
          />
        )}
      </Card>

      <Button className="w-full" disabled={!currency} onClick={onNext} data-testid="button-step1-next">
        Continue
        <ArrowRight className="w-4 h-4 ml-1" />
      </Button>
    </motion.div>
  );
}

function DelayOptimizer({
  currency,
  amount,
  destinationCount,
  outputCurrency,
  onApply,
}: {
  currency: string;
  amount: string;
  destinationCount: number;
  outputCurrency: string;
  onApply: (delay: number) => void;
}) {
  const optimizeDelay = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/ai/optimize-delay", {
        currency,
        amount,
        destinationCount,
        outputCurrency: outputCurrency !== currency ? outputCurrency : undefined,
      });
      return await res.json();
    },
  });

  return (
    <Card className="p-3 border border-primary/20 bg-primary/5 rounded-xl">
      <div className="flex items-center gap-2 mb-2">
        <Brain className="w-4 h-4 pop-mint" />
        <span className="text-xs font-semibold text-primary">AI Delay Optimizer</span>
      </div>
      {!optimizeDelay.data && !optimizeDelay.isPending && (
        <div className="space-y-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() => optimizeDelay.mutate()}
            data-testid="button-optimize-delay"
          >
            <Sparkles className="w-3 h-3 mr-1" />
            {optimizeDelay.isError ? "Retry AI delay analysis" : "Get AI-recommended delay"}
          </Button>
          {optimizeDelay.isError && (
            <p className="text-xs text-destructive">AI analysis failed. Please try again.</p>
          )}
        </div>
      )}
      {optimizeDelay.isPending && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          Analyzing your parameters...
        </div>
      )}
      {optimizeDelay.data && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground" data-testid="text-delay-reasoning">
            {optimizeDelay.data.reasoning}
          </p>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs">
              Suggested: <span className="font-mono text-primary font-semibold">{formatDelay(optimizeDelay.data.recommendedDelay)}</span>
            </span>
            <span className="text-xs">
              Privacy: <span className="font-mono text-primary font-semibold">{optimizeDelay.data.privacyScore}/10</span>
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() => onApply(optimizeDelay.data.recommendedDelay)}
            data-testid="button-apply-delay"
          >
            Apply suggested delay
          </Button>
        </div>
      )}
    </Card>
  );
}

type SwapQuoteData = {
  inputToken: string;
  outputToken: string;
  inputAmount: string;
  estimatedOutput: string;
  priceImpact: string;
  swapFee: string;
  gasEstimate: string;
  gasEstimateUsd: string;
  exchangeRate: string;
  route: string;
  validUntil: number;
};

function SwapQuotePreview({
  currency,
  selectedToken,
  amountAfterFees,
}: {
  currency: string;
  selectedToken: UniswapToken;
  amountAfterFees: number;
}) {
  const { data: quote, isLoading, error } = useQuery<SwapQuoteData>({
    queryKey: ["/api/swap/quote", currency, selectedToken.address, amountAfterFees.toFixed(8)],
    queryFn: async () => {
      const params = new URLSearchParams({
        inputCurrency: currency,
        outputToken: selectedToken.address,
        amount: amountAfterFees.toFixed(8),
      });
      const res = await fetch(`/api/swap/quote?${params}`);
      if (!res.ok) throw new Error("Failed to fetch quote");
      return res.json();
    },
    enabled: amountAfterFees > 0,
    refetchInterval: 15000,
  });

  if (amountAfterFees <= 0) return null;

  return (
    <Card className="p-4 border-primary/20 bg-primary/5" data-testid="card-swap-quote">
      <div className="flex items-center gap-2 mb-3">
        <ExternalLink className="w-4 h-4 pop-mint" />
        <span className="text-xs font-bold text-primary uppercase tracking-wider">Uniswap V3 Swap Quote</span>
      </div>
      {isLoading && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="w-3 h-3 animate-spin" />
          Fetching live quote...
        </div>
      )}
      {error && (
        <p className="text-xs text-destructive">Failed to fetch swap quote. Will retry.</p>
      )}
      {quote && (
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Swap amount</span>
            <span className="font-mono">{amountAfterFees.toFixed(8)} {currency.toUpperCase()}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Estimated output</span>
            <span className="font-mono font-semibold text-primary" data-testid="text-swap-estimated-output">
              {parseFloat(quote.estimatedOutput).toFixed(6)} {selectedToken.symbol}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Exchange rate</span>
            <span className="font-mono text-xs" data-testid="text-swap-rate">
              1 {currency.toUpperCase()} ≈ {parseFloat(quote.exchangeRate).toFixed(6)} {selectedToken.symbol}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Swap fee (0.3%)</span>
            <span className="font-mono text-muted-foreground" data-testid="text-swap-fee">
              {parseFloat(quote.swapFee).toFixed(6)} {selectedToken.symbol}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Price impact</span>
            <span className={`font-mono ${parseFloat(quote.priceImpact) > 1 ? "text-destructive" : "text-muted-foreground"}`} data-testid="text-price-impact">
              {parseFloat(quote.priceImpact).toFixed(2)}%
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Gas estimate</span>
            <span className="font-mono text-muted-foreground" data-testid="text-gas-estimate">
              ~${quote.gasEstimateUsd}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Route</span>
            <span className="font-mono text-xs text-muted-foreground" data-testid="text-swap-route">{quote.route}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

function AmountStep({
  currency,
  amount,
  setAmount,
  delay,
  setDelay,
  parsedAmount,
  serviceFee,
  networkFee,
  amountReceived,
  canProceed,
  outputCurrency,
  insufficientLiquidity,
  outputPoolLiquidity,
  destinationCount,
  selectedToken,
  onBack,
  onNext,
}: {
  currency: string;
  amount: string;
  setAmount: (v: string) => void;
  delay: number[];
  setDelay: (v: number[]) => void;
  parsedAmount: number;
  serviceFee: number;
  networkFee: number;
  amountReceived: number;
  canProceed: boolean;
  outputCurrency: string;
  insufficientLiquidity: boolean;
  outputPoolLiquidity: number;
  destinationCount: number;
  selectedToken: UniswapToken | null;
  onBack: () => void;
  onNext: () => void;
}) {
  const isCross = currency !== outputCurrency || !!selectedToken;
  const isDexSwap = !!selectedToken;
  const outputLabel = selectedToken ? selectedToken.symbol : outputCurrency.toUpperCase();
  return (
    <motion.div key="step2" {...stepTransition}>
      <h2 className="text-2xl font-bold mb-2">Enter amount</h2>
      <p className="text-muted-foreground mb-6">
        Minimum: {MIN_AMOUNTS[currency]} {currency.toUpperCase()}
        {isCross && <span className="text-primary"> (receiving {outputLabel})</span>}
      </p>

      <div className="space-y-6 mb-8">
        <div>
          <Label htmlFor="amount" className="text-sm font-medium mb-2 block">
            Amount ({currency.toUpperCase()})
          </Label>
          <Input
            id="amount"
            type="number"
            placeholder={`e.g. ${MIN_AMOUNTS[currency]}`}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            step="any"
            min={MIN_AMOUNTS[currency]}
            className="font-mono text-lg"
            data-testid="input-amount"
          />
        </div>

        {parsedAmount > 0 && (
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Amount</span>
              <span className="font-mono">{parsedAmount.toFixed(8)} {currency.toUpperCase()}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Service fee ({(FEE_RATE * 100).toFixed(1)}%)</span>
              <span className="font-mono text-muted-foreground">-{serviceFee.toFixed(8)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="text-muted-foreground">Network fee</span>
              <span className="font-mono text-muted-foreground">-{networkFee.toFixed(8)}</span>
            </div>
            {isDexSwap && (
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="text-muted-foreground flex items-center gap-1">
                  <ExternalLink className="w-3 h-3" />
                  DEX swap fee (0.3%)
                </span>
                <span className="font-mono text-muted-foreground">included in quote</span>
              </div>
            )}
            <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
              <span className="font-medium">
                {isDexSwap ? "Amount to swap" : "You receive"}
              </span>
              <span className="font-mono font-bold text-primary">
                {isDexSwap
                  ? `${amountReceived.toFixed(8)} ${currency.toUpperCase()}`
                  : `${amountReceived.toFixed(8)} ${isCross ? `${outputCurrency.toUpperCase()} equiv.` : currency.toUpperCase()}`
                }
              </span>
            </div>
          </Card>
        )}

        {isDexSwap && parsedAmount > 0 && selectedToken && (
          <SwapQuotePreview
            currency={currency}
            selectedToken={selectedToken}
            amountAfterFees={amountReceived}
          />
        )}

        {insufficientLiquidity && !isDexSwap && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-sm" data-testid="warning-insufficient-liquidity">
            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
            <p className="text-muted-foreground">
              Insufficient {outputCurrency.toUpperCase()} liquidity. Available: {outputPoolLiquidity.toFixed(8)} {outputCurrency.toUpperCase()}.
              Reduce your amount or switch to same-currency mixing.
            </p>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <Label className="text-sm font-medium flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Time delay
            </Label>
            <span className="text-sm font-mono text-primary">{formatDelay(delay[0])}</span>
          </div>
          <Slider value={delay} onValueChange={setDelay} min={0} max={1440} step={15} data-testid="slider-delay" />
          <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-muted-foreground">
            <span>Instant</span>
            <span>24 hours</span>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Longer delays provide stronger anonymity by breaking temporal correlation.
          </p>
        </div>

        {parsedAmount > 0 && (
          <DelayOptimizer
            currency={currency}
            amount={amount}
            destinationCount={destinationCount}
            outputCurrency={outputCurrency}
            onApply={(d) => setDelay([d])}
          />
        )}
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} data-testid="button-step2-back">
          Back
        </Button>
        <Button className="flex-1" disabled={!canProceed} onClick={onNext} data-testid="button-step2-next">
          Continue
          <ArrowRight className="w-4 h-4 ml-1" />
        </Button>
      </div>
    </motion.div>
  );
}

function RiskBadge({ risk }: { risk: string }) {
  if (risk === "low") return <ShieldCheck className="w-4 h-4 pop-mint shrink-0" />;
  if (risk === "medium") return <ShieldQuestion className="w-4 h-4 pop-coral shrink-0" />;
  return <ShieldAlert className="w-4 h-4 text-destructive shrink-0" />;
}

function DestinationsStep({
  currency,
  outputCurrency,
  addresses,
  parsedAmount,
  delay,
  amountReceived,
  canProceed,
  isPending,
  walletAddress,
  selectedToken,
  onAddAddress,
  onRemoveAddress,
  onUpdateAddress,
  onBack,
  onSubmit,
}: {
  currency: string;
  outputCurrency: string;
  addresses: string[];
  parsedAmount: number;
  delay: number[];
  amountReceived: number;
  canProceed: boolean;
  isPending: boolean;
  walletAddress: string | null;
  selectedToken: UniswapToken | null;
  onAddAddress: () => void;
  onRemoveAddress: (i: number) => void;
  onUpdateAddress: (i: number, v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const isDexSwap = !!selectedToken;
  const isCross = currency !== outputCurrency || isDexSwap;
  const outputLabel = selectedToken ? selectedToken.symbol : outputCurrency.toUpperCase();
  const validAddresses = addresses.filter((a) => a.trim().length >= 10);

  const riskCheck = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/ai/risk-check", {
        addresses: validAddresses,
        currency: outputCurrency,
      });
      return await res.json();
    },
  });

  const riskMap = new Map<string, { risk: string; reason: string }>();
  if (riskCheck.data?.addresses) {
    for (const item of riskCheck.data.addresses) {
      riskMap.set(item.address, { risk: item.risk, reason: item.reason });
    }
  }

  return (
    <motion.div key="step3" {...stepTransition}>
      <h2 className="text-2xl font-bold mb-2">Destination addresses</h2>
      <p className="text-muted-foreground mb-6">
        Add up to 5 {isDexSwap ? "EVM" : outputCurrency.toUpperCase()} addresses. Funds will be split equally.
        {isCross && (
          <span className="text-primary">
            {isDexSwap
              ? ` (DEX swap: ${currency.toUpperCase()} → ${outputLabel} via Uniswap)`
              : ` (cross-currency: ${currency.toUpperCase()} → ${outputLabel})`}
          </span>
        )}
      </p>

      {walletAddress && (isDexSwap || CURRENCY_REGISTRY[outputCurrency]?.mockAddressPrefix === "0x") && (
        <Card className="p-3 border border-primary/20 bg-primary/5 rounded-xl mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-4 h-4 pop-mint shrink-0" />
              <span className="text-xs text-muted-foreground truncate">
                Connected: <span className="font-mono">{walletAddress.slice(0, 6)}...{walletAddress.slice(-4)}</span>
              </span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="text-xs shrink-0"
              onClick={() => onUpdateAddress(0, walletAddress)}
              data-testid="button-use-wallet-address"
            >
              <Wallet className="w-3 h-3 mr-1" />
              Use Wallet
            </Button>
          </div>
        </Card>
      )}

      <div className="space-y-3 mb-4">
        {addresses.map((addr, i) => {
          const addrRisk = riskMap.get(addr);
          return (
            <div key={i}>
              <div className="flex gap-2">
                <Input
                  placeholder={`${outputCurrency.toUpperCase()} address ${i + 1}`}
                  value={addr}
                  onChange={(e) => onUpdateAddress(i, e.target.value)}
                  className="font-mono text-sm"
                  data-testid={`input-address-${i}`}
                />
                {addrRisk && <RiskBadge risk={addrRisk.risk} />}
                {addresses.length > 1 && (
                  <Button size="icon" variant="ghost" onClick={() => onRemoveAddress(i)} data-testid={`button-remove-address-${i}`}>
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
              {addrRisk && (
                <p className={`text-xs mt-1 ml-1 ${addrRisk.risk === "low" ? "pop-mint" : addrRisk.risk === "medium" ? "pop-coral" : "text-destructive"}`} data-testid={`text-risk-${i}`}>
                  {addrRisk.reason}
                </p>
              )}
            </div>
          );
        })}

        {addresses.length < 5 && (
          <Button variant="secondary" size="sm" onClick={onAddAddress} data-testid="button-add-address">
            <Plus className="w-3.5 h-3.5 mr-1" />
            Add address
          </Button>
        )}
      </div>

      {validAddresses.length > 0 && (
        <Card className="p-3 border border-primary/20 bg-primary/5 rounded-xl mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-4 h-4 pop-mint" />
            <span className="text-xs font-semibold text-primary">AI Risk Analysis</span>
          </div>
          {!riskCheck.data && !riskCheck.isPending && (
            <div className="space-y-1">
              <Button
                variant="outline"
                size="sm"
                className="w-full text-xs"
                onClick={() => riskCheck.mutate()}
                data-testid="button-risk-check"
              >
                <ShieldCheck className="w-3 h-3 mr-1" />
                {riskCheck.isError ? "Retry risk analysis" : "Scan addresses for risks"}
              </Button>
              {riskCheck.isError && (
                <p className="text-xs text-destructive">Risk analysis failed. Please try again.</p>
              )}
            </div>
          )}
          {riskCheck.isPending && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="w-3 h-3 animate-spin" />
              Analyzing destination addresses...
            </div>
          )}
          {riskCheck.data && (
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <RiskBadge risk={riskCheck.data.overallRisk} />
                <span className="text-xs font-medium capitalize" data-testid="text-overall-risk">
                  Overall: {riskCheck.data.overallRisk} risk
                </span>
              </div>
              <p className="text-xs text-muted-foreground" data-testid="text-risk-summary">{riskCheck.data.summary}</p>
            </div>
          )}
        </Card>
      )}

      <Card className="p-4 mb-6">
        <h4 className="font-medium text-sm mb-3">Order summary</h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Deposit Currency</span>
            <span className="font-mono">{currency.toUpperCase()}</span>
          </div>
          {isCross && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Receive Currency</span>
              <span className="font-mono text-primary">{outputLabel}</span>
            </div>
          )}
          {isDexSwap && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Swap via</span>
              <span className="font-mono text-xs text-primary">Uniswap V3</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Amount</span>
            <span className="font-mono">{parsedAmount.toFixed(8)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Delay</span>
            <span className="font-mono">{formatDelay(delay[0])}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Destinations</span>
            <span className="font-mono">{addresses.filter((a) => a.trim()).length} address(es)</span>
          </div>
          <div className="border-t border-border pt-2 flex items-center justify-between gap-2">
            <span className="font-medium">{isDexSwap ? "Amount to swap" : "You receive"}</span>
            <span className="font-mono font-bold text-primary">
              {isDexSwap
                ? `${amountReceived.toFixed(8)} ${currency.toUpperCase()}`
                : `${amountReceived.toFixed(8)} ${isCross ? `${outputLabel} equiv.` : currency.toUpperCase()}`
              }
            </span>
          </div>
        </div>
      </Card>

      <div className="flex items-start gap-2 p-3 rounded-xl bg-[hsl(var(--pop-coral)/0.10)] border border-[hsl(var(--pop-coral)/0.30)] mb-6 text-sm">
        <AlertTriangle className="w-4 h-4 pop-coral mt-0.5 shrink-0" />
        <p className="text-muted-foreground">
          Double-check all destination addresses. Transactions cannot be reversed once initiated.
        </p>
      </div>

      <div className="flex gap-3">
        <Button variant="secondary" onClick={onBack} data-testid="button-step3-back">
          Back
        </Button>
        <Button className="flex-1" disabled={!canProceed || isPending} onClick={onSubmit} data-testid="button-confirm-mix">
          {isPending ? (
            <span className="flex items-center gap-2">
              <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
              Creating...
            </span>
          ) : (
            <>
              <Shield className="w-4 h-4 mr-1" />
              Confirm & Start Mixing
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}

function ConfirmationStep({
  order,
  currency,
  outputCurrency,
  copied,
  onCopy,
  selectedToken,
}: {
  order: MixOrder;
  currency: string;
  outputCurrency: string;
  copied: boolean;
  onCopy: (text: string) => void;
  selectedToken?: UniswapToken | null;
}) {
  const isDexSwap = !!selectedToken || !!order.swapOutputToken;
  const isCross = currency !== outputCurrency || isDexSwap;
  const outputLabel = selectedToken ? selectedToken.symbol : outputCurrency.toUpperCase();
  return (
    <motion.div
      key="step4"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="text-center mb-8">
        <div className="w-16 h-16 rounded-xl bg-[var(--memphis-mint)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-black" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Order created</h2>
        <p className="text-muted-foreground">
          Send your {currency.toUpperCase()} to the deposit address below
          {isCross && <span className="text-primary"> — you will receive {outputLabel}</span>}
        </p>
        <div className="mt-3">
          <EncryptionBadge />
        </div>
      </div>

      <div className="space-y-4">
        <Card className="p-4 memphis-card">
          <Label className="text-xs text-muted-foreground mb-2 block font-bold uppercase tracking-wider">Session Code</Label>
          <div className="flex items-center gap-2">
            <code className="font-mono text-lg font-bold text-[var(--memphis-purple)] flex-1" data-testid="text-session-code">
              {order.sessionCode}
            </code>
            <Button size="icon" variant="ghost" onClick={() => onCopy(order.sessionCode)} data-testid="button-copy-session">
              {copied ? <Check className="w-4 h-4 text-[var(--memphis-mint)]" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Save this code to track your order. It will not be shown again.
          </p>
        </Card>

        <Card className="p-4 memphis-card">
          <div className="flex items-center justify-between mb-2">
            <Label className="text-xs text-muted-foreground block font-bold uppercase tracking-wider">Deposit Address</Label>
            <EncryptionIndicator />
          </div>
          <div className="flex items-center gap-2">
            <code className="font-mono text-sm break-all flex-1" data-testid="text-deposit-address">
              {order.depositAddress}
            </code>
            <Button size="icon" variant="ghost" onClick={() => onCopy(order.depositAddress)} data-testid="button-copy-deposit">
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        <Card className="p-4 space-y-2 text-sm memphis-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Expected amount</span>
            <span className="font-mono">{order.amount} {currency.toUpperCase()}</span>
          </div>
          {isCross && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Output currency</span>
              <span className="font-mono text-primary">{outputLabel}</span>
            </div>
          )}
          {isDexSwap && order.swapRoute && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Swap route</span>
              <span className="font-mono text-xs text-primary">{order.swapRoute}</span>
            </div>
          )}
          {isDexSwap && order.swapEstimatedOutput && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Estimated swap output</span>
              <span className="font-mono text-primary">{parseFloat(order.swapEstimatedOutput).toFixed(6)} {outputLabel}</span>
            </div>
          )}
          {isDexSwap && order.swapFee && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Swap fee</span>
              <span className="font-mono text-muted-foreground">{parseFloat(order.swapFee).toFixed(6)} {outputLabel}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Status</span>
            <span className="font-mono pop-coral">Awaiting deposit</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Delay</span>
            <span className="font-mono">{formatDelay(order.delayMinutes)}</span>
          </div>
        </Card>

        <div className="flex gap-3 pt-2">
          <Link href={`/status?code=${order.sessionCode}`} className="flex-1">
            <button className="memphis-btn rounded-xl w-full py-3 text-sm" data-testid="button-track-order">
              Track Order
              <ArrowRight className="w-4 h-4 ml-1 inline" />
            </button>
          </Link>
          <Link href="/">
            <button className="memphis-btn-yellow rounded-xl px-6 py-3 text-sm" data-testid="button-return-home">
              Home
            </button>
          </Link>
        </div>
      </div>
    </motion.div>
  );
}

function StrategyGenerator({
  onApply,
}: {
  onApply: (strategy: {
    currency: string;
    amount: string;
    outputCurrency: string;
    delayMinutes: number;
    destinationCount: number;
  }) => void;
}) {
  const [goal, setGoal] = useState("");

  const generateStrategy = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/ai/mix-strategy", { goal });
      return await res.json();
    },
  });

  return (
    <Card className="p-4 memphis-card mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 pop-mint" />
        <span className="text-sm font-bold text-[var(--memphis-purple)] uppercase tracking-wider">AI Mixing Strategy</span>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Describe what you want to achieve and let AI configure your transaction.
      </p>
      <Textarea
        placeholder="e.g. I want to split 0.5 BTC across 3 wallets with maximum privacy"
        value={goal}
        onChange={(e) => setGoal(e.target.value)}
        className="text-sm mb-3 min-h-[60px]"
        data-testid="input-strategy-goal"
      />
      {!generateStrategy.data && (
        <div className="space-y-1">
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            disabled={!goal.trim() || generateStrategy.isPending}
            onClick={() => generateStrategy.mutate()}
            data-testid="button-generate-strategy"
          >
            {generateStrategy.isPending ? (
              <span className="flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin" />
                Generating strategy...
              </span>
            ) : (
              <>
                <Brain className="w-3 h-3 mr-1" />
                {generateStrategy.isError ? "Retry Strategy Generation" : "Generate Strategy"}
              </>
            )}
          </Button>
          {generateStrategy.isError && (
            <p className="text-xs text-destructive">Strategy generation failed. Please try again.</p>
          )}
        </div>
      )}
      {generateStrategy.data && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground" data-testid="text-strategy-explanation">
            {generateStrategy.data.explanation}
          </p>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-background/50 rounded p-2">
              <span className="text-muted-foreground">Currency: </span>
              <span className="font-mono font-semibold">{(generateStrategy.data.currency || "btc").toUpperCase()}</span>
            </div>
            <div className="bg-background/50 rounded p-2">
              <span className="text-muted-foreground">Amount: </span>
              <span className="font-mono font-semibold">{generateStrategy.data.amount}</span>
            </div>
            <div className="bg-background/50 rounded p-2">
              <span className="text-muted-foreground">Output: </span>
              <span className="font-mono font-semibold">{(generateStrategy.data.outputCurrency || "btc").toUpperCase()}</span>
            </div>
            <div className="bg-background/50 rounded p-2">
              <span className="text-muted-foreground">Delay: </span>
              <span className="font-mono font-semibold">{formatDelay(generateStrategy.data.delayMinutes)}</span>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() =>
              onApply({
                currency: generateStrategy.data.currency as string,
                amount: generateStrategy.data.amount,
                outputCurrency: generateStrategy.data.outputCurrency as string,
                delayMinutes: generateStrategy.data.delayMinutes,
                destinationCount: generateStrategy.data.destinationCount,
              })
            }
            data-testid="button-apply-strategy"
          >
            Apply this strategy
          </Button>
        </div>
      )}
    </Card>
  );
}

export default function MixPage() {
  const [step, setStep] = useState(1);
  const [currency, setCurrency] = useState("btc");
  const [outputCurrency, setOutputCurrency] = useState("btc");
  const [crossCurrency, setCrossCurrency] = useState(false);
  const [selectedToken, setSelectedToken] = useState<UniswapToken | null>(null);
  const [amount, setAmount] = useState("");
  const [addresses, setAddresses] = useState<string[]>([""]);
  const [delay, setDelay] = useState([30]);
  const [order, setOrder] = useState<MixOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const [referralCode, setReferralCode] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [referralValid, setReferralValid] = useState<{ code: string; discountPercent: string } | null>(null);
  const { toast } = useToast();
  const { address: walletAddress } = useWallet();
  const walletAutoFilled = useRef(false);

  useEffect(() => {
    if (
      step === 3 &&
      walletAddress &&
      CURRENCY_REGISTRY[outputCurrency]?.mockAddressPrefix === "0x" &&
      !walletAutoFilled.current &&
      addresses.length > 0 &&
      addresses[0].trim() === ""
    ) {
      const updated = [...addresses];
      updated[0] = walletAddress;
      setAddresses(updated);
      walletAutoFilled.current = true;
    }
  }, [step, walletAddress, outputCurrency]);

  useEffect(() => {
    if (step !== 3) {
      walletAutoFilled.current = false;
    }
  }, [step]);

  const { data: poolResponse } = useQuery<PoolResponse>({
    queryKey: ["/api/pool"],
    refetchInterval: 30000,
  });
  const pool: PoolStats | undefined = poolResponse;
  const xmrAvailable = poolResponse?._meta?.xmrAvailable ?? false;

  const parsedAmount = parseFloat(amount) || 0;
  const serviceFee = parsedAmount * FEE_RATE;
  const networkFee = NETWORK_FEES[currency];
  const amountReceived = Math.max(0, parsedAmount - serviceFee - networkFee);

  const isCross = crossCurrency && (outputCurrency !== currency || !!selectedToken);
  const isDexSwap = !!selectedToken;
  const outputPoolLiquidity = pool && pool[outputCurrency] ? parseFloat(pool[outputCurrency].totalStaked) : 0;
  const insufficientLiquidity = isCross && !isDexSwap && parsedAmount > 0 && amountReceived > outputPoolLiquidity;

  const checkReferral = async (code: string) => {
    if (!code.trim()) {
      setReferralValid(null);
      return;
    }
    try {
      const res = await fetch(`/api/referral/${code.toUpperCase()}`);
      if (res.ok) {
        const data = await res.json();
        setReferralValid(data);
        toast({ title: `Referral applied: ${data.discountPercent}% fee discount` });
      } else {
        setReferralValid(null);
        toast({ title: "Invalid referral code", variant: "destructive" });
      }
    } catch {
      setReferralValid(null);
    }
  };

  const createMix = useMutation({
    mutationFn: async () => {
      const validAddresses = addresses.filter((a) => a.trim().length > 0);
      const body: Record<string, unknown> = {
        currency,
        amount,
        destinationAddresses: validAddresses,
        delayMinutes: delay[0],
        outputCurrency: crossCurrency && !selectedToken ? outputCurrency : undefined,
      };
      if (selectedToken) {
        body.swapOutputToken = selectedToken.address;
      }
      if (referralValid) body.referralCode = referralValid.code;
      if (webhookUrl.trim()) body.webhookUrl = webhookUrl.trim();
      const res = await apiRequest("POST", "/api/mix", body);
      return (await res.json()) as MixOrder;
    },
    onSuccess: (data) => {
      setOrder(data);
      setStep(4);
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

  const addAddress = () => {
    if (addresses.length < 5) setAddresses([...addresses, ""]);
  };

  const removeAddress = (index: number) => {
    if (addresses.length > 1) setAddresses(addresses.filter((_, i) => i !== index));
  };

  const updateAddress = (index: number, value: string) => {
    const updated = [...addresses];
    updated[index] = value;
    setAddresses(updated);
  };

  const canProceedStep2 = parsedAmount >= MIN_AMOUNTS[currency] && !insufficientLiquidity;
  const canProceedStep3 = addresses.some((a) => a.trim().length >= 10);

  const applyStrategy = (strategy: {
    currency: string;
    amount: string;
    outputCurrency: string;
    delayMinutes: number;
    destinationCount: number;
  }) => {
    let safeCurrency = SUPPORTED_CURRENCIES.includes(strategy.currency) ? strategy.currency : "btc";
    let safeOutput = SUPPORTED_CURRENCIES.includes(strategy.outputCurrency) ? strategy.outputCurrency : safeCurrency;
    if (!xmrAvailable) {
      if (safeCurrency === "xmr") safeCurrency = "btc";
      if (safeOutput === "xmr") safeOutput = safeCurrency;
    }
    const safeAmount = Number(strategy.amount) > 0 ? strategy.amount : "0.01";
    const safeDelay = Math.max(0, Math.min(1440, Math.round(Number(strategy.delayMinutes) || 60)));
    const safeCount = Math.max(1, Math.min(5, Math.round(Number(strategy.destinationCount) || 3)));

    setCurrency(safeCurrency);
    setOutputCurrency(safeOutput);
    setCrossCurrency(safeCurrency !== safeOutput);
    setSelectedToken(null);
    setAmount(safeAmount);
    setDelay([safeDelay]);
    setAddresses(Array(safeCount).fill(""));
    setStep(2);
  };

  return (
    <Layout
      logoTestId="link-mix-logo"
      actions={
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-back-home">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Home
          </Button>
        </Link>
      }
    >
      <SEO
        title="Mix Cryptocurrency - Private Bitcoin Tumbler & Ethereum Mixer"
        description="Start a private crypto mixing transaction with DittoTumbler. Choose your currency, set a time delay, and receive clean coins at your destination addresses. Non-custodial Bitcoin tumbler with zero-knowledge privacy."
        canonical="/mix"
        keywords="mix cryptocurrency, Bitcoin tumbler, Ethereum mixer, crypto mixer, Bitcoin mixer, anonymous transfer, private Bitcoin transaction, coin tumbling"
      />
      <main className="pt-16 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          {step < 4 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                {[1, 2, 3].map((s) => {
                  const colors = ["bg-[var(--memphis-pink)]", "bg-[var(--memphis-mint)]", "bg-[var(--memphis-yellow)]"];
                  const textColors = ["text-white", "text-black", "text-black"];
                  return (
                    <div key={s} className="flex items-center gap-2 flex-1">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold shrink-0 transition-colors border-[3px] border-black dark:border-white/30 ${
                          s <= step ? `${colors[s-1]} ${textColors[s-1]}` : "bg-muted text-muted-foreground"
                        }`}
                        data-testid={`step-indicator-${s}`}
                      >
                        {s}
                      </div>
                      {s < 3 && (
                        <div className={`h-1 flex-1 rounded-full transition-colors border border-black/10 dark:border-white/10 ${s < step ? "bg-[var(--memphis-purple)]" : "bg-muted"}`} />
                      )}
                    </div>
                  );
                })}
              </div>
              <p className="text-sm text-muted-foreground font-bold uppercase tracking-wider">
                Step {step} of 3:{" "}
                {step === 1 ? "Choose currency" : step === 2 ? "Enter amount" : "Set destinations"}
              </p>
            </div>
          )}

          {step === 3 && (
            <Card className="p-4 mb-6">
              <button
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="flex items-center justify-between w-full text-sm font-medium"
                data-testid="button-toggle-advanced"
              >
                <span>Advanced Options</span>
                <ArrowRight className={`w-4 h-4 transition-transform ${showAdvanced ? "rotate-90" : ""}`} />
              </button>
              {showAdvanced && (
                <div className="mt-4 space-y-4">
                  <div>
                    <Label className="text-xs text-muted-foreground">Referral Code (optional)</Label>
                    <div className="flex gap-2 mt-1">
                      <Input
                        placeholder="e.g. A1B2C3D4"
                        value={referralCode}
                        onChange={(e) => {
                          setReferralCode(e.target.value.toUpperCase());
                          setReferralValid(null);
                        }}
                        className="font-mono text-sm"
                        data-testid="input-referral-code"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => checkReferral(referralCode)}
                        disabled={!referralCode.trim()}
                        data-testid="button-apply-referral"
                      >
                        Apply
                      </Button>
                    </div>
                    {referralValid && (
                      <p className="text-xs pop-mint mt-1" data-testid="text-referral-discount">
                        {referralValid.discountPercent}% fee discount applied
                      </p>
                    )}
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Webhook URL (optional)</Label>
                    <Input
                      placeholder="https://your-server.com/webhook"
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="text-sm mt-1"
                      data-testid="input-webhook-url"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      Receive a POST notification when your order status changes.
                    </p>
                  </div>
                </div>
              )}
            </Card>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <>
                <CurrencyStep
                  currency={currency}
                  setCurrency={setCurrency}
                  outputCurrency={outputCurrency}
                  setOutputCurrency={setOutputCurrency}
                  crossCurrency={crossCurrency}
                  setCrossCurrency={setCrossCurrency}
                  selectedToken={selectedToken}
                  setSelectedToken={setSelectedToken}
                  onNext={() => setStep(2)}
                  xmrAvailable={xmrAvailable}
                />
                <div className="mt-6">
                  <StrategyGenerator onApply={applyStrategy} />
                </div>
              </>
            )}
            {step === 2 && (
              <AmountStep
                currency={currency}
                amount={amount}
                setAmount={setAmount}
                delay={delay}
                setDelay={setDelay}
                parsedAmount={parsedAmount}
                serviceFee={serviceFee}
                networkFee={networkFee}
                amountReceived={amountReceived}
                canProceed={canProceedStep2}
                outputCurrency={outputCurrency}
                insufficientLiquidity={insufficientLiquidity}
                outputPoolLiquidity={outputPoolLiquidity}
                destinationCount={addresses.filter(a => a.trim()).length || 1}
                selectedToken={selectedToken}
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
              />
            )}
            {step === 3 && (
              <DestinationsStep
                currency={currency}
                outputCurrency={selectedToken ? selectedToken.symbol.toLowerCase() : outputCurrency}
                addresses={addresses}
                parsedAmount={parsedAmount}
                delay={delay}
                amountReceived={amountReceived}
                canProceed={canProceedStep3}
                isPending={createMix.isPending}
                walletAddress={walletAddress}
                selectedToken={selectedToken}
                onAddAddress={addAddress}
                onRemoveAddress={removeAddress}
                onUpdateAddress={updateAddress}
                onBack={() => setStep(2)}
                onSubmit={() => createMix.mutate()}
              />
            )}
            {step === 4 && order && (
              <ConfirmationStep
                order={order}
                currency={currency}
                outputCurrency={selectedToken ? selectedToken.symbol.toLowerCase() : outputCurrency}
                copied={copied}
                onCopy={handleCopy}
                selectedToken={selectedToken}
              />
            )}
          </AnimatePresence>
        </div>
      </main>
    </Layout>
  );
}
