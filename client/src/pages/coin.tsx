import { useParams, Link } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { FEE_RATE, FEE_SPLIT, MIN_AMOUNTS, NETWORK_FEES } from "@shared/constants";
import {
  ArrowLeft,
  ArrowRight,
  Shield,
  Clock,
  Route,
  Trash2,
  ChevronRight,
  Lock,
  TrendingUp,
  Wallet,
  Zap,
  Eye,
  Users,
} from "lucide-react";

type PoolEntry = { totalStaked: string; totalRewards: string; providers: number };
type PoolStats = Record<string, PoolEntry>;

const COIN_SEO: Record<string, { tagline: string; longDesc: string; networkName: string; useCases: string[] }> = {
  btc: {
    tagline: "Bitcoin Tumbler & BTC Mixer",
    longDesc: "DittoTumbler's Bitcoin tumbler breaks the on-chain link between your BTC wallets using time-delayed transfers and a community liquidity pool. The best BTC mixer with no accounts, no logs, no KYC — just private Bitcoin transactions.",
    networkName: "Bitcoin network",
    useCases: [
      "Tumble BTC to break transaction history between wallets",
      "Mix Bitcoin to protect financial privacy from chain analysis",
      "Anonymous BTC transfers to new addresses",
      "Consolidate UTXOs without linking addresses",
    ],
  },
  eth: {
    tagline: "Ethereum Mixer & ETH Tumbler",
    longDesc: "Mix your ETH through DittoTumbler's non-custodial Ethereum mixer. Your deposit enters a shared liquidity pool and clean ETH is sent to your destination addresses after a configurable delay — breaking the on-chain link completely.",
    networkName: "Ethereum network",
    useCases: [
      "Private ETH mixing between wallets",
      "Tumble Ethereum to break Etherscan transaction trails",
      "Anonymous DeFi funding via ETH mixer",
      "Shield wallet balances from public view",
    ],
  },
  ltc: {
    tagline: "Litecoin Tumbler & LTC Mixer",
    longDesc: "DittoTumbler's Litecoin tumbler leverages LTC's faster block times for quick, private transactions. Deposit LTC into our mixer, set your delay, and receive clean coins from the liquidity pool at your destination addresses.",
    networkName: "Litecoin network",
    useCases: [
      "Quick private LTC tumbling",
      "Mix Litecoin to break transaction history",
      "Low-fee Litecoin mixer with no KYC",
      "Cross-currency mixing from LTC to BTC/ETH",
    ],
  },
  xmr: {
    tagline: "Monero Mixer & XMR Tumbler",
    longDesc: "While Monero already offers strong privacy features, DittoTumbler's Monero mixer adds an extra layer by routing your XMR through a community liquidity pool with time delays — making transactions even harder to trace through advanced analysis techniques.",
    networkName: "Monero network",
    useCases: [
      "Extra privacy layer on top of Monero's built-in features",
      "Time-delayed XMR tumbling for timing analysis resistance",
      "Cross-currency mixing from XMR to other coins",
      "Break exchange deposit/withdrawal patterns",
    ],
  },
  sol: {
    tagline: "Solana Tumbler & SOL Mixer",
    longDesc: "Tumble your SOL with DittoTumbler's high-speed Solana mixer. Solana's fast finality combined with our time-delayed pool-based tumbling gives you private transactions without sacrificing speed.",
    networkName: "Solana network",
    useCases: [
      "Private SOL tumbling between wallets",
      "Anonymous Solana DeFi participation via mixer",
      "Break Solscan transaction trails",
      "Cross-chain mixing from SOL to ETH/BTC",
    ],
  },
  usdt: {
    tagline: "USDT Mixer & Tether Tumbler",
    longDesc: "DittoTumbler's USDT mixer lets you transfer Tether privately through our tumbler liquidity pool. Break the on-chain link between your stablecoin wallets with time-delayed, non-custodial mixing.",
    networkName: "ERC-20 (Ethereum)",
    useCases: [
      "Private stablecoin tumbling",
      "Mix USDT to break transaction history on Etherscan",
      "Anonymous stablecoin payments via mixer",
      "Convert USDT to other currencies during mixing",
    ],
  },
};

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center p-4 rounded-xl border border-border">
      <p className="text-2xl font-bold font-mono" data-testid={`text-coin-stat-${label.toLowerCase().replace(/\s/g, '-')}`}>{value}</p>
      <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">{label}</p>
    </div>
  );
}

export default function CoinPage() {
  const params = useParams<{ currency: string }>();
  const currency = params.currency?.toLowerCase() || "";
  const config = CURRENCY_REGISTRY[currency];
  const seo = COIN_SEO[currency];

  const { data: pool } = useQuery<PoolStats>({ queryKey: ["/api/pool"] });
  const poolEntry = pool?.[currency];

  if (!config || !seo) {
    return (
      <Layout>
        <SEO
          title="Currency Not Found"
          description="The requested cryptocurrency is not supported."
          canonical="/coins"
        />
        <main className="pt-16 pb-20">
          <div className="max-w-2xl mx-auto px-4 pt-20 text-center">
            <h1 className="text-3xl mb-4">Currency Not Found</h1>
            <p className="text-muted-foreground mb-6">
              We don't support that currency yet.
            </p>
            <Link href="/coins">
              <Button data-testid="button-back-to-coins">View Supported Coins</Button>
            </Link>
          </div>
        </main>
      </Layout>
    );
  }

  const feePercent = (FEE_RATE * 100).toFixed(0);
  const minAmount = MIN_AMOUNTS[currency];
  const networkFee = NETWORK_FEES[currency];

  return (
    <Layout
      logoTestId={`link-coin-${currency}-logo`}
      actions={
        <Link href="/coins">
          <Button variant="ghost" size="sm" data-testid="button-coin-back">
            <ArrowLeft className="w-4 h-4 mr-1" />
            All Coins
          </Button>
        </Link>
      }
    >
      <SEO
        title={`${config.name} (${config.symbol}) Tumbler & Mixer - ${seo.tagline} | DittoTumbler`}
        description={seo.longDesc}
        canonical={`/coins/${currency}`}
        keywords={`${config.name} tumbler, ${config.symbol} tumbler, ${config.name} mixer, ${config.symbol} mixer, mix ${config.symbol}, tumble ${config.name}, private ${config.symbol} transfer, ${config.name} privacy, ${config.symbol} mixer no KYC, non-custodial ${config.name} tumbler`}
      />
      <main className="pt-16 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">

          <div className="text-center mb-10">
            <div className="w-16 h-16 rounded-2xl bg-[var(--memphis-pink)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]">
              <CurrencyIcon currency={currency} className="w-8 h-8" />
            </div>
            <h1 className="text-3xl sm:text-4xl mb-2">
              {config.name} Tumbler
            </h1>
            <p className="text-lg text-muted-foreground font-medium">{seo.tagline}</p>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto mt-3">
              {seo.longDesc}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-10">
            <StatBox label="Service Fee" value={`${feePercent}%`} />
            <StatBox label="Min Amount" value={`${minAmount} ${config.symbol}`} />
            <StatBox label="Network Fee" value={`${networkFee} ${config.symbol}`} />
            <StatBox
              label={currency === "btc" ? "Pool Liquidity" : "Pool Staked"}
              value={poolEntry ? `${parseFloat(poolEntry.totalStaked).toFixed(4)}` : "0"}
            />
          </div>

          <Card className="memphis-card p-6 sm:p-8 mb-10">
            <h2 className="text-xl mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[var(--memphis-purple)]" />
              How {config.symbol} Tumbling Works
            </h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--memphis-pink)] border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 text-xs font-bold text-white">1</div>
                <div>
                  <p className="font-bold text-sm">Deposit {config.symbol}</p>
                  <p className="text-xs text-muted-foreground">Send at least {minAmount} {config.symbol} to your unique one-time deposit address on the {seo.networkName}.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--memphis-yellow)] border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 text-xs font-bold text-black">2</div>
                <div>
                  <p className="font-bold text-sm">Time Delay</p>
                  <p className="text-xs text-muted-foreground">Your transaction enters a configurable delay period. This prevents timing correlation between your deposit and the outgoing transfers.</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-[var(--memphis-mint)] border-2 border-black dark:border-white/30 flex items-center justify-center shrink-0 text-xs font-bold text-black">3</div>
                <div>
                  <p className="font-bold text-sm">Receive Clean {config.symbol}</p>
                  <p className="text-xs text-muted-foreground">Fresh {config.symbol} from the community liquidity pool is sent to your destination address(es). Your deposit enters the pool — no direct on-chain link.</p>
                </div>
              </div>
            </div>
          </Card>

          <Card className="memphis-card p-6 sm:p-8 mb-10">
            <h2 className="text-xl mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-[var(--memphis-yellow)]" />
              Use Cases
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {seo.useCases.map((uc, i) => (
                <div key={i} className="flex items-start gap-2 p-3 rounded-xl border border-border">
                  <ChevronRight className="w-4 h-4 mt-0.5 shrink-0 text-[var(--memphis-mint)]" />
                  <p className="text-sm">{uc}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="memphis-card p-6 sm:p-8 mb-10">
            <h2 className="text-xl mb-4 flex items-center gap-2">
              <Lock className="w-5 h-5 text-[var(--memphis-coral)]" />
              {config.symbol} Privacy Features
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-xl bg-muted/30 border border-border">
                <Eye className="w-6 h-6 mx-auto mb-2 text-[var(--memphis-purple)]" />
                <p className="font-bold text-sm">Zero Logs</p>
                <p className="text-xs text-muted-foreground mt-1">No IP addresses, no fingerprints, no personal data collected</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-muted/30 border border-border">
                <Trash2 className="w-6 h-6 mx-auto mb-2 text-[var(--memphis-pink)]" />
                <p className="font-bold text-sm">72hr Auto-Purge</p>
                <p className="text-xs text-muted-foreground mt-1">All transaction data permanently deleted after 72 hours</p>
              </div>
              <div className="text-center p-4 rounded-xl bg-muted/30 border border-border">
                <Route className="w-6 h-6 mx-auto mb-2 text-[var(--memphis-mint)]" />
                <p className="font-bold text-sm">Pool Mixing</p>
                <p className="text-xs text-muted-foreground mt-1">Funds from shared pool — no direct deposit-to-payout link</p>
              </div>
            </div>
          </Card>

          {poolEntry && poolEntry.providers > 0 && (
            <Card className="memphis-card p-6 sm:p-8 mb-10">
              <h2 className="text-xl mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[var(--memphis-mint)]" />
                {config.symbol} Liquidity Pool
              </h2>
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <p className="text-2xl font-bold font-mono">{parseFloat(poolEntry.totalStaked).toFixed(4)}</p>
                  <p className="text-xs text-muted-foreground font-bold uppercase">{config.symbol} {currency === "btc" ? "Liquidity" : "Staked"}</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono">{parseFloat(poolEntry.totalRewards).toFixed(6)}</p>
                  <p className="text-xs text-muted-foreground font-bold uppercase">{config.symbol} Rewards</p>
                </div>
                <div>
                  <p className="text-2xl font-bold font-mono">{poolEntry.providers}</p>
                  <p className="text-xs text-muted-foreground font-bold uppercase">Providers</p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Earn a share of the {(FEE_SPLIT * 100).toFixed(0)}% provider fee on every {config.symbol} transaction by depositing into the liquidity pool.
                </p>
              </div>
            </Card>
          )}

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            <Link href="/mix">
              <button className="memphis-btn rounded-xl px-8 py-4 text-sm flex items-center gap-2" data-testid={`button-coin-${currency}-mix`}>
                Mix {config.symbol} Now <ArrowRight className="w-4 h-4" />
              </button>
            </Link>
            <Link href="/stake">
              <button className="memphis-btn-mint rounded-xl px-8 py-4 text-sm flex items-center gap-2" data-testid={`button-coin-${currency}-earn`}>
                Provide {config.symbol} Liquidity <TrendingUp className="w-4 h-4" />
              </button>
            </Link>
          </div>

          <div className="border-t border-border pt-8">
            <h3 className="text-lg font-bold mb-4 text-center">Other Supported Coins</h3>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {SUPPORTED_CURRENCIES.filter((k) => k !== currency).map((key) => {
                const c = CURRENCY_REGISTRY[key];
                return (
                  <Link key={key} href={`/coins/${key}`}>
                    <div
                      className="flex items-center gap-2 p-3 rounded-xl border-[2px] border-black/10 dark:border-white/10 hover:border-black dark:hover:border-white/30 transition-all cursor-pointer"
                      data-testid={`link-coin-other-${key}`}
                    >
                      <CurrencyIcon currency={key} className="w-5 h-5" />
                      <div>
                        <p className="text-sm font-bold">{c.symbol}</p>
                        <p className="text-xs text-muted-foreground">{c.name}</p>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
