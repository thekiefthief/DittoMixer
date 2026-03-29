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
      "A non-custodial crypto tumbler breaks the on-chain link between your source and destination wallets without ever taking custody of your funds. BulldogBlender uses a community-funded liquidity pool so your deposit is swapped with clean funds — your crypto is never held by a centralized party.",
  },
  {
    question: "How does BulldogBlender protect my privacy?",
    answer:
      "BulldogBlender uses multi-hop routing, time-delayed transfers, and a zero-knowledge architecture. We never store IP addresses, browser fingerprints, or personally identifiable information. All transaction data is automatically purged 72 hours after creation.",
  },
  {
    question: "Which cryptocurrencies does BulldogBlender support?",
    answer:
      "BulldogBlender currently supports Bitcoin (BTC) and Ethereum (ETH). You can mix within the same currency or convert between BTC and ETH during the tumbling process.",
  },
  {
    question: "What are the fees for using BulldogBlender?",
    answer:
      "BulldogBlender charges a flat 1.5% fee per mix transaction, plus applicable network gas fees. Half of the fee goes to community liquidity providers, and half covers operational costs. Minimum amounts are 0.001 BTC and 0.01 ETH.",
  },
  {
    question: "Do I need to create an account to use BulldogBlender?",
    answer:
      "No. BulldogBlender is fully session-based — no accounts, no emails, no personal data. You receive a one-time session code to track your mix order, which expires after the transaction is complete.",
  },
];

function MemphisDecor() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      <svg className="absolute top-16 left-8 w-12 h-12 text-primary/10" viewBox="0 0 48 48"><polygon points="24,4 44,40 4,40" fill="currentColor" /></svg>
      <svg className="absolute top-32 right-12 w-8 h-8 retro-orange-accent opacity-15" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="currentColor" /></svg>
      <svg className="absolute bottom-24 left-16 w-6 h-6 retro-turquoise-accent opacity-15" viewBox="0 0 24 24"><rect x="2" y="2" width="20" height="20" fill="currentColor" /></svg>
      <svg className="absolute top-48 right-1/3 w-10 h-10 text-primary/8" viewBox="0 0 40 40"><polygon points="20,2 38,36 2,36" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
      <svg className="absolute bottom-40 right-20 w-16 h-4 retro-orange-accent opacity-10" viewBox="0 0 64 16"><path d="M0 8l8-6 8 6 8-6 8 6 8-6 8 6 8-6 8 6" fill="none" stroke="currentColor" strokeWidth="2" /></svg>
    </div>
  );
}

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
          <Button size="sm" data-testid="button-nav-start-mix" className="retro-orange-btn">
            Start Mixing
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      }
    >
      <main className="pt-14">
        <article>
          <section aria-label="Hero — non-custodial cryptocurrency tumbler for Bitcoin, Ethereum & altcoins" className="relative py-20 sm:py-32 px-4 sm:px-6 memphis-triangles">
            <MemphisDecor />

            <div className="max-w-4xl mx-auto text-center relative">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={0}
                className="flex flex-col items-center mb-6"
              >
                <CoinShakerLogo className="w-16 h-16 sm:w-20 sm:h-20 text-primary mb-4" />
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-sm bg-primary/10 border-2 border-primary/30 text-primary text-sm font-semibold uppercase tracking-wider">
                  <Lock className="w-3.5 h-3.5" />
                  Non-custodial zero-knowledge privacy protocol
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
                The non-custodial cryptocurrency tumbler trusted for anonymous transactions across
                Bitcoin, Ethereum, ERC-20 tokens, and altcoins. BulldogBlender severs the on-chain
                link between wallets using time-delayed, multi-hop routing through a community-funded
                liquidity pool — zero logs, zero knowledge, total DeFi privacy.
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
                    <Button size="lg" className="text-base px-8 retro-orange-btn" data-testid="button-hero-start">
                      Start a Mix
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                  <Link href="/stake">
                    <Button size="lg" variant="secondary" className="text-base px-8" data-testid="button-hero-stake">
                      Earn Rewards
                      <TrendingUp className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
                <a href="/coinshaker-whitepaper.pdf" download="bulldogblender-whitepaper.pdf">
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
                className="flex items-center justify-center gap-6 mt-12 flex-wrap"
              >
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <SiBitcoin className="w-5 h-5 retro-orange-accent" />
                  Bitcoin
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <SiEthereum className="w-5 h-5 text-primary" />
                  Ethereum
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Coins className="w-4 h-4 retro-turquoise-accent" />
                  ERC-20 & Altcoins
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Shield className="w-4 h-4 text-primary" />
                  No logs kept
                </div>
              </motion.div>
            </div>
          </section>

          <section aria-label="How the crypto tumbler works" className="py-16 sm:py-24 px-4 sm:px-6 memphis-dots">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-14">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">How it works</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Three simple steps to anonymize your crypto transactions
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  {
                    step: "01",
                    icon: Zap,
                    title: "Configure",
                    desc: "Choose your input currency, set the amount, and provide up to 5 destination addresses. Optionally receive a different currency.",
                    iconColor: "retro-orange-accent",
                  },
                  {
                    step: "02",
                    icon: Clock,
                    title: "Deposit",
                    desc: "Send your crypto to the unique deposit address we generate. Set a custom time delay for extra anonymity.",
                    iconColor: "text-primary",
                  },
                  {
                    step: "03",
                    icon: Shield,
                    title: "Receive",
                    desc: "Clean funds from our community liquidity pool are distributed to your destination wallets after the delay period.",
                    iconColor: "retro-turquoise-accent",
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
                    <Card className="p-6 h-full" data-testid={`card-step-${item.step}`}>
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center">
                          <item.icon className={`w-5 h-5 ${item.iconColor}`} />
                        </div>
                        <span className="text-xs font-mono text-muted-foreground tracking-widest uppercase">
                          Step {item.step}
                        </span>
                      </div>
                      <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          <section aria-label="Earn rewards by providing liquidity" className="py-16 sm:py-24 px-4 sm:px-6 border-t-[3px] border-border">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-14">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Provide Liquidity, Earn Rewards</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Deposit BTC or ETH into our liquidity pool. Earn {(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of every
                  mix transaction, distributed proportionally to your share.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-10">
                {[
                  {
                    icon: Wallet,
                    title: "Deposit",
                    desc: "Add BTC or ETH to the pool and receive a session code to track your stake.",
                    iconColor: "text-primary",
                  },
                  {
                    icon: TrendingUp,
                    title: "Earn Fees",
                    desc: `${(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of each mix fee is split among providers proportional to their pool share.`,
                    iconColor: "retro-orange-accent",
                  },
                  {
                    icon: ArrowRight,
                    title: "Withdraw Anytime",
                    desc: "Pull out your staked amount plus accumulated rewards whenever you want.",
                    iconColor: "retro-turquoise-accent",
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
                    <Card className="p-6 h-full" data-testid={`card-earn-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className="w-10 h-10 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center mb-4">
                        <item.icon className={`w-5 h-5 ${item.iconColor}`} />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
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
                  <Card className="p-6" data-testid="card-pool-stats">
                    <h3 className="text-lg font-semibold mb-4 text-center">Live Pool Stats</h3>
                    <div className="grid grid-cols-2 gap-6">
                      <div className="text-center">
                        <SiBitcoin className="w-8 h-8 retro-orange-accent mx-auto mb-2" />
                        <p className="text-2xl font-bold font-mono" data-testid="text-home-btc-staked">
                          {parseFloat(pool.btc.totalStaked).toFixed(4)}
                        </p>
                        <p className="text-xs text-muted-foreground">BTC Staked</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {pool.btc.providers} provider{pool.btc.providers !== 1 ? "s" : ""}
                        </p>
                      </div>
                      <div className="text-center">
                        <SiEthereum className="w-8 h-8 text-primary mx-auto mb-2" />
                        <p className="text-2xl font-bold font-mono" data-testid="text-home-eth-staked">
                          {parseFloat(pool.eth.totalStaked).toFixed(4)}
                        </p>
                        <p className="text-xs text-muted-foreground">ETH Staked</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {pool.eth.providers} provider{pool.eth.providers !== 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              )}

              <div className="text-center mt-8">
                <Link href="/stake">
                  <Button size="lg" className="text-base px-8 retro-orange-btn" data-testid="button-home-stake-cta">
                    Start Earning
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <section aria-label="Privacy and security features" className="py-16 sm:py-24 px-4 sm:px-6 border-t-[3px] border-border memphis-zigzag">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-14">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Built for privacy</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Enterprise-grade security with zero-knowledge architecture
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {[
                  {
                    icon: Eye,
                    title: "No Logs Policy",
                    desc: "We never store IP addresses, browser fingerprints, or any personally identifiable information.",
                    iconColor: "retro-turquoise-accent",
                  },
                  {
                    icon: Route,
                    title: "Multi-Hop Routing",
                    desc: "Funds are routed through multiple intermediary wallets before reaching the destination.",
                    iconColor: "text-primary",
                  },
                  {
                    icon: Clock,
                    title: "Time-Delayed Transfers",
                    desc: "Configurable delays break temporal correlation between deposits and withdrawals.",
                    iconColor: "retro-orange-accent",
                  },
                  {
                    icon: Lock,
                    title: "Session-Based Access",
                    desc: "No accounts needed. Track your order with a one-time session code that expires after completion.",
                    iconColor: "text-primary",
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
                    <Card className="p-5" data-testid={`feature-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className="flex gap-4">
                        <div className="w-9 h-9 rounded-sm bg-primary/10 border-2 border-primary/20 flex items-center justify-center shrink-0 mt-0.5">
                          <item.icon className={`w-4 h-4 ${item.iconColor}`} />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-1">{item.title}</h3>
                          <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          <section aria-label="Transparent fee structure" className="py-16 sm:py-24 px-4 sm:px-6 border-t-[3px] border-border">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Transparent fees</h2>
                <p className="text-muted-foreground">
                  Simple, flat-rate pricing. {(FEE_SPLIT * 100).toFixed(0)}% goes to liquidity providers,{" "}
                  {(FEE_SPLIT * 100).toFixed(0)}% to operations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Card className="p-6 text-center" data-testid="card-fee-btc">
                  <SiBitcoin className="w-10 h-10 retro-orange-accent mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-1">Bitcoin</h3>
                  <p className="text-3xl font-bold gradient-text mb-2">{(FEE_RATE * 100).toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">+ network gas fee</p>
                  <p className="text-xs text-muted-foreground mt-3">Min: 0.001 BTC</p>
                </Card>

                <Card className="p-6 text-center" data-testid="card-fee-eth">
                  <SiEthereum className="w-10 h-10 text-primary mx-auto mb-4" />
                  <h3 className="text-xl font-bold mb-1">Ethereum</h3>
                  <p className="text-3xl font-bold gradient-text mb-2">{(FEE_RATE * 100).toFixed(1)}%</p>
                  <p className="text-sm text-muted-foreground">+ network gas fee</p>
                  <p className="text-xs text-muted-foreground mt-3">Min: 0.01 ETH</p>
                </Card>
              </div>
            </div>
          </section>

          <section aria-label="Frequently asked questions about crypto tumbling" className="py-16 sm:py-24 px-4 sm:px-6 border-t-[3px] border-border memphis-dots">
            <div className="max-w-3xl mx-auto">
              <div className="text-center mb-14">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Frequently Asked Questions</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Common questions about non-custodial crypto tumbling and how BulldogBlender works.
                </p>
              </div>

              <div className="space-y-6">
                {faqItems.map((item, i) => (
                  <motion.div
                    key={i}
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={i}
                  >
                    <Card className="p-5" data-testid={`faq-item-${i}`}>
                      <div className="flex gap-3 items-start">
                        <HelpCircle className="w-5 h-5 retro-turquoise-accent shrink-0 mt-0.5" />
                        <div>
                          <h3 className="font-semibold mb-2">{item.question}</h3>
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

        <footer className="border-t-[3px] border-border py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <CoinShakerLogo className="w-5 h-5 text-primary" />
              <span className="text-sm font-mono font-bold uppercase">BulldogBlender</span>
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
