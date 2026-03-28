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
    <div className="min-h-screen bg-background grid-bg">
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer" data-testid={logoTestId}>
                <CoinShakerLogo className="w-6 h-6 text-primary" />
                <span className="font-bold text-lg tracking-tight">BulldogBlender</span>
              </div>
            </Link>
            <Link href="/stake">
              <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-nav-stake">
                Stake
              </span>
            </Link>
            <a href="/coinshaker-whitepaper.pdf" download="bulldogblender-whitepaper.pdf" className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-nav-whitepaper">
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
