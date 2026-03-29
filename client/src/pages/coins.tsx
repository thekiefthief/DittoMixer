import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { CURRENCY_REGISTRY, SUPPORTED_CURRENCIES } from "@shared/currencies";
import { CurrencyIcon } from "@/components/currency-icon";
import { FEE_RATE, MIN_AMOUNTS, NETWORK_FEES } from "@shared/constants";
import { ArrowLeft, ArrowRight, Shield, Coins } from "lucide-react";

type PoolEntry = { totalStaked: string; totalRewards: string; providers: number };
type PoolStats = Record<string, PoolEntry>;

const COIN_TAGLINES: Record<string, string> = {
  btc: "The original cryptocurrency — anonymize BTC with time-delayed, pool-based transfers.",
  eth: "Anonymize Ethereum through our non-custodial liquidity pool with zero logs.",
  ltc: "Fast and affordable Litecoin anonymizing with configurable delays.",
  xmr: "Add an extra privacy layer on top of Monero's built-in features.",
  sol: "High-speed Solana anonymizing with community-funded liquidity.",
  usdt: "Private stablecoin transfers through our USDT liquidity pool.",
};

export default function CoinsPage() {
  const { data: pool } = useQuery<PoolStats>({ queryKey: ["/api/pool"] });

  return (
    <Layout
      logoTestId="link-coins-logo"
      actions={
        <Link href="/">
          <Button variant="ghost" size="sm" data-testid="button-coins-back-home">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Home
          </Button>
        </Link>
      }
    >
      <SEO
        title="Supported Cryptocurrencies - Bitcoin, Ethereum, Litecoin, Monero, Solana & USDT Anonymizer"
        description="CryptoShaker supports anonymizing for Bitcoin (BTC), Ethereum (ETH), Litecoin (LTC), Monero (XMR), Solana (SOL), and Tether (USDT). Non-custodial, zero-knowledge privacy for all major cryptocurrencies."
        canonical="/coins"
        keywords="cryptocurrency anonymizer, Bitcoin anonymizer, Ethereum anonymizer, Litecoin anonymizer, Monero anonymizer, Solana anonymizer, USDT anonymizer, multi-currency anonymizer, crypto privacy, non-custodial anonymizer"
      />
      <main className="pt-16 pb-20">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 sm:pt-12">

          <div className="text-center mb-10">
            <div className="w-14 h-14 rounded-xl bg-[var(--memphis-yellow)] border-[3px] border-black dark:border-white/30 flex items-center justify-center mx-auto mb-4 shadow-[4px_4px_0_#000] dark:shadow-[4px_4px_0_rgba(255,255,255,0.1)]">
              <Coins className="w-7 h-7 text-black" />
            </div>
            <h1 className="text-3xl sm:text-4xl mb-3">Supported Coins</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              CryptoShaker supports {SUPPORTED_CURRENCIES.length} major cryptocurrencies for private, non-custodial anonymizing.
              Each currency has its own dedicated liquidity pool and configurable anonymizing parameters.
            </p>
          </div>

          <div className="space-y-4">
            {SUPPORTED_CURRENCIES.map((key) => {
              const config = CURRENCY_REGISTRY[key];
              const entry = pool?.[key];
              const tagline = COIN_TAGLINES[key] || "";

              return (
                <Link key={key} href={`/coins/${key}`}>
                  <Card
                    className="memphis-card p-5 sm:p-6 cursor-pointer hover:translate-y-[-2px] transition-transform"
                    data-testid={`card-coin-${key}`}
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-muted/50 border-2 border-border flex items-center justify-center shrink-0">
                        <CurrencyIcon currency={key} className="w-6 h-6" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h2 className="text-lg font-bold">{config.name}</h2>
                          <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
                            {config.symbol}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">{tagline}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                          <span>
                            Fee: <span className="font-mono font-bold text-foreground">{(FEE_RATE * 100).toFixed(0)}%</span>
                          </span>
                          <span>
                            Min: <span className="font-mono font-bold text-foreground">{MIN_AMOUNTS[key]} {config.symbol}</span>
                          </span>
                          <span>
                            Net Fee: <span className="font-mono font-bold text-foreground">{NETWORK_FEES[key]} {config.symbol}</span>
                          </span>
                          {entry && parseFloat(entry.totalStaked) > 0 && (
                            <span>
                              Pool: <span className="font-mono font-bold text-foreground">{parseFloat(entry.totalStaked).toFixed(4)} {config.symbol}</span>
                            </span>
                          )}
                        </div>
                      </div>
                      <ArrowRight className="w-5 h-5 text-muted-foreground shrink-0 mt-1" />
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>

          <div className="mt-10 rounded-xl border-[3px] border-black dark:border-white/20 bg-muted/30 p-6 text-center">
            <Shield className="w-8 h-8 mx-auto mb-3 text-[var(--memphis-purple)]" />
            <h3 className="text-lg font-bold mb-2">Same Privacy, Every Coin</h3>
            <p className="text-sm text-muted-foreground max-w-lg mx-auto mb-4">
              All currencies share the same zero-knowledge architecture: no logs, no accounts,
              72-hour auto-purge, and pool-based anonymizing. Your privacy doesn't depend on which coin you choose.
            </p>
            <Link href="/how-it-works">
              <button className="memphis-btn-mint rounded-xl px-6 py-3 text-sm" data-testid="button-coins-how-it-works">
                See How It Works
              </button>
            </Link>
          </div>
        </div>
      </main>
    </Layout>
  );
}
