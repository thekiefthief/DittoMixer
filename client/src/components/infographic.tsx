import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Lock, Droplets, Send, Clock, Route, ArrowLeftRight, Trash2, ShieldCheck, KeyRound, BookOpen, Users, PiggyBank, Percent, Unlock, type LucideIcon } from "lucide-react";
import { FEE_RATE, FEE_SPLIT } from "@shared/constants";

const fadeIn = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.1, duration: 0.5, ease: "easeOut" },
  }),
};

function FlowArrow({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`} aria-hidden="true">
      <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="text-muted-foreground/40" focusable="false">
        <path d="M0 12H36M36 12L28 4M36 12L28 20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function VerticalArrow() {
  return (
    <div className="flex items-center justify-center py-2" aria-hidden="true">
      <svg width="24" height="32" viewBox="0 0 24 32" fill="none" className="text-muted-foreground/40" focusable="false">
        <path d="M12 0V28M12 28L4 20M12 28L20 20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

function NodeBox({ label, sublabel, color, Icon, testId }: { label: string; sublabel: string; color: string; Icon: LucideIcon; testId: string }) {
  return (
    <Card className={`p-4 sm:p-5 text-center ${color} memphis-card`} data-testid={testId}>
      <div className="flex items-center justify-center mb-2">
        <Icon className="w-6 h-6" aria-hidden="true" />
      </div>
      <p className="font-bold text-sm sm:text-base">{label}</p>
      <p className="text-xs text-muted-foreground mt-1 leading-snug">{sublabel}</p>
    </Card>
  );
}

export function Infographic() {
  const feePercent = (FEE_RATE * 100).toFixed(1);
  const lpPercent = (FEE_RATE * FEE_SPLIT * 100).toFixed(1);
  const opsPercent = (FEE_RATE * (1 - FEE_SPLIT) * 100).toFixed(1);

  return (
    <section aria-label="How DittoTumbler tumbler works — infographic" className="py-20 sm:py-28 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          variants={fadeIn}
          custom={0}
          className="text-center mb-14"
        >
          <h2 className="text-3xl sm:text-4xl font-bold mb-3">How DittoTumbler Works</h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            A macro view of the mixing process — from deposit to payout, with every privacy layer in between.
          </p>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-80px" }}
          variants={fadeIn}
          custom={1}
          className="relative"
        >
          <Card className="p-6 sm:p-10 memphis-card rounded-3xl">

            <div className="hidden md:grid grid-cols-5 gap-4 items-center mb-8">
              <NodeBox
                label="Your Wallet"
                sublabel="Deposit crypto to a unique single-use address"
                color="bg-[var(--memphis-pink)]/10"
                Icon={Lock}
                testId="infographic-node-wallet"
              />
              <FlowArrow />
              <NodeBox
                label="Liquidity Pool"
                sublabel="Community-funded pool absorbs deposits"
                color="bg-[var(--memphis-mint)]/10"
                Icon={Droplets}
                testId="infographic-node-pool"
              />
              <FlowArrow />
              <NodeBox
                label="Destinations"
                sublabel="Clean funds sent to up to 5 addresses"
                color="bg-[var(--memphis-yellow)]/10"
                Icon={Send}
                testId="infographic-node-dest"
              />
            </div>

            <div className="md:hidden flex flex-col items-center gap-0 mb-8">
              <div className="w-full max-w-xs">
                <NodeBox
                  label="Your Wallet"
                  sublabel="Deposit crypto to a unique single-use address"
                  color="bg-[var(--memphis-pink)]/10"
                  Icon={Lock}
                  testId="infographic-node-wallet-mobile"
                />
              </div>
              <VerticalArrow />
              <div className="w-full max-w-xs">
                <NodeBox
                  label="Liquidity Pool"
                  sublabel="Community-funded pool absorbs deposits"
                  color="bg-[var(--memphis-mint)]/10"
                  Icon={Droplets}
                  testId="infographic-node-pool-mobile"
                />
              </div>
              <VerticalArrow />
              <div className="w-full max-w-xs">
                <NodeBox
                  label="Destinations"
                  sublabel="Clean funds sent to up to 5 addresses"
                  color="bg-[var(--memphis-yellow)]/10"
                  Icon={Send}
                  testId="infographic-node-dest-mobile"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {([
                { Icon: Clock, label: "Time Delay", desc: "Configurable 0–24hr delay breaks timing correlation", color: "border-[var(--memphis-purple)]" },
                { Icon: Route, label: "Multi-Hop", desc: "Funds pass through intermediary addresses", color: "border-[var(--memphis-pink)]" },
                { Icon: ArrowLeftRight, label: "Cross-Chain", desc: "Deposit BTC, receive ETH — or any pair", color: "border-[var(--memphis-mint)]" },
                { Icon: Trash2, label: "72hr Purge", desc: "All data auto-deleted, no exceptions", color: "border-[var(--memphis-coral)]" },
              ] as const).map((layer) => (
                <div
                  key={layer.label}
                  className={`rounded-xl border-2 ${layer.color} bg-card p-3 sm:p-4 text-center`}
                  data-testid={`infographic-layer-${layer.label.toLowerCase().replace(/\s/g, '-')}`}
                >
                  <div className="flex items-center justify-center mb-1.5">
                    <layer.Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider">{layer.label}</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">{layer.desc}</p>
                </div>
              ))}
            </div>

            <div className="rounded-xl border-2 border-black/10 dark:border-white/10 bg-muted/30 p-4 sm:p-5">
              <p className="font-bold text-sm uppercase tracking-wider text-center mb-4">Fee Breakdown — {feePercent}% per transaction</p>
              <div className="flex flex-col sm:flex-row items-stretch gap-2 max-w-md mx-auto">
                <div className="flex-1 rounded-lg sm:rounded-l-lg sm:rounded-r-none py-2 px-3 bg-[var(--memphis-mint)] border-2 border-black dark:border-white/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-black">{lpPercent}% → LP Rewards</span>
                </div>
                <div className="flex-1 rounded-lg sm:rounded-r-lg sm:rounded-l-none py-2 px-3 bg-[var(--memphis-purple)] border-2 border-black dark:border-white/20 flex items-center justify-center">
                  <span className="text-xs font-bold text-white">{opsPercent}% → Operations</span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t-2 border-dashed border-black/10 dark:border-white/10" data-testid="infographic-crowd-funding">
              <p className="font-bold text-lg sm:text-xl text-center mb-2">Community-Powered Liquidity</p>
              <p className="text-sm text-muted-foreground text-center max-w-2xl mx-auto mb-6">
                DittoTumbler doesn't rely on a central treasury — every drop of liquidity is crowd-funded by the community. Anyone can become a liquidity provider, earn passive income, and withdraw anytime.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div
                  className="rounded-xl border-2 border-[var(--memphis-mint)] bg-card p-4 text-center"
                  data-testid="infographic-crowd-community"
                >
                  <div className="flex items-center justify-center mb-2">
                    <Users className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider">Crowd-Funded Pool</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">
                    Liquidity comes from the community, not a central entity — a truly decentralized mixing engine
                  </p>
                </div>

                <div
                  className="rounded-xl border-2 border-[var(--memphis-purple)] bg-card p-4 text-center"
                  data-testid="infographic-crowd-deposit"
                >
                  <div className="flex items-center justify-center mb-2">
                    <PiggyBank className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider">Stake & Provide</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">
                    Deposit crypto to become a liquidity provider — your stake fuels the pool and earns you rewards
                  </p>
                </div>

                <div
                  className="rounded-xl border-2 border-[var(--memphis-pink)] bg-card p-4 text-center"
                  data-testid="infographic-crowd-rewards"
                >
                  <div className="flex items-center justify-center mb-2">
                    <Percent className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider">Earn {lpPercent}% Fees</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">
                    Providers earn a proportional share of the {lpPercent}% LP cut from every transaction fee
                  </p>
                </div>

                <div
                  className="rounded-xl border-2 border-[var(--memphis-yellow)] bg-card p-4 text-center"
                  data-testid="infographic-crowd-withdraw"
                >
                  <div className="flex items-center justify-center mb-2">
                    <Unlock className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider">No Lock-Ups</p>
                  <p className="text-xs text-muted-foreground mt-1 leading-snug">
                    Withdraw your stake plus accumulated rewards anytime — no vesting periods, no restrictions
                  </p>
                </div>
              </div>
            </div>

          </Card>

          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {([
              { stat: "Zero Knowledge", desc: "No accounts, no KYC, no IP logging", Icon: ShieldCheck },
              { stat: "Non-Custodial", desc: "We never hold or control your funds", Icon: KeyRound },
              { stat: "Open Source", desc: "Fully transparent codebase on GitHub", Icon: BookOpen },
            ] as const).map((item, i) => (
              <motion.div
                key={item.stat}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: "-50px" }}
                variants={fadeIn}
                custom={i + 2}
              >
                <Card
                  className="text-center p-4 memphis-card"
                  data-testid={`infographic-stat-${item.stat.toLowerCase().replace(/\s/g, '-')}`}
                >
                  <div className="flex items-center justify-center mb-2">
                    <item.Icon className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <p className="font-bold text-sm">{item.stat}</p>
                  <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
                </Card>
              </motion.div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
