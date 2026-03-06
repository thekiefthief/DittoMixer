import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Zap, Clock, ArrowRight, Lock, Shuffle, Eye, ChevronRight } from "lucide-react";
import { SiBitcoin, SiEthereum } from "react-icons/si";
import { motion } from "framer-motion";
import { ThemeToggle } from "@/components/theme-toggle";

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

export default function Home() {
  return (
    <div className="min-h-screen bg-background grid-bg">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer" data-testid="link-home-logo">
              <Shuffle className="w-5 h-5 text-primary" />
              <span className="font-bold text-lg tracking-tight">MixVault</span>
            </div>
          </Link>
          <div className="flex items-center gap-2 flex-wrap">
            <ThemeToggle />
            <Link href="/mix">
              <Button size="sm" data-testid="button-nav-start-mix">
                Start Mixing
                <ArrowRight className="w-3.5 h-3.5 ml-1" />
              </Button>
            </Link>
          </div>
        </div>
      </nav>

      <main className="pt-14">
        <section className="relative py-20 sm:py-32 px-4 sm:px-6">
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-primary/3 rounded-full blur-3xl" />
          </div>

          <div className="max-w-4xl mx-auto text-center relative">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={0}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium mb-6"
            >
              <Lock className="w-3.5 h-3.5" />
              Zero-knowledge privacy protocol
            </motion.div>

            <motion.h1
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={1}
              className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1] mb-6"
            >
              Break the chain.
              <br />
              <span className="gradient-text">Own your privacy.</span>
            </motion.h1>

            <motion.p
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={2}
              className="text-muted-foreground text-lg sm:text-xl max-w-2xl mx-auto mb-10 leading-relaxed"
            >
              MixVault severs the on-chain link between your source and destination
              wallets using time-delayed, multi-hop transfers through our liquidity pool.
            </motion.p>

            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={3}
              className="flex items-center justify-center gap-3 flex-wrap"
            >
              <Link href="/mix">
                <Button size="lg" className="text-base px-8" data-testid="button-hero-start">
                  Start a Mix
                  <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
              </Link>
              <Link href="/status">
                <Button size="lg" variant="secondary" className="text-base px-8" data-testid="button-hero-track">
                  Track Order
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial="hidden"
              animate="visible"
              variants={fadeUp}
              custom={4}
              className="flex items-center justify-center gap-6 mt-12 flex-wrap"
            >
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <SiBitcoin className="w-5 h-5 text-amber-500" />
                Bitcoin
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <SiEthereum className="w-5 h-5 text-blue-400" />
                Ethereum
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Shield className="w-4 h-4 text-primary" />
                No logs kept
              </div>
            </motion.div>
          </div>
        </section>

        <section className="py-16 sm:py-24 px-4 sm:px-6">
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
                  desc: "Choose your currency, enter the amount, and provide up to 5 destination addresses for split delivery.",
                },
                {
                  step: "02",
                  icon: Clock,
                  title: "Deposit",
                  desc: "Send your crypto to the unique deposit address we generate. Set a custom time delay for extra anonymity.",
                },
                {
                  step: "03",
                  icon: Shield,
                  title: "Receive",
                  desc: "After the delay period, clean funds are distributed from our liquidity pool to your destination wallets.",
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
                  <Card className="p-6 h-full border-border/50 bg-card/50" data-testid={`card-step-${item.step}`}>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center">
                        <item.icon className="w-5 h-5 text-primary" />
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

        <section className="py-16 sm:py-24 px-4 sm:px-6 border-t border-border/30">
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
                },
                {
                  icon: Shuffle,
                  title: "Multi-Hop Routing",
                  desc: "Funds are routed through multiple intermediary wallets before reaching the destination.",
                },
                {
                  icon: Clock,
                  title: "Time-Delayed Transfers",
                  desc: "Configurable delays break temporal correlation between deposits and withdrawals.",
                },
                {
                  icon: Lock,
                  title: "Session-Based Access",
                  desc: "No accounts needed. Track your order with a one-time session code that expires after completion.",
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
                  <div className="flex gap-4 p-5 rounded-md bg-card/30 border border-border/30" data-testid={`feature-${item.title.toLowerCase().replace(/\s+/g, '-')}`}>
                    <div className="w-9 h-9 rounded-md bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <item.icon className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{item.title}</h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">{item.desc}</p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-16 sm:py-24 px-4 sm:px-6 border-t border-border/30">
          <div className="max-w-3xl mx-auto">
            <div className="text-center mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold mb-3">Transparent fees</h2>
              <p className="text-muted-foreground">
                Simple, flat-rate pricing. No hidden costs.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <Card className="p-6 border-border/50 bg-card/50 text-center" data-testid="card-fee-btc">
                <SiBitcoin className="w-10 h-10 text-amber-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-1">Bitcoin</h3>
                <p className="text-3xl font-bold gradient-text mb-2">1.5%</p>
                <p className="text-sm text-muted-foreground">+ network gas fee</p>
                <p className="text-xs text-muted-foreground mt-3">Min: 0.001 BTC</p>
              </Card>

              <Card className="p-6 border-border/50 bg-card/50 text-center" data-testid="card-fee-eth">
                <SiEthereum className="w-10 h-10 text-blue-400 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-1">Ethereum</h3>
                <p className="text-3xl font-bold gradient-text mb-2">1.5%</p>
                <p className="text-sm text-muted-foreground">+ network gas fee</p>
                <p className="text-xs text-muted-foreground mt-3">Min: 0.01 ETH</p>
              </Card>
            </div>
          </div>
        </section>

        <footer className="border-t border-border/30 py-8 px-4 sm:px-6">
          <div className="max-w-6xl mx-auto flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-2">
              <Shuffle className="w-4 h-4 text-primary" />
              <span className="text-sm font-medium">MixVault</span>
            </div>
            <p className="text-xs text-muted-foreground">
              All transaction data is automatically purged after 72 hours.
            </p>
          </div>
        </footer>
      </main>
    </div>
  );
}
