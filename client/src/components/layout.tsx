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
      <nav className="fixed top-0 left-0 right-0 z-50 border-b-[3px] border-border bg-background/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-2">
          <div className="flex items-center gap-4">
            <Link href="/">
              <div className="flex items-center gap-2 cursor-pointer" data-testid={logoTestId}>
                <CoinShakerLogo className="w-6 h-6 text-primary" />
                <span className="font-mono font-bold text-lg tracking-tight uppercase">BulldogBlender</span>
              </div>
            </Link>
            <Link href="/stake">
              <span className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer uppercase tracking-wider border-b-2 border-transparent hover:border-primary pb-0.5" data-testid="link-nav-stake">
                Stake
              </span>
            </Link>
            <a href="/coinshaker-whitepaper.pdf" download="bulldogblender-whitepaper.pdf" className="text-sm font-semibold text-muted-foreground hover:text-primary transition-colors cursor-pointer uppercase tracking-wider border-b-2 border-transparent hover:border-primary pb-0.5" data-testid="link-nav-whitepaper">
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
