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
import { ArrowLeft, Plus, X, Copy, Check, ArrowRight, Clock, Shield, AlertTriangle, ArrowLeftRight, Brain, Loader2, Sparkles, ShieldAlert, ShieldCheck, ShieldQuestion, Wallet } from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { Layout } from "@/components/layout";
import { formatDelay, copyToClipboard } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import type { MixOrder } from "@shared/schema";
import { FEE_RATE, NETWORK_FEES, MIN_AMOUNTS } from "@shared/constants";
import { useWallet } from "@/hooks/use-wallet";

type PoolStats = {
  btc: { totalStaked: string; totalRewards: string; providers: number };
  eth: { totalStaked: string; totalRewards: string; providers: number };
};

type Currency = "btc" | "eth";

const stepTransition = {
  initial: { opacity: 0, x: 20 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -20 },
  transition: { duration: 0.2 },
};

function CurrencyStep({
  currency,
  setCurrency,
  outputCurrency,
  setOutputCurrency,
  crossCurrency,
  setCrossCurrency,
  onNext,
}: {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  outputCurrency: Currency;
  setOutputCurrency: (c: Currency) => void;
  crossCurrency: boolean;
  setCrossCurrency: (v: boolean) => void;
  onNext: () => void;
}) {
  return (
    <motion.div key="step1" {...stepTransition}>
      <h2 className="text-2xl font-bold mb-2">Select currency</h2>
      <p className="text-muted-foreground mb-6">Which cryptocurrency would you like to mix?</p>

      <div className="grid grid-cols-2 gap-4 mb-6">
        <button
          onClick={() => {
            setCurrency("btc");
            if (crossCurrency) {
              setOutputCurrency("eth");
            } else {
              setOutputCurrency("btc");
            }
          }}
          className={`p-6 rounded-sm border-2 transition-all text-left retro-card ${
            currency === "btc" ? "border-primary bg-primary/5" : "border-border bg-card/50"
          }`}
          data-testid="button-select-btc"
        >
          <SiBitcoin className="w-10 h-10 retro-orange-accent mb-3" />
          <p className="font-semibold text-lg">Bitcoin</p>
          <p className="text-sm text-muted-foreground">BTC</p>
        </button>
        <button
          onClick={() => {
            setCurrency("eth");
            if (crossCurrency) {
              setOutputCurrency("btc");
            } else {
              setOutputCurrency("eth");
            }
          }}
          className={`p-6 rounded-sm border-2 transition-all text-left retro-card ${
            currency === "eth" ? "border-primary bg-primary/5" : "border-border bg-card/50"
          }`}
          data-testid="button-select-eth"
        >
          <SiEthereum className="w-10 h-10 text-primary mb-3" />
          <p className="font-semibold text-lg">Ethereum</p>
          <p className="text-sm text-muted-foreground">ETH</p>
        </button>
      </div>

      <Card className="p-4 mb-6">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 retro-turquoise-accent" />
            <span className="text-sm font-medium">Cross-currency mixing</span>
          </div>
          <button
            onClick={() => {
              const next = !crossCurrency;
              setCrossCurrency(next);
              if (next) {
                setOutputCurrency(currency === "btc" ? "eth" : "btc");
              } else {
                setOutputCurrency(currency);
              }
            }}
            className={`relative w-11 h-6 rounded-sm transition-colors border-2 border-border ${
              crossCurrency ? "bg-primary" : "bg-muted"
            }`}
            data-testid="toggle-cross-currency"
          >
            <span
              className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-sm bg-white border border-border transition-transform ${
                crossCurrency ? "translate-x-5" : ""
              }`}
            />
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-2">
          {crossCurrency
            ? `Deposit ${currency.toUpperCase()}, receive ${outputCurrency.toUpperCase()} at your destination addresses.`
            : "Receive the same currency you deposit. Enable to receive a different currency."}
        </p>
        {crossCurrency && (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Receive as:</span>
            <div className="flex gap-2">
              {(["btc", "eth"] as Currency[]).filter(c => c !== currency).map(c => (
                <button
                  key={c}
                  onClick={() => setOutputCurrency(c)}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-sm text-xs font-medium transition-all border-2 ${
                    outputCurrency === c ? "bg-primary/10 border-primary text-primary" : "bg-muted border-border text-muted-foreground"
                  }`}
                  data-testid={`button-output-${c}`}
                >
                  {c === "btc" ? <SiBitcoin className="w-3.5 h-3.5 retro-orange-accent" /> : <SiEthereum className="w-3.5 h-3.5 text-primary" />}
                  {c.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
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
  currency: Currency;
  amount: string;
  destinationCount: number;
  outputCurrency: Currency;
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
    <Card className="p-3 border-2 border-primary/30 bg-primary/5">
      <div className="flex items-center gap-2 mb-2">
        <Brain className="w-4 h-4 retro-turquoise-accent" />
        <span className="text-xs font-semibold font-mono uppercase tracking-wider text-primary">AI Delay Optimizer</span>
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
          Analyzing your mix parameters...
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
  onBack,
  onNext,
}: {
  currency: Currency;
  amount: string;
  setAmount: (v: string) => void;
  delay: number[];
  setDelay: (v: number[]) => void;
  parsedAmount: number;
  serviceFee: number;
  networkFee: number;
  amountReceived: number;
  canProceed: boolean;
  outputCurrency: Currency;
  insufficientLiquidity: boolean;
  outputPoolLiquidity: number;
  destinationCount: number;
  onBack: () => void;
  onNext: () => void;
}) {
  const isCross = currency !== outputCurrency;
  return (
    <motion.div key="step2" {...stepTransition}>
      <h2 className="text-2xl font-bold mb-2">Enter amount</h2>
      <p className="text-muted-foreground mb-6">
        Minimum: {MIN_AMOUNTS[currency]} {currency.toUpperCase()}
        {isCross && <span className="text-primary"> (receiving {outputCurrency.toUpperCase()})</span>}
      </p>

      <div className="space-y-6 mb-8">
        <div>
          <Label htmlFor="amount" className="text-sm font-medium mb-2 block">
            Amount ({currency.toUpperCase()})
          </Label>
          <Input
            id="amount"
            type="number"
            placeholder={`e.g. ${currency === "btc" ? "0.1" : "1.5"}`}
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
            <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
              <span className="font-medium">You receive</span>
              <span className="font-mono font-bold text-primary">
                {amountReceived.toFixed(8)} {isCross ? `${outputCurrency.toUpperCase()} equiv.` : currency.toUpperCase()}
              </span>
            </div>
          </Card>
        )}

        {insufficientLiquidity && (
          <div className="flex items-start gap-2 p-3 rounded-sm bg-destructive/10 border-2 border-destructive/20 text-sm" data-testid="warning-insufficient-liquidity">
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
  if (risk === "low") return <ShieldCheck className="w-4 h-4 retro-turquoise-accent shrink-0" />;
  if (risk === "medium") return <ShieldQuestion className="w-4 h-4 retro-orange-accent shrink-0" />;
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
  onAddAddress,
  onRemoveAddress,
  onUpdateAddress,
  onBack,
  onSubmit,
}: {
  currency: Currency;
  outputCurrency: Currency;
  addresses: string[];
  parsedAmount: number;
  delay: number[];
  amountReceived: number;
  canProceed: boolean;
  isPending: boolean;
  walletAddress: string | null;
  onAddAddress: () => void;
  onRemoveAddress: (i: number) => void;
  onUpdateAddress: (i: number, v: string) => void;
  onBack: () => void;
  onSubmit: () => void;
}) {
  const isCross = currency !== outputCurrency;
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
        Add up to 5 {outputCurrency.toUpperCase()} addresses. Funds will be split equally.
        {isCross && <span className="text-primary"> (cross-currency: {currency.toUpperCase()} → {outputCurrency.toUpperCase()})</span>}
      </p>

      {walletAddress && outputCurrency === "eth" && (
        <Card className="p-3 border-2 border-primary/30 bg-primary/5 mb-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-4 h-4 retro-turquoise-accent shrink-0" />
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
                <p className={`text-xs mt-1 ml-1 ${addrRisk.risk === "low" ? "retro-turquoise-accent" : addrRisk.risk === "medium" ? "retro-orange-accent" : "text-destructive"}`} data-testid={`text-risk-${i}`}>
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
        <Card className="p-3 border-2 border-primary/30 bg-primary/5 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <Brain className="w-4 h-4 retro-turquoise-accent" />
            <span className="text-xs font-semibold font-mono uppercase tracking-wider text-primary">AI Risk Analysis</span>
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
        <h4 className="font-medium text-sm mb-3 font-mono uppercase tracking-wider">Order summary</h4>
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Deposit Currency</span>
            <span className="font-mono">{currency.toUpperCase()}</span>
          </div>
          {isCross && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Receive Currency</span>
              <span className="font-mono text-primary">{outputCurrency.toUpperCase()}</span>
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
            <span className="font-medium">You receive</span>
            <span className="font-mono font-bold text-primary">
              {amountReceived.toFixed(8)} {isCross ? `${outputCurrency.toUpperCase()} equiv.` : currency.toUpperCase()}
            </span>
          </div>
        </div>
      </Card>

      <div className="flex items-start gap-2 p-3 rounded-sm bg-[hsl(var(--retro-orange)/0.10)] border-2 border-[hsl(var(--retro-orange)/0.30)] mb-6 text-sm">
        <AlertTriangle className="w-4 h-4 retro-orange-accent mt-0.5 shrink-0" />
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
              Confirm & Create Mix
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
}: {
  order: MixOrder;
  currency: Currency;
  outputCurrency: Currency;
  copied: boolean;
  onCopy: (text: string) => void;
}) {
  const isCross = currency !== outputCurrency;
  return (
    <motion.div
      key="step4"
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <div className="text-center mb-8">
        <div className="w-16 h-16 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center mx-auto mb-4">
          <Check className="w-8 h-8 text-primary" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Mix order created</h2>
        <p className="text-muted-foreground">
          Send your {currency.toUpperCase()} to the deposit address below
          {isCross && <span className="text-primary"> — you will receive {outputCurrency.toUpperCase()}</span>}
        </p>
      </div>

      <div className="space-y-4">
        <Card className="p-4">
          <Label className="text-xs text-muted-foreground mb-2 block font-mono uppercase tracking-wider">Session Code</Label>
          <div className="flex items-center gap-2">
            <code className="font-mono text-lg font-bold text-primary flex-1" data-testid="text-session-code">
              {order.sessionCode}
            </code>
            <Button size="icon" variant="ghost" onClick={() => onCopy(order.sessionCode)} data-testid="button-copy-session">
              {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            Save this code to track your order. It will not be shown again.
          </p>
        </Card>

        <Card className="p-4">
          <Label className="text-xs text-muted-foreground mb-2 block font-mono uppercase tracking-wider">Deposit Address</Label>
          <div className="flex items-center gap-2">
            <code className="font-mono text-sm break-all flex-1" data-testid="text-deposit-address">
              {order.depositAddress}
            </code>
            <Button size="icon" variant="ghost" onClick={() => onCopy(order.depositAddress)} data-testid="button-copy-deposit">
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </Card>

        <Card className="p-4 space-y-2 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Expected amount</span>
            <span className="font-mono">{order.amount} {currency.toUpperCase()}</span>
          </div>
          {isCross && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-muted-foreground">Output currency</span>
              <span className="font-mono text-primary">{outputCurrency.toUpperCase()}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Status</span>
            <span className="font-mono retro-orange-accent">Awaiting deposit</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground">Delay</span>
            <span className="font-mono">{formatDelay(order.delayMinutes)}</span>
          </div>
        </Card>

        <div className="flex gap-3 pt-2">
          <Link href={`/status?code=${order.sessionCode}`} className="flex-1">
            <Button className="w-full" data-testid="button-track-order">
              Track Order
              <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
          <Link href="/">
            <Button variant="secondary" data-testid="button-return-home">
              Home
            </Button>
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
    currency: Currency;
    amount: string;
    outputCurrency: Currency;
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
    <Card className="p-4 border-2 border-primary/30 bg-primary/5 mb-6">
      <div className="flex items-center gap-2 mb-3">
        <Sparkles className="w-4 h-4 retro-turquoise-accent" />
        <span className="text-sm font-semibold font-mono uppercase tracking-wider text-primary">AI Mix Strategy</span>
      </div>
      <p className="text-xs text-muted-foreground mb-3">
        Describe what you want to achieve and let AI configure your mix.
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
                currency: generateStrategy.data.currency as Currency,
                amount: generateStrategy.data.amount,
                outputCurrency: generateStrategy.data.outputCurrency as Currency,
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
  const [currency, setCurrency] = useState<Currency>("btc");
  const [outputCurrency, setOutputCurrency] = useState<Currency>("btc");
  const [crossCurrency, setCrossCurrency] = useState(false);
  const [amount, setAmount] = useState("");
  const [addresses, setAddresses] = useState<string[]>([""]);
  const [delay, setDelay] = useState([30]);
  const [order, setOrder] = useState<MixOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { address: walletAddress } = useWallet();
  const walletAutoFilled = useRef(false);

  useEffect(() => {
    if (
      step === 3 &&
      walletAddress &&
      outputCurrency === "eth" &&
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

  const { data: pool } = useQuery<PoolStats>({
    queryKey: ["/api/pool"],
    refetchInterval: 30000,
  });

  const parsedAmount = parseFloat(amount) || 0;
  const serviceFee = parsedAmount * FEE_RATE;
  const networkFee = NETWORK_FEES[currency];
  const amountReceived = Math.max(0, parsedAmount - serviceFee - networkFee);

  const isCross = crossCurrency && outputCurrency !== currency;
  const outputPoolLiquidity = pool ? parseFloat(pool[outputCurrency].totalStaked) : 0;
  const insufficientLiquidity = isCross && parsedAmount > 0 && amountReceived > outputPoolLiquidity;

  const createMix = useMutation({
    mutationFn: async () => {
      const validAddresses = addresses.filter((a) => a.trim().length > 0);
      const res = await apiRequest("POST", "/api/mix", {
        currency,
        amount,
        destinationAddresses: validAddresses,
        delayMinutes: delay[0],
        outputCurrency: crossCurrency ? outputCurrency : undefined,
      });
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
    const validCurrencies: Currency[] = ["btc", "eth"];
    const safeCurrency = validCurrencies.includes(strategy.currency as Currency) ? (strategy.currency as Currency) : "btc";
    const safeOutput = validCurrencies.includes(strategy.outputCurrency as Currency) ? (strategy.outputCurrency as Currency) : safeCurrency;
    const safeAmount = Number(strategy.amount) > 0 ? strategy.amount : "0.01";
    const safeDelay = Math.max(0, Math.min(1440, Math.round(Number(strategy.delayMinutes) || 60)));
    const safeCount = Math.max(1, Math.min(5, Math.round(Number(strategy.destinationCount) || 3)));

    setCurrency(safeCurrency);
    setOutputCurrency(safeOutput);
    setCrossCurrency(safeCurrency !== safeOutput);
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
      <main className="pt-14 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          {step < 4 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-2 flex-1">
                    <div
                      className={`w-8 h-8 rounded-sm flex items-center justify-center text-sm font-mono font-bold shrink-0 transition-colors border-2 ${
                        s <= step ? "bg-primary text-primary-foreground border-primary" : "bg-muted text-muted-foreground border-border"
                      }`}
                      data-testid={`step-indicator-${s}`}
                    >
                      {s}
                    </div>
                    {s < 3 && (
                      <div className={`h-0.5 flex-1 rounded-sm transition-colors ${s < step ? "bg-primary" : "bg-muted"}`} />
                    )}
                  </div>
                ))}
              </div>
              <p className="text-sm text-muted-foreground">
                Step {step} of 3:{" "}
                {step === 1 ? "Choose currency" : step === 2 ? "Enter amount" : "Set destinations"}
              </p>
            </div>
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
                  onNext={() => setStep(2)}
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
                onBack={() => setStep(1)}
                onNext={() => setStep(3)}
              />
            )}
            {step === 3 && (
              <DestinationsStep
                currency={currency}
                outputCurrency={outputCurrency}
                addresses={addresses}
                parsedAmount={parsedAmount}
                delay={delay}
                amountReceived={amountReceived}
                canProceed={canProceedStep3}
                isPending={createMix.isPending}
                walletAddress={walletAddress}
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
                outputCurrency={outputCurrency}
                copied={copied}
                onCopy={handleCopy}
              />
            )}
          </AnimatePresence>
        </div>
      </main>
    </Layout>
  );
}
