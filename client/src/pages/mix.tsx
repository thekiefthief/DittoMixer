import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Shuffle, ArrowLeft, Plus, X, Copy, Check, ArrowRight, Clock, Shield, AlertTriangle } from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { ThemeToggle } from "@/components/theme-toggle";
import { motion, AnimatePresence } from "framer-motion";
import type { MixOrder } from "@shared/schema";

type Currency = "btc" | "eth";

const MIN_AMOUNTS: Record<Currency, number> = { btc: 0.001, eth: 0.01 };
const FEE_RATE = 0.015;
const NETWORK_FEES: Record<Currency, number> = { btc: 0.00005, eth: 0.002 };

export default function MixPage() {
  const [step, setStep] = useState(1);
  const [currency, setCurrency] = useState<Currency>("btc");
  const [amount, setAmount] = useState("");
  const [addresses, setAddresses] = useState<string[]>([""]);
  const [delay, setDelay] = useState([30]);
  const [order, setOrder] = useState<MixOrder | null>(null);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const [, navigate] = useLocation();

  const parsedAmount = parseFloat(amount) || 0;
  const serviceFee = parsedAmount * FEE_RATE;
  const networkFee = NETWORK_FEES[currency];
  const totalDeducted = serviceFee + networkFee;
  const amountReceived = Math.max(0, parsedAmount - totalDeducted);

  const createMix = useMutation({
    mutationFn: async () => {
      const validAddresses = addresses.filter((a) => a.trim().length > 0);
      const res = await apiRequest("POST", "/api/mix", {
        currency,
        amount,
        destinationAddresses: validAddresses,
        delayMinutes: delay[0],
      });
      return (await res.json()) as MixOrder;
    },
    onSuccess: (data) => {
      setOrder(data);
      setStep(4);
    },
    onError: (err: Error) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const addAddress = () => {
    if (addresses.length < 5) {
      setAddresses([...addresses, ""]);
    }
  };

  const removeAddress = (index: number) => {
    if (addresses.length > 1) {
      setAddresses(addresses.filter((_, i) => i !== index));
    }
  };

  const updateAddress = (index: number, value: string) => {
    const updated = [...addresses];
    updated[index] = value;
    setAddresses(updated);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const canProceedStep1 = currency !== null;
  const canProceedStep2 = parsedAmount >= MIN_AMOUNTS[currency];
  const canProceedStep3 = addresses.some((a) => a.trim().length >= 10);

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
            <div className="flex items-center gap-2 cursor-pointer" data-testid="link-mix-logo">
              <Shuffle className="w-5 h-5 text-primary" />
              <span className="font-bold text-lg tracking-tight">MixVault</span>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/">
              <Button variant="ghost" size="sm" data-testid="button-back-home">
                <ArrowLeft className="w-4 h-4 mr-1" />
                Home
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-14 pb-20">
        <div className="max-w-xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          {step < 4 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                {[1, 2, 3].map((s) => (
                  <div key={s} className="flex items-center gap-2 flex-1">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium shrink-0 transition-colors ${
                        s <= step
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                      data-testid={`step-indicator-${s}`}
                    >
                      {s}
                    </div>
                    {s < 3 && (
                      <div
                        className={`h-0.5 flex-1 rounded-full transition-colors ${
                          s < step ? "bg-primary" : "bg-muted"
                        }`}
                      />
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
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold mb-2">Select currency</h2>
                <p className="text-muted-foreground mb-6">Which cryptocurrency would you like to mix?</p>

                <div className="grid grid-cols-2 gap-4 mb-8">
                  <button
                    onClick={() => setCurrency("btc")}
                    className={`p-6 rounded-md border-2 transition-all text-left ${
                      currency === "btc"
                        ? "border-primary bg-primary/5"
                        : "border-border/50 bg-card/30"
                    }`}
                    data-testid="button-select-btc"
                  >
                    <SiBitcoin className="w-10 h-10 text-amber-500 mb-3" />
                    <p className="font-semibold text-lg">Bitcoin</p>
                    <p className="text-sm text-muted-foreground">BTC</p>
                  </button>
                  <button
                    onClick={() => setCurrency("eth")}
                    className={`p-6 rounded-md border-2 transition-all text-left ${
                      currency === "eth"
                        ? "border-primary bg-primary/5"
                        : "border-border/50 bg-card/30"
                    }`}
                    data-testid="button-select-eth"
                  >
                    <SiEthereum className="w-10 h-10 text-blue-400 mb-3" />
                    <p className="font-semibold text-lg">Ethereum</p>
                    <p className="text-sm text-muted-foreground">ETH</p>
                  </button>
                </div>

                <Button
                  className="w-full"
                  disabled={!canProceedStep1}
                  onClick={() => setStep(2)}
                  data-testid="button-step1-next"
                >
                  Continue
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold mb-2">Enter amount</h2>
                <p className="text-muted-foreground mb-6">
                  Minimum: {MIN_AMOUNTS[currency]} {currency.toUpperCase()}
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
                    <Card className="p-4 border-border/50 bg-card/50 space-y-3">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">Amount</span>
                        <span className="font-mono">{parsedAmount.toFixed(8)} {currency.toUpperCase()}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">Service fee (1.5%)</span>
                        <span className="font-mono text-muted-foreground">-{serviceFee.toFixed(8)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">Network fee</span>
                        <span className="font-mono text-muted-foreground">-{networkFee.toFixed(8)}</span>
                      </div>
                      <div className="border-t border-border pt-3 flex items-center justify-between gap-2">
                        <span className="font-medium">You receive</span>
                        <span className="font-mono font-bold text-primary">{amountReceived.toFixed(8)} {currency.toUpperCase()}</span>
                      </div>
                    </Card>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Label className="text-sm font-medium flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Time delay
                      </Label>
                      <span className="text-sm font-mono text-primary">{formatDelay(delay[0])}</span>
                    </div>
                    <Slider
                      value={delay}
                      onValueChange={setDelay}
                      min={0}
                      max={1440}
                      step={15}
                      data-testid="slider-delay"
                    />
                    <div className="flex items-center justify-between gap-2 mt-1.5 text-xs text-muted-foreground">
                      <span>Instant</span>
                      <span>24 hours</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Longer delays provide stronger anonymity by breaking temporal correlation.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(1)} data-testid="button-step2-back">
                    Back
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={!canProceedStep2}
                    onClick={() => setStep(3)}
                    data-testid="button-step2-next"
                  >
                    Continue
                    <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="text-2xl font-bold mb-2">Destination addresses</h2>
                <p className="text-muted-foreground mb-6">
                  Add up to 5 addresses. Funds will be split equally across all addresses.
                </p>

                <div className="space-y-3 mb-6">
                  {addresses.map((addr, i) => (
                    <div key={i} className="flex gap-2">
                      <Input
                        placeholder={`${currency.toUpperCase()} address ${i + 1}`}
                        value={addr}
                        onChange={(e) => updateAddress(i, e.target.value)}
                        className="font-mono text-sm"
                        data-testid={`input-address-${i}`}
                      />
                      {addresses.length > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeAddress(i)}
                          data-testid={`button-remove-address-${i}`}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}

                  {addresses.length < 5 && (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={addAddress}
                      data-testid="button-add-address"
                    >
                      <Plus className="w-3.5 h-3.5 mr-1" />
                      Add address
                    </Button>
                  )}
                </div>

                <Card className="p-4 border-border/50 bg-card/50 mb-6">
                  <h4 className="font-medium text-sm mb-3">Order summary</h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Currency</span>
                      <span className="font-mono">{currency.toUpperCase()}</span>
                    </div>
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
                      <span className="font-mono font-bold text-primary">{amountReceived.toFixed(8)} {currency.toUpperCase()}</span>
                    </div>
                  </div>
                </Card>

                <div className="flex items-start gap-2 p-3 rounded-md bg-amber-500/10 border border-amber-500/20 mb-6 text-sm">
                  <AlertTriangle className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" />
                  <p className="text-muted-foreground">
                    Double-check all destination addresses. Transactions cannot be reversed once initiated.
                  </p>
                </div>

                <div className="flex gap-3">
                  <Button variant="secondary" onClick={() => setStep(2)} data-testid="button-step3-back">
                    Back
                  </Button>
                  <Button
                    className="flex-1"
                    disabled={!canProceedStep3 || createMix.isPending}
                    onClick={() => createMix.mutate()}
                    data-testid="button-confirm-mix"
                  >
                    {createMix.isPending ? (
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
            )}

            {step === 4 && order && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4 }}
              >
                <div className="text-center mb-8">
                  <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                    <Check className="w-8 h-8 text-primary" />
                  </div>
                  <h2 className="text-2xl font-bold mb-2">Mix order created</h2>
                  <p className="text-muted-foreground">
                    Send your {currency.toUpperCase()} to the deposit address below
                  </p>
                </div>

                <div className="space-y-4">
                  <Card className="p-4 border-border/50 bg-card/50">
                    <Label className="text-xs text-muted-foreground mb-2 block">Session Code</Label>
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-lg font-bold text-primary flex-1" data-testid="text-session-code">
                        {order.sessionCode}
                      </code>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => copyToClipboard(order.sessionCode)}
                        data-testid="button-copy-session"
                      >
                        {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
                      </Button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Save this code to track your order. It will not be shown again.
                    </p>
                  </Card>

                  <Card className="p-4 border-border/50 bg-card/50">
                    <Label className="text-xs text-muted-foreground mb-2 block">Deposit Address</Label>
                    <div className="flex items-center gap-2">
                      <code className="font-mono text-sm break-all flex-1" data-testid="text-deposit-address">
                        {order.depositAddress}
                      </code>
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={() => copyToClipboard(order.depositAddress)}
                        data-testid="button-copy-deposit"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </Card>

                  <Card className="p-4 border-border/50 bg-card/50 space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Expected amount</span>
                      <span className="font-mono">{order.amount} {currency.toUpperCase()}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-muted-foreground">Status</span>
                      <span className="font-mono text-amber-500">Awaiting deposit</span>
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
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
