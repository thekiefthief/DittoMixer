import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Zap, Clock, ArrowRight, Lock, Eye, ChevronRight, Route, TrendingUp, Wallet, FileText, HelpCircle, Coins, BarChart3, Users, Activity, Github } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { CoinShakerLogo } from "@/components/logo";
import { FEE_RATE, FEE_SPLIT, MIN_AMOUNTS } from "@shared/constants";
import { useWallet } from "@/hooks/use-wallet";
import { SEO } from "@/components/seo";

type PoolEntry = { totalStaked: string; totalRewards: string; providers: number };
type PoolStats = Record<string, PoolEntry>;
type Metrics = {
  totalMixes: number;
  totalVolume: string;
  activeStakes: number;
  totalLiquidity: string;
  totalProviders: number;
  currencies: number;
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
      "CryptoShaker supports Bitcoin (BTC), Ethereum (ETH), Litecoin (LTC), Monero (XMR), Solana (SOL), and Tether (USDT). You can mix within the same currency or convert between any supported pair during the tumbling process.",
  },
  {
    question: "What are the fees for using CryptoShaker?",
    answer:
      "CryptoShaker charges a flat 2% fee per mix transaction, plus applicable network gas fees. Half of the fee goes to community liquidity providers, and half covers operational costs. Minimum amounts vary by currency.",
  },
  {
    question: "Do I need to create an account to use CryptoShaker?",
    answer:
      "No. CryptoShaker is fully session-based — no accounts, no emails, no personal data. You receive a one-time session code to track your mix order, which expires after the transaction is complete.",
  },
];

function MemphisShape({ type, className }: { type: string; className: string }) {
  if (type === "triangle") {
    return (
      <div className={`${className} pointer-events-none`} aria-hidden="true">
        <svg viewBox="0 0 40 40" className="w-full h-full">
          <polygon points="20,2 38,38 2,38" fill="currentColor" className="stroke-black dark:stroke-white/30" strokeWidth="2.5" />
        </svg>
      </div>
    );
  }
  if (type === "circle") {
    return <div className={`rounded-full border-[3px] border-black dark:border-white/30 pointer-events-none ${className}`} aria-hidden="true" />;
  }
  if (type === "square") {
    return <div className={`border-[3px] border-black dark:border-white/30 pointer-events-none ${className}`} aria-hidden="true" />;
  }
  if (type === "zigzag") {
    return (
      <div className={`${className} pointer-events-none`} aria-hidden="true">
        <svg viewBox="0 0 80 20" className="w-full h-full">
          <path d="M0 10 L10 2 L20 10 L30 2 L40 10 L50 2 L60 10 L70 2 L80 10" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  if (type === "dots") {
    return <div className={`memphis-dots pointer-events-none ${className}`} aria-hidden="true" />;
  }
  return null;
}

function WalletConnect() {
  const { address, chainName, isConnected, isConnecting, connect, disconnect } = useWallet();

  return (
    <Card className="p-6 memphis-card" data-testid="card-wallet-connect">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-11 h-11 rounded-xl bg-[var(--memphis-purple)] text-white border-[3px] border-black dark:border-white/30 flex items-center justify-center">
          <Wallet className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-lg">Connect Your Wallet</h3>
          <p className="text-xs text-muted-foreground">MetaMask, WalletConnect, Coinbase & more</p>
        </div>
      </div>

      {isConnected ? (
        <div className="space-y-3">
          <div className="flex items-center gap-2 p-3 rounded-xl bg-[var(--memphis-mint)]/10 border-[3px] border-black/10 dark:border-white/10">
            <div className="w-2.5 h-2.5 rounded-full bg-[var(--memphis-mint)] animate-pulse" />
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider">Connected</p>
              <p className="font-mono text-sm truncate" data-testid="text-home-wallet-address">{address}</p>
              {chainName && <p className="text-xs text-muted-foreground">{chainName}</p>}
            </div>
          </div>
          <div className="flex gap-3">
            <Link href="/mix" className="flex-1">
              <Button className="w-full memphis-btn rounded-xl text-sm" data-testid="button-wallet-start-mix">
                Start a Mix
                <ArrowRight className="w-4 h-4 ml-1" />
              </Button>
            </Link>
            <Button
              variant="outline"
              onClick={disconnect}
              className="text-sm"
              data-testid="button-home-disconnect"
            >
              Disconnect
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground leading-relaxed">
            Connect your Web3 wallet to auto-fill destination addresses when mixing EVM-compatible currencies (ETH, USDT).
          </p>
          <Button
            className="w-full memphis-btn-mint rounded-xl"
            onClick={connect}
            disabled={isConnecting}
            data-testid="button-home-connect-wallet"
          >
            <Wallet className="w-4 h-4 mr-2" />
            {isConnecting ? "Connecting..." : "Connect Wallet"}
          </Button>
        </div>
      )}
    </Card>
  );
}

function PlatformMetrics({ metrics }: { metrics: Metrics | undefined }) {
  const items = [
    { label: "Total Mixes", value: metrics?.totalMixes ?? "—", icon: Activity, color: "bg-[var(--memphis-pink)]", textColor: "text-white" },
    { label: "Volume Mixed", value: metrics ? `${parseFloat(metrics.totalVolume).toFixed(2)}` : "—", icon: BarChart3, color: "bg-[var(--memphis-purple)]", textColor: "text-white" },
    { label: "Active Earners", value: metrics?.activeStakes ?? "—", icon: TrendingUp, color: "bg-[var(--memphis-mint)]", textColor: "text-black" },
    { label: "Liquidity Providers", value: metrics?.totalProviders ?? "—", icon: Users, color: "bg-[var(--memphis-yellow)]", textColor: "text-black" },
    { label: "Currencies", value: metrics?.currencies ?? "—", icon: Coins, color: "bg-[var(--memphis-coral)]", textColor: "text-white" },
    { label: "Total Liquidity", value: metrics ? metrics.totalLiquidity : "—", icon: Wallet, color: "bg-[var(--memphis-purple)]", textColor: "text-white" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-30px" }}
          variants={fadeUp}
          custom={i}
        >
          <Card className="p-4 memphis-card text-center" data-testid={`metric-${item.label.toLowerCase().replace(/\s+/g, '-')}`}>
            <div className={`w-10 h-10 rounded-xl ${item.color} ${item.textColor} border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-3`}>
              <item.icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold font-mono">{item.value}</p>
            <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">{item.label}</p>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

export default function Home() {
  const { data: pool } = useQuery<PoolStats>({
    queryKey: ["/api/pool"],
    refetchInterval: 30000,
  });

  const { data: metrics } = useQuery<Metrics>({
    queryKey: ["/api/metrics"],
    refetchInterval: 30000,
  });

  return (
    <Layout
      logoTestId="link-home-logo"
      actions={
        <Link href="/mix">
          <Button size="sm" data-testid="button-nav-start-mix" className="memphis-btn rounded-xl px-5">
            Start Mixing
            <ArrowRight className="w-3.5 h-3.5 ml-1" />
          </Button>
        </Link>
      }
    >
      <SEO
        title="CryptoShaker - Privacy-First Cryptocurrency Mixer | Bitcoin, Ethereum & Altcoin Tumbler"
        description="CryptoShaker is the non-custodial cryptocurrency tumbler for Bitcoin, Ethereum, Litecoin, Monero, Solana & USDT. Zero-knowledge privacy, no logs, multi-hop routing, and time-delayed transfers."
        canonical="/"
        keywords="cryptocurrency tumbler, Bitcoin tumbler, Ethereum mixer, altcoin tumbler, crypto mixer, Bitcoin mixer, non-custodial tumbler, DeFi privacy, anonymous crypto transactions"
      />
      <main className="pt-16">
        <article>
          <section aria-label="Hero — privacy-first cryptocurrency mixer" className="relative py-24 sm:py-36 px-4 sm:px-6 overflow-hidden">
            <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
              <div className="absolute inset-0 grid-bg" />
              <MemphisShape type="triangle" className="absolute top-16 right-[8%] w-12 h-12 text-[var(--memphis-mint)] rotate-12" />
              <MemphisShape type="circle" className="absolute top-24 left-[6%] w-16 h-16 bg-[var(--memphis-pink)] opacity-20" />
              <MemphisShape type="square" className="absolute bottom-20 right-[12%] w-10 h-10 bg-[var(--memphis-yellow)] opacity-25 rotate-12" />
              <MemphisShape type="zigzag" className="absolute top-1/3 left-[3%] w-20 h-5 text-[var(--memphis-purple)] opacity-40" />
              <MemphisShape type="triangle" className="absolute bottom-32 left-[15%] w-8 h-8 text-[var(--memphis-coral)] -rotate-12" />
              <MemphisShape type="circle" className="absolute bottom-16 right-[5%] w-6 h-6 bg-[var(--memphis-purple)] opacity-30" />
              <MemphisShape type="dots" className="absolute top-40 right-[25%] w-20 h-20 opacity-10" />
              <div className="absolute top-12 left-[40%] w-4 h-4 rounded-full bg-[var(--memphis-yellow)] border-2 border-black dark:border-white/30" />
              <div className="absolute bottom-24 left-[60%] w-3 h-3 bg-[var(--memphis-pink)] rotate-45 border-2 border-black dark:border-white/30" />
            </div>

            <div className="max-w-4xl mx-auto text-center relative">
              <motion.div
                initial="hidden"
                animate="visible"
                variants={fadeUp}
                custom={0}
                className="flex flex-col items-center mb-8"
              >
                <CoinShakerLogo className="w-20 h-20 sm:w-24 sm:h-24 mb-5 border-[3px] border-black dark:border-white/30 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.15)]" />
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[var(--memphis-mint)] text-black text-sm font-bold uppercase tracking-wider border-2 border-black dark:border-white/30">
                  <Lock className="w-3.5 h-3.5" />
                  Zero-knowledge protocol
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
                <div className="flex items-center justify-center gap-4 flex-wrap">
                  <Link href="/mix">
                    <Button size="lg" className="text-base px-8 memphis-btn rounded-xl" data-testid="button-hero-start">
                      Start a Mix
                      <ChevronRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                  <Link href="/stake">
                    <Button size="lg" className="text-base px-8 memphis-btn-mint rounded-xl" data-testid="button-hero-stake">
                      Earn Rewards
                      <TrendingUp className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
                <a href="/cryptoshaker-whitepaper.pdf" download="cryptoshaker-whitepaper.pdf">
                  <Button size="lg" variant="ghost" className="text-base px-8 font-bold uppercase tracking-wider" data-testid="button-hero-whitepaper">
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
                {SUPPORTED_CURRENCIES.map(key => {
                  const config = CURRENCY_REGISTRY[key];
                  return (
                    <div key={key} className="flex items-center gap-2 text-sm text-muted-foreground font-medium">
                      <CurrencyIcon currency={key} className="w-5 h-5" />
                      {config.name}
                    </div>
                  );
                })}
                <div className="flex items-center gap-2 text-sm font-bold text-[var(--memphis-pink)]">
                  <Shield className="w-4 h-4" />
                  No logs kept
                </div>
              </motion.div>
            </div>
          </section>

          <div className="memphis-zigzag w-full" />

          <section aria-label="Platform metrics" className="py-16 sm:py-20 px-4 sm:px-6">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Platform at a Glance</h2>
                <p className="text-muted-foreground text-lg max-w-xl mx-auto">
                  Real-time stats from the CryptoShaker network
                </p>
              </div>
              <PlatformMetrics metrics={metrics} />
            </div>
          </section>

          <div className="memphis-zigzag w-full" style={{ transform: 'scaleY(-1)' }} />

          <section aria-label="Connect wallet and get started" className="py-16 sm:py-20 px-4 sm:px-6 relative overflow-hidden">
            <div className="absolute inset-0 memphis-stripe opacity-5 pointer-events-none" aria-hidden="true" />
            <div className="max-w-5xl mx-auto relative">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                <div>
                  <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, margin: "-50px" }}
                    variants={fadeUp}
                    custom={0}
                  >
                    <h2 className="text-3xl sm:text-4xl font-bold mb-4">Get Started in Seconds</h2>
                    <p className="text-muted-foreground text-lg mb-6 leading-relaxed">
                      Connect your Web3 wallet to streamline your mixing experience. Your wallet address will auto-fill as a destination for EVM-compatible currencies.
                    </p>
                    <div className="space-y-4 mb-6">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[var(--memphis-mint)] text-black border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 font-bold text-sm">1</div>
                        <div>
                          <p className="font-semibold text-sm">Connect your wallet</p>
                          <p className="text-xs text-muted-foreground">Supports MetaMask, WalletConnect, Coinbase Wallet, and more</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[var(--memphis-yellow)] text-black border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 font-bold text-sm">2</div>
                        <div>
                          <p className="font-semibold text-sm">Configure your mix</p>
                          <p className="text-xs text-muted-foreground">Choose currencies, set amounts, and your wallet auto-fills as a destination</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-lg bg-[var(--memphis-pink)] text-white border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 font-bold text-sm">3</div>
                        <div>
                          <p className="font-semibold text-sm">Receive clean funds</p>
                          <p className="text-xs text-muted-foreground">Funds from the liquidity pool are sent to your wallet after the delay</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </div>
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: "-50px" }}
                  variants={fadeUp}
                  custom={1}
                >
                  <WalletConnect />
                </motion.div>
              </div>
            </div>
          </section>

          <div className="memphis-zigzag w-full" />

          <section aria-label="How the crypto tumbler works" className="py-20 sm:py-28 px-4 sm:px-6 relative">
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
                    accentBg: "bg-[var(--memphis-pink)]",
                    accentText: "text-white",
                  },
                  {
                    step: "02",
                    icon: Clock,
                    title: "Deposit",
                    desc: "Send your crypto to the unique deposit address we generate. Set a custom time delay for extra anonymity.",
                    accentBg: "bg-[var(--memphis-mint)]",
                    accentText: "text-black",
                  },
                  {
                    step: "03",
                    icon: Shield,
                    title: "Receive",
                    desc: "Clean funds from our community liquidity pool are distributed to your destination wallets after the delay period.",
                    accentBg: "bg-[var(--memphis-yellow)]",
                    accentText: "text-black",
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
                    <Card className="p-7 h-full memphis-card" data-testid={`card-step-${item.step}`}>
                      <div className="flex items-center gap-3 mb-5">
                        <div className={`w-12 h-12 rounded-xl ${item.accentBg} ${item.accentText} border-[3px] border-black dark:border-white/30 flex items-center justify-center`}>
                          <item.icon className="w-5 h-5" />
                        </div>
                        <span className="text-xs font-bold text-muted-foreground tracking-widest uppercase">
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

          <div className="memphis-zigzag w-full" style={{ transform: 'scaleY(-1)' }} />

          <section aria-label="Earn rewards by providing liquidity" className="py-20 sm:py-28 px-4 sm:px-6 relative overflow-hidden">
            <div className="absolute inset-0 memphis-triangles opacity-30 pointer-events-none" aria-hidden="true" />
            <div className="max-w-5xl mx-auto relative">
              <div className="text-center mb-14">
                <h2 className="text-2xl sm:text-3xl font-bold mb-3">Provide Liquidity, Earn Rewards</h2>
                <p className="text-muted-foreground max-w-xl mx-auto">
                  Deposit any supported cryptocurrency into our liquidity pool. Earn {(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of every
                  mix transaction, distributed proportionally to your share.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 mb-12">
                {[
                  {
                    icon: Wallet,
                    title: "Deposit",
                    desc: "Add any supported currency to the pool and receive a session code to track your stake.",
                    accentBg: "bg-[var(--memphis-purple)]",
                    accentText: "text-white",
                  },
                  {
                    icon: TrendingUp,
                    title: "Earn Fees",
                    desc: `${(FEE_RATE * FEE_SPLIT * 100).toFixed(2)}% of each mix fee is split among providers proportional to their pool share.`,
                    accentBg: "bg-[var(--memphis-coral)]",
                    accentText: "text-white",
                  },
                  {
                    icon: ArrowRight,
                    title: "Withdraw Anytime",
                    desc: "Pull out your staked amount plus accumulated rewards whenever you want.",
                    accentBg: "bg-[var(--memphis-mint)]",
                    accentText: "text-black",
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
                    <Card className="p-7 h-full memphis-card" data-testid={`card-earn-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className={`w-12 h-12 rounded-xl ${item.accentBg} ${item.accentText} border-[3px] border-black dark:border-white/30 flex items-center justify-center mb-5`}>
                        <item.icon className="w-5 h-5" />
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
                  <Card className="p-6 memphis-card" data-testid="card-pool-stats">
                    <h3 className="text-lg font-bold mb-4 text-center uppercase tracking-wider">Live Pool Stats</h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-6">
                      {SUPPORTED_CURRENCIES.map(key => {
                        const config = CURRENCY_REGISTRY[key];
                        const entry = pool[key];
                        if (!entry) return null;
                        return (
                          <div key={key} className="text-center">
                            <CurrencyIcon currency={key} className="w-8 h-8 mx-auto mb-2" />
                            <p className="text-2xl font-bold font-mono" data-testid={`text-home-${key}-staked`}>
                              {parseFloat(entry.totalStaked).toFixed(4)}
                            </p>
                            <p className="text-xs text-muted-foreground font-bold uppercase">{key === "btc" ? `${config.symbol} Liquidity` : `${config.symbol} Staked`}</p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {entry.providers} provider{entry.providers !== 1 ? "s" : ""}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                </motion.div>
              )}

              <div className="text-center mt-10">
                <Link href="/stake">
                  <Button size="lg" className="text-base px-8 memphis-btn-yellow rounded-xl" data-testid="button-home-stake-cta">
                    Start Earning
                    <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>
            </div>
          </section>

          <div className="memphis-zigzag w-full" />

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
                    accentBg: "bg-[var(--memphis-mint)]",
                    accentText: "text-black",
                  },
                  {
                    icon: Route,
                    title: "Multi-Hop Routing",
                    desc: "Funds are routed through multiple intermediary wallets before reaching the destination.",
                    accentBg: "bg-[var(--memphis-purple)]",
                    accentText: "text-white",
                  },
                  {
                    icon: Clock,
                    title: "Time-Delayed Transfers",
                    desc: "Configurable delays break temporal correlation between deposits and withdrawals.",
                    accentBg: "bg-[var(--memphis-pink)]",
                    accentText: "text-white",
                  },
                  {
                    icon: Lock,
                    title: "Session-Based Access",
                    desc: "No accounts needed. Track your order with a one-time session code that expires after completion.",
                    accentBg: "bg-[var(--memphis-yellow)]",
                    accentText: "text-black",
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
                    <Card className="p-6 memphis-card" data-testid={`feature-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                      <div className="flex gap-4">
                        <div className={`w-11 h-11 rounded-xl ${item.accentBg} ${item.accentText} border-[3px] border-black dark:border-white/30 flex items-center justify-center shrink-0 mt-0.5`}>
                          <item.icon className="w-5 h-5" />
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

          <div className="memphis-zigzag w-full" style={{ transform: 'scaleY(-1)' }} />

          <section aria-label="Transparent fee structure" className="py-20 sm:py-28 px-4 sm:px-6 relative overflow-hidden">
            <div className="absolute inset-0 memphis-dots opacity-5 pointer-events-none" aria-hidden="true" />
            <div className="max-w-3xl mx-auto relative">
              <div className="text-center mb-12">
                <h2 className="text-3xl sm:text-4xl font-bold mb-4">Transparent fees</h2>
                <p className="text-muted-foreground text-lg">
                  Simple, flat-rate pricing. {(FEE_SPLIT * 100).toFixed(0)}% goes to liquidity providers,{" "}
                  {(FEE_SPLIT * 100).toFixed(0)}% to operations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {SUPPORTED_CURRENCIES.map(key => {
                  const config = CURRENCY_REGISTRY[key];
                  return (
                    <Card key={key} className="p-6 text-center memphis-card" data-testid={`card-fee-${key}`}>
                      <CurrencyIcon currency={key} className="w-10 h-10 mx-auto mb-4" />
                      <h3 className="text-xl font-bold mb-1">{config.name}</h3>
                      <p className="text-3xl font-bold gradient-text mb-2">{(FEE_RATE * 100).toFixed(1)}%</p>
                      <p className="text-sm text-muted-foreground">+ network gas fee</p>
                      <p className="text-xs text-muted-foreground mt-3 font-mono">Min: {MIN_AMOUNTS[key]} {config.symbol}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          <div className="memphis-zigzag w-full" />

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
                    <Card className="p-6 memphis-card" data-testid={`faq-item-${i}`}>
                      <div className="flex gap-3 items-start">
                        <div className="w-8 h-8 rounded-lg bg-[var(--memphis-pink)] text-white border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 mt-0.5">
                          <HelpCircle className="w-4 h-4" />
                        </div>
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

        <footer className="border-t-3 border-black dark:border-white/20 py-10 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <CoinShakerLogo className="w-7 h-7" />
              <span className="font-bold text-lg">CryptoShaker</span>
            </div>
            <div className="flex items-center gap-4">
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                All transaction data is automatically purged 72 hours after creation.
              </p>
              <a
                href="https://github.com/thekiefthief/cryptoshaker"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 text-muted-foreground hover:text-foreground transition-colors"
                data-testid="link-github"
              >
                <SiGithub className="w-5 h-5" />
              </a>
            </div>
          </div>
        </footer>
      </main>
    </Layout>
  );
}
