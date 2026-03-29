import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Zap, Clock, ArrowRight, Lock, Eye, ChevronRight, Route, TrendingUp, Wallet, FileText, HelpCircle, Coins } from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { CoinShakerLogo } from "@/components/logo";
import { FEE_RATE, FEE_SPLIT } from "@shared/constants";

type PoolStats = {
  btc: { totalStaked: string; totalRewards: string; providers: number };
  eth: { totalStaked: string; totalRewards: string; providers: number };
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.35, ease: "easeOut" },
  }),
};

const faqItems = [
  {
    question: "What is a non-custodial crypto tumbler?",
    answer:
      "A non-custodial crypto tumbler breaks the on-chain link between your source and destination wallets without ever taking custody of your funds. CryptoShaker uses a community-funded liquidity pool so your deposit is swapped with clean funds — your crypto is never held by a centralized party.",
  },
  {
    question: "How does CryptoShaker protect my privacy?",
    answer:
      "CryptoShaker uses multi-hop routing, time-delayed transfers, and a zero-knowledge architecture. We never store IP addresses, browser fingerprints, or personally identifiable information. All transaction data is automatically purged 72 hours after creation.",
  },
  {
    question: "Which cryptocurrencies does CryptoShaker support?",
    answer:
      "CryptoShaker currently supports Bitcoin (BTC) and Ethereum (ETH). You can mix within the same currency or convert between BTC and ETH during the tumbling process.",
  },
  {
    question: "What are the fees for using CryptoShaker?",
    answer:
      "CryptoShaker charges a flat 1.5% fee per mix transaction, plus applicable network gas fees. Half of the fee goes to community liquidity providers, and half covers operational costs. Minimum amounts are 0.001 BTC and 0.01 ETH.",
  },
  {
    question: "Do I need to create an account to use CryptoShaker?",
    answer:
      "No. CryptoShaker is fully session-based — no accounts, no emails, no personal data. You receive a one-time session code to track your mix order, which expires after the transaction is complete.",
  },
];

export default function Home() {
  const { data: pool } = useQuery<PoolStats>({
    queryKey: ["/api/pool"],
    refetchInterval: 30000,
  });

  return (
    <Layout
      logoTestId="link-home-logo"
      actions={
        <Link href="/mix">
          <Button size="sm" data-testid="button-nav-start-mix" className="retro-orange-btn rounded-full px-5">
            Start Mixing
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      }
    >
      <main className="pt-14">
        <article>
          <section aria-label="Hero — privacy-first cryptocurrency mixer" className="relative py-24 sm:py-36 px-4 sm:px-6 overflow-hidden">
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <div className="absolute top-20 left-[10%] w-32 h-32 rounded-full bg-[hsl(var(--pop-pink)/0.08)] blur-2xl" />
              <div className="absolute top-40 right-[15%] w-40 h-40 rounded-full bg-[hsl(var(--primary)/0.06)] blur-3xl" />
              <div className="absolute bottom-20 left-[30%] w-48 h-48 rounded-full bg-[hsl(var(--pop-mint)/0.06)] blur-3xl" />
              <div className="absolute top-16 right-[8%] w-4 h-4 rounded-full bg-[hsl(var(--pop-yellow))]" />
              <div className="absolute bottom-32 left-[8%] w-3 h-3 bg-[hsl(var(--pop-pink))] rotate-45" />
              <div className="absolute top-1/3 left-[5%] w-6 h-6 border-2 border-[hsl(var(--primary)/0.2)] rotate-12" />
              <div className="absolute bottom-1/4 right-[10%] w-5 h-5 border-2 border-[hsl(var(--pop-pink)/0.2)] rounded-full" />
            </div>

            <div className="max-w-4xl mx-auto text-center relative">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={0}
                className="flex flex-col items-center mb-8"
              >
                <CoinShakerLogo className="w-16 h-16 sm:w-20 sm:h-20 mb-5" />
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/8 border border-primary/20 text-primary text-sm font-medium">
                  <Lock className="w-3.5 h-3.5" />
                  Zero-knowledge privacy protocol
                </div>
              </motion.div>

              <motion.h1
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={1}
                className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6"
              >
                Privacy-first crypto mixing
                <br />
                <span className="gradient-text">for Bitcoin, Ethereum & beyond.</span>
              </motion.h1>

              <motion.p
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={2}
                className="text-muted-foreground text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
              >
                CryptoShaker severs the on-chain link between your source and destination wallets
                using time-delayed, multi-hop transfers through our community-funded liquidity pool —
                zero logs, zero knowledge, total privacy.
              </motion.p>

              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={3}
                className="flex flex-col items-center gap-4"
              >
                <div className="flex items-center justify-center gap-3 flex-wrap">
                  <Link href="/mix">
                    <Button size="lg" className="text-base px-8 retro-orange-btn rounded-full" data-testid="button-hero-start">
                      Start a Mix
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                  <Link href="/stake">
                    <Button size="lg" variant="secondary" className="text-base px-8 rounded-full" data-testid="button-hero-stake">
                      Earn Rewards
                      <TrendingUp className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
                <a href="/cryptoshaker-whitepaper.pdf" download="cryptoshaker-whitepaper.pdf">
                  <Button size="lg" variant="ghost" className="text-base px-8" data-testid="button-hero-whitepaper">
                    Read the Whitepaper
                    <FileText className="w-4 h-4 ml-1" />
                  </Button>
                </a>
              </motion.div>

              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={4}
                className="flex items-center justify-center gap-6 mt-14 flex-wrap"
              >
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <SiBitcoin className="w-5 h-5 pop-coral" />
                  Bitcoin
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <SiEthereum className="w-5 h-5 text-primary" />
                  Ethereum
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Coins className="w-4 h-4 pop-mint" />
                  ERC-20 & Altcoins
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 pop-pink" />
                  No logs kept
                </div>
              </motion.div>
            </div>
          </section>

          <section aria-label="How the crypto tumbler works" className="py-20 sm:py-28 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">How it works</h2>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Three simple steps to anonymize your crypto transactions
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  {
                    step: "01",
                    icon: Zap,
                    title: "Configure",
                    desc: "Choose your input currency, set the amount, and provide up to 5 destination addresses. Optionally receive a different currency.",
                    color: "pop-pink",
                    bgColor: "bg-[hsl(var(--pop-pink)/0.08)]",
                    borderColor: "border-[hsl(var(--pop-pink)/0.2)]",
                  },
                  {
                    step: "02",
                    icon: Clock,
                    title: "Deposit",
                    desc: "Send your crypto to the unique deposit address we generate. Set a custom time delay for extra anonymity.",
                    color: "text-primary",
                    bgColor: "bg-primary/8",
                    borderColor: "border-primary/20",
                  },
                  {
                    step: "03",
                    icon: Shield,
                    title: "Receive",
                    desc: "Clean funds from our community liquidity pool are distributed to your destination wallets after the delay period.",
                    color: "pop-mint",
                    bgColor: "bg-[hsl(var(--pop-mint)/0.08)]",
                    borderColor: "border-[hsl(var(--pop-mint)/0.2)]",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={item.step}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className="p-7 h-full border border-border hover:border-primary/30 transition-colors" data-testid={`card-step-${item.step}`}>
                      <div className="flex items-center gap-3 mb-5">
                        <div className={`w-11 h-11 rounded-xl ${item.bgColor} border ${item.borderColor} flex items-center justify-center`}>
                          <item.icon className={`w-5 h-5 ${item.color}`} />
                        </div>
                        <span className="text-xs font-medium text-muted-foreground tracking-wider uppercase">
                          Step {item.step}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          <section aria-label="Earn rewards by providing liquidity" className="py-20 sm:py-28 px-4 sm:px-6 bg-muted/30">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Provide Liquidity, Earn Rewards</h2>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Deposit BTC or ETH into our liquidity pool. Earn {(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of every
                  mix transaction, distributed proportionally to your share.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-12">
                {[
                  {
                    icon: Wallet,
                    title: "Deposit",
                    desc: "Add BTC or ETH to the pool and receive a session code to track your stake.",
                    color: "text-primary",
                    bgColor: "bg-primary/8",
                  },
                  {
                    icon: TrendingUp,
                    title: "Earn Fees",
                    desc: `${(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of each mix fee is split among providers proportional to their pool share.`,
                    color: "pop-coral",
                    bgColor: "bg-[hsl(var(--pop-coral)/0.08)]",
                  },
                  {
                    icon: ArrowRight,
                    title: "Withdraw Anytime",
                    desc: "Pull out your staked amount plus accumulated rewards whenever you want.",
                    color: "pop-mint",
                    bgColor: "bg-[hsl(var(--pop-mint)/0.08)]",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className="p-7 h-full border border-border" data-testid={`card-earn-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className={`w-11 h-11 rounded-xl ${item.bgColor} flex items-center justify-center mb-5`}>
                        <item.icon className={`w-5 h-5 ${item.color}`} />
                      </div>
                      <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </Card>
                  </motion.div>
                ))}
              </div>

              {pool && (
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-50px" }}
                  variants={fadeUp}
                  custom={0}
                >
                  <Card className="p-8 border border-border" data-testid="card-pool-stats">
                    <h3 className="text-xl font-bold mb-6 text-center">Live Pool Stats</h3>
                    <div className="grid grid-cols-2 gap-8">
                      <div className="text-center">
                        <SiBitcoin className="w-10 h-10 pop-coral mx-auto mb-3" />
                        <p className="text-3xl font-bold font-mono" data-testid="text-home-btc-staked">
                          {parseFloat(pool.btc.totalStaked).toFixed(4)}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">BTC Staked</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {pool.btc.providers} provider{pool.btc.providers !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="text-center">
                        <SiEthereum className="w-10 h-10 text-primary mx-auto mb-3" />
                        <p className="text-3xl font-bold font-mono" data-testid="text-home-eth-staked">
                          {parseFloat(pool.eth.totalStaked).toFixed(4)}
                        </p>
                        <p className="text-sm text-muted-foreground mt-1">ETH Staked</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {pool.eth.providers} provider{pool.eth.providers !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}

              <div className="text-center mt-10">
                <Link href="/stake">
                  <Button size="lg" className="text-base px-8 retro-orange-btn rounded-full" data-testid="button-home-stake-cta">
                    Start Earning
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <section aria-label="Privacy and security features" className="py-20 sm:py-28 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Built for privacy</h2>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Enterprise-grade security with zero-knowledge architecture
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    icon: Eye,
                    title: "No Logs Policy",
                    desc: "We never store IP addresses, browser fingerprints, or any personally identifiable information.",
                    color: "pop-mint",
                  },
                  {
                    icon: Route,
                    title: "Multi-Hop Routing",
                    desc: "Funds are routed through multiple intermediary wallets before reaching the destination.",
                    color: "text-primary",
                  },
                  {
                    icon: Clock,
                    title: "Time-Delayed Transfers",
                    desc: "Configurable delays break temporal correlation between deposits and withdrawals.",
                    color: "pop-pink",
                  },
                  {
                    icon: Lock,
                    title: "Session-Based Access",
                    desc: "No accounts needed. Track your order with a one-time session code that expires after completion.",
                    color: "pop-coral",
                  },
                ].map((item, i) => (
                  <motion.div
                    key={item.title}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className="p-6 border border-border hover:border-primary/30 transition-colors" data-testid={`feature-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className="flex gap-4">
                        <div className="w-10 h-10 rounded-xl bg-primary/8 flex items-center justify-center shrink-0 mt-0.5">
                          <item.icon className={`w-5 h-5 ${item.color}`} />
                        </div>
                        <div>
                          <h3 className="font-bold text-lg mb-1">{item.title}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          <section aria-label="Transparent fee structure" className="py-20 sm:py-28 px-4 sm:px-6 bg-muted/30">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Transparent fees</h2>
                <p className="text-muted-foreground text-lg">
                  Simple, flat-rate pricing. {(FEE_SPLIT * 100).toFixed(0)}% goes to liquidity providers,{" "}
                  {(FEE_SPLIT * 100).toFixed(0)}% to operations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Card className="p-8 text-center border border-border" data-testid="card-fee-btc">
                  <SiBitcoin className="w-12 h-12 pop-coral mx-auto mb-5" />
                  <h3 className="text-xl font-bold mb-1">Bitcoin</h3>
                  <p className="text-4xl font-bold gradient-text mb-2">{(FEE_RATE * 100).toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">+ network gas fee</p>
                  <p className="text-xs text-muted-foreground mt-3">Min: 0.001 BTC</p>
                </Card>

                <Card className="p-8 text-center border border-border" data-testid="card-fee-eth">
                  <SiEthereum className="w-12 h-12 text-primary mx-auto mb-5" />
                  <h3 className="text-xl font-bold mb-1">Ethereum</h3>
                  <p className="text-4xl font-bold gradient-text mb-2">{(FEE_RATE * 100).toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">+ network gas fee</p>
                  <p className="text-xs text-muted-foreground mt-3">Min: 0.01 ETH</p>
                </Card>
              </div>
            </div>
          </section>

          <section aria-label="Frequently asked questions about crypto tumbling" className="py-20 sm:py-28 px-4 sm:px-6">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Frequently Asked Questions</h2>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Common questions about non-custodial crypto tumbling and how CryptoShaker works.
                </p>
              </div>

              <div className="space-y-4">
                {faqItems.map((item, i) => (
                  <motion.div
                    key={i}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className="p-6 border border-border" data-testid={`faq-item-${i}`}>
                      <div className="flex gap-3 items-start">
                        <HelpCircle className="w-5 h-5 pop-pink shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-bold mb-2">{item.question}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.answer}</p>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>
        </article>

        <footer className="border-t border-border py-10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2.5">
              <CoinShakerLogo className="w-6 h-6" />
              <span className="font-bold">CryptoShaker</span>
            </div>
            <p className="text-xs text-muted-foreground">
              All transaction data is automatically purged 72 hours after creation.
            </p>
          </div>
        </footer>
      </main>
    </Layout>
  );
}
