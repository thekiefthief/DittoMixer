import { Link } from "wouter";
import { CoinShakerLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { WalletButton } from "@/components/wallet-button";
import type { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
  actions?: ReactNode;
  logoTestId?: string;
}

export function Layout({ children, actions, logoTestId = "link-logo" }: LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b-3 border-black dark:border-white/20 bg-background/95 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-5">
            <Link href="/">
              <div className="flex items-center gap-2.5 cursor-pointer" data-testid={logoTestId}>
                <CoinShakerLogo className="w-9 h-9" />
                <span className="font-bold text-xl tracking-tight">CryptoShaker</span>
              </div>
            </Link>
            <Link href="/stake">
              <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-pink)] transition-colors cursor-pointer" data-testid="link-nav-stake">
                Earn
              </span>
            </Link>
            <Link href="/coins">
              <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-yellow)] transition-colors cursor-pointer" data-testid="link-nav-coins">
                Coins
              </span>
            </Link>
            <Link href="/how-it-works">
              <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-purple)] transition-colors cursor-pointer" data-testid="link-nav-how-it-works">
                Under the Hood
              </span>
            </Link>
            <a href="/cryptoshaker-whitepaper.pdf" download="cryptoshaker-whitepaper.pdf" className="text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-mint)] transition-colors cursor-pointer" data-testid="link-nav-whitepaper">
              Whitepaper
            </a>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <WalletButton />
            <ThemeToggle />
            {actions}
          </div>
        </div>
      </nav>
      {children}
    </div>
  );
}
