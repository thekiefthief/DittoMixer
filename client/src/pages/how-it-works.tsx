import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  Shield,
  Lock,
  Eye,
  EyeOff,
  Clock,
  Trash2,
  Wallet,
  Users,
  PiggyBank,
  Percent,
  ChevronRight,
  Route,
  Layers,
  Server,
  Ban,
  Fingerprint,
  ShieldCheck,
  CircleDollarSign,
  TrendingUp,
} from "lucide-react";
import { FEE_RATE, FEE_SPLIT } from "@shared/constants";
import { SEO } from "@/components/seo";
import { SUPPORTED_CURRENCIES, CURRENCY_REGISTRY } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";

function SectionTitle({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className={`w-2 h-10 rounded-full ${color}`} />
      <h2 className="text-2xl sm:text-3xl">{children}</h2>
    </div>
  );
}

function FlowStep({
  step,
  icon: Icon,
  title,
  description,
  color,
  isLast,
}: {
  step: number;
  icon: any;
  title: string;
  description: string;
  color: string;
  isLast?: boolean;
}) {
  return (
    <div className="relative">
      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center">
          <div
            className={`w-12 h-12 rounded-xl ${color} border-[3px] border-black dark:border-white/30 flex items-center justify-center shrink-0 shadow-[3px_3px_0_#000] dark:shadow-[3px_3px_0_rgba(255,255,255,0.1)]`}
          >
            <Icon className="w-5 h-5 text-black" />
          </div>
          {!isLast && (
            <div className="w-0.5 h-8 bg-black/20 dark:bg-white/20 mt-2" />
          )}
        </div>
        <div className="pt-1 pb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Step {step}
            </span>
          </div>
          <h3 className="text-lg font-bold mb-1">{title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
        </div>
      </div>
    </div>
  );
}

function PrivacyFeature({
  icon: Icon,
  title,
  description,
}: {
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-lg bg-[var(--memphis-purple)]/15 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-[var(--memphis-purple)]" />
      </div>
      <div>
        <h4 className="font-bold text-sm mb-0.5">{title}</h4>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </div>
  );
}

export default function HowItWorksPage() {
  const feePercent = (FEE_RATE * 100).toFixed(0);
  const splitPercent = (FEE_SPLIT * 100).toFixed(0);

  return (
    <Layout
      logoTestId="link-howitworks-logo"
      actions={
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-howitworks-back-home">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Home
          </Button>
        </Link>
      }
    >
      <SEO
        title="Under the Hood - How CryptoShaker Works"
        description="Full transparency on how CryptoShaker's cryptocurrency anonymizer works. See the anonymizing flow, fee breakdown, liquidity pool mechanics, privacy guarantees, and where every fee goes."
        canonical="/how-it-works"
        keywords="how crypto anonymizer works, cryptocurrency anonymizer explained, Bitcoin anonymizing process, crypto privacy technology, non-custodial anonymizer architecture"
      />
      <main className="pt-16 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">
          <div className="text-center mb-12">
            <div className="w-14 h-14 rounded-xl bg-[var(--memphis-purple)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]">
              <Layers className="w-7 h-7 text-white" />
            </div>
            <h1 className="text-3xl sm:text-4xl mb-3">Under the Hood</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Full transparency on how CryptoShaker works — from the moment you start anonymizing
              to where every fraction of every fee ends up.
            </p>
          </div>

          {/* ── ANONYMIZING FLOW ─────────────────────────────── */}
          <section className="mb-14">
            <SectionTitle color="bg-[var(--memphis-pink)]">How Anonymizing Works</SectionTitle>
            <Card className="memphis-card p-6 sm:p-8">
              <FlowStep
                step={1}
                icon={Wallet}
                title="Configure Your Order"
                description="Choose your input currency, amount, time delay, and up to 5 destination addresses. Optionally enable cross-currency output to receive a different coin than you deposit."
                color="bg-[var(--memphis-pink)]"
              />
              <FlowStep
                step={2}
                icon={CircleDollarSign}
                title="Deposit to a Unique Address"
                description="You receive a one-time deposit address and a private session code. Send your crypto to this address — it's used only for your order and never reused."
                color="bg-[var(--memphis-yellow)]"
              />
              <FlowStep
                step={3}
                icon={Clock}
                title="Time-Delayed Processing"
                description="Your transaction enters a configurable delay period (minutes to hours). This breaks the timing correlation between your deposit and the outgoing transactions, making chain analysis significantly harder."
                color="bg-[var(--memphis-mint)]"
              />
              <FlowStep
                step={4}
                icon={Route}
                title="Clean Funds from the Liquidity Pool"
                description="After the delay, fresh funds from the community liquidity pool are sent to your destination addresses. Your deposited coins enter the pool — there is no direct on-chain link between deposit and payout."
                color="bg-[var(--memphis-purple)]"
              />
              <FlowStep
                step={5}
                icon={Trash2}
                title="Auto-Purge in 72 Hours"
                description="All transaction records — session codes, addresses, amounts — are permanently deleted 72 hours after creation. Nothing persists."
                color="bg-[var(--memphis-coral)]"
                isLast
              />
            </Card>
          </section>

          {/* ── FEE BREAKDOWN ──────────────────────────── */}
          <section className="mb-14">
            <SectionTitle color="bg-[var(--memphis-yellow)]">Where Your Fees Go</SectionTitle>
            <Card className="memphis-card p-6 sm:p-8">
              <p className="text-sm text-muted-foreground mb-6">
                CryptoShaker charges a flat <span className="font-bold text-foreground">{feePercent}% service fee</span> on
                every transaction. Here's exactly how it's split:
              </p>

              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1 rounded-xl border-[3px] border-black dark:border-white/30 bg-[var(--memphis-mint)]/10 p-5 text-center">
                  <div className="w-12 h-12 rounded-full bg-[var(--memphis-mint)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-3">
                    <Users className="w-5 h-5 text-black" />
                  </div>
                  <p className="text-3xl font-bold mb-1">{splitPercent}%</p>
                  <p className="text-sm font-bold uppercase tracking-wider">Liquidity Providers</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Distributed proportionally to everyone who has deposited funds into the pool.
                    The more you contribute, the larger your share.
                  </p>
                </div>

                <div className="flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
                    <span className="text-xs font-bold">+</span>
                  </div>
                </div>

                <div className="flex-1 rounded-xl border-[3px] border-black dark:border-white/30 bg-[var(--memphis-purple)]/10 p-5 text-center">
                  <div className="w-12 h-12 rounded-full bg-[var(--memphis-purple)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-3">
                    <PiggyBank className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-3xl font-bold mb-1">{splitPercent}%</p>
                  <p className="text-sm font-bold uppercase tracking-wider">Platform Operations</p>
                  <p className="text-xs text-muted-foreground mt-2">
                    Covers infrastructure, development, and network fees.
                    Goes directly to the platform's public wallet.
                  </p>
                </div>
              </div>

              <div className="rounded-xl bg-muted/50 border border-border p-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-bold text-foreground">Example:</span> On a 1 BTC transaction, the {feePercent}% fee
                  is {FEE_RATE} BTC. Of that, {(FEE_RATE * FEE_SPLIT).toFixed(3)} BTC goes to liquidity providers
                  and {(FEE_RATE * FEE_SPLIT).toFixed(3)} BTC goes to platform operations.
                  You receive {(1 - FEE_RATE).toFixed(2)} BTC at your destination(s).
                </p>
              </div>
            </Card>
          </section>

          {/* ── LIQUIDITY POOLS ────────────────────────── */}
          <section className="mb-14">
            <SectionTitle color="bg-[var(--memphis-mint)]">The Liquidity Pool</SectionTitle>
            <Card className="memphis-card p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-6">
                <div>
                  <h3 className="font-bold mb-2 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[var(--memphis-mint)]" />
                    How It Works
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground">
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 mt-1 shrink-0 text-[var(--memphis-mint)]" />
                      <span>Anyone can deposit supported currencies into the pool</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 mt-1 shrink-0 text-[var(--memphis-mint)]" />
                      <span>Deposits fund the anonymizer — outgoing transactions draw from the pool</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 mt-1 shrink-0 text-[var(--memphis-mint)]" />
                      <span>Providers earn their proportional share of the {splitPercent}% provider fee on every transaction</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <ChevronRight className="w-3 h-3 mt-1 shrink-0 text-[var(--memphis-mint)]" />
                      <span>Withdraw your deposit + accumulated rewards at any time using your session code</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-bold mb-2 flex items-center gap-2">
                    <Percent className="w-4 h-4 text-[var(--memphis-yellow)]" />
                    Supported Currencies
                  </h3>
                  <div className="grid grid-cols-3 gap-2">
                    {SUPPORTED_CURRENCIES.map((key) => {
                      const config = CURRENCY_REGISTRY[key];
                      return (
                        <div
                          key={key}
                          className="flex items-center gap-2 rounded-lg border border-border p-2"
                          data-testid={`currency-supported-${key}`}
                        >
                          <CurrencyIcon currency={key} className="w-5 h-5" />
                          <span className="text-xs font-bold uppercase">{config.symbol}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-muted/50 border border-border p-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  <span className="font-bold text-foreground">No lock-ups.</span> Unlike DeFi staking protocols,
                  CryptoShaker has no lock-up periods, no slashing, and no impermanent loss. Your deposit
                  is always withdrawable at face value plus earned rewards.
                </p>
              </div>
            </Card>
          </section>

          {/* ── PRIVACY GUARANTEES ─────────────────────── */}
          <section className="mb-14">
            <SectionTitle color="bg-[var(--memphis-purple)]">Privacy Guarantees</SectionTitle>
            <Card className="memphis-card p-6 sm:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <PrivacyFeature
                  icon={EyeOff}
                  title="Zero-Knowledge Architecture"
                  description="No IP logging, no browser fingerprinting, no personal data collection. We can't identify you because we never collect identifying information."
                />
                <PrivacyFeature
                  icon={Trash2}
                  title="72-Hour Auto-Purge"
                  description="All order data — session codes, addresses, amounts, timestamps — is permanently deleted 72 hours after creation. No backups, no archives."
                />
                <PrivacyFeature
                  icon={Ban}
                  title="No Accounts Required"
                  description="No sign-ups, no emails, no KYC. Your session code is the only identifier, and it's generated randomly for each transaction."
                />
                <PrivacyFeature
                  icon={Clock}
                  title="Time-Delayed Transfers"
                  description="Configurable delays break timing analysis. AI-powered delay optimization recommends the best window for maximum anonymity."
                />
                <PrivacyFeature
                  icon={Route}
                  title="Pool-Based Anonymizing"
                  description="Your deposit enters a shared liquidity pool. Outgoing funds come from the pool, not your deposit — breaking the on-chain transaction graph."
                />
                <PrivacyFeature
                  icon={Fingerprint}
                  title="No Cross-Session Linking"
                  description="Each transaction is completely independent. There's no way to correlate two sessions from the same user — because we don't track users."
                />
              </div>
            </Card>
          </section>

          {/* ── TRANSPARENCY ───────────────────────────── */}
          <section className="mb-14">
            <SectionTitle color="bg-[var(--memphis-coral)]">Transparency Commitments</SectionTitle>
            <Card className="memphis-card p-6 sm:p-8">
              <div className="space-y-4">
                <div className="flex items-start gap-4 p-4 rounded-xl border border-border">
                  <div className="w-10 h-10 rounded-lg bg-[var(--memphis-coral)]/15 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-[var(--memphis-coral)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm mb-1">Open Fee Structure</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      The {feePercent}% fee is hardcoded and visible in the source. No hidden fees, no variable pricing,
                      no premium tiers. Every user pays the same rate. Referral codes can reduce the fee — the discount
                      comes from the platform's share, not the provider's.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl border border-border">
                  <div className="w-10 h-10 rounded-lg bg-[var(--memphis-coral)]/15 flex items-center justify-center shrink-0">
                    <Eye className="w-5 h-5 text-[var(--memphis-coral)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm mb-1">Public Pool Data</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Pool sizes, provider counts, reward balances, and estimated APY are all publicly
                      queryable via the API. No information is gated behind authentication.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl border border-border">
                  <div className="w-10 h-10 rounded-lg bg-[var(--memphis-coral)]/15 flex items-center justify-center shrink-0">
                    <Server className="w-5 h-5 text-[var(--memphis-coral)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm mb-1">Verifiable Fund Flow</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Platform operation fees go to publicly known wallet addresses. Liquidity provider
                      rewards are calculated on-chain proportionally — no discretionary allocation.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-4 p-4 rounded-xl border border-border">
                  <div className="w-10 h-10 rounded-lg bg-[var(--memphis-coral)]/15 flex items-center justify-center shrink-0">
                    <Lock className="w-5 h-5 text-[var(--memphis-coral)]" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm mb-1">Non-Custodial Design</h4>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      CryptoShaker never holds your funds in a centralized wallet. Deposits go directly into the
                      liquidity pool, and payouts come directly from the pool. There is no intermediary balance.
                    </p>
                  </div>
                </div>
              </div>
            </Card>
          </section>

          {/* ── CTA ────────────────────────────────────── */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/mix">
              <button className="memphis-btn rounded-xl px-8 py-4 text-sm flex items-center gap-2" data-testid="button-hood-start-mix">
                Start Anonymizing <ChevronRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href="/stake">
              <button className="memphis-btn-mint rounded-xl px-8 py-4 text-sm flex items-center gap-2" data-testid="button-hood-earn">
                Earn Rewards <TrendingUp className="w-4 h-4" />
              </button>
            </Link>
          </div>
        </div>
      </main>
    </Layout>
  );
}
