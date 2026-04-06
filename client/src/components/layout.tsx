import { useState } from "react";
import { Link } from "wouter";
import { CoinShakerLogo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { WalletButton } from "@/components/wallet-button";
import { Menu, X } from "lucide-react";
import { SiGithub } from "react-icons/si";
import { SecurityBar } from "@/components/encryption-badge";
import type { ReactNode } from "react";

interface LayoutProps {
  children: ReactNode;
  actions?: ReactNode;
  logoTestId?: string;
}

const NAV_LINKS = [
  { href: "/coins", label: "Coins", hoverColor: "hover:text-[var(--memphis-yellow)]", testId: "link-nav-coins" },
];

export function Layout({ children, actions, logoTestId = "link-logo" }: LayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-xl" style={{ borderBottom: '3px solid transparent', borderImage: 'linear-gradient(90deg, var(--memphis-pink), var(--memphis-purple), var(--memphis-mint)) 1' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-5">
            <Link href="/">
              <div className="flex items-center gap-2.5 cursor-pointer" data-testid={logoTestId}>
                <CoinShakerLogo className="w-9 h-9 rounded-lg" />
                <span className="font-bold text-xl tracking-tight"><span className="text-foreground">Ditto</span><span className="text-[var(--memphis-mint)]">Coin</span></span>
              </div>
            </Link>
            <div className="hidden md:flex items-center gap-5">
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span className={`text-sm font-bold uppercase tracking-wider text-muted-foreground ${link.hoverColor} transition-colors cursor-pointer`} data-testid={link.testId}>
                    {link.label}
                  </span>
                </Link>
              ))}
              <a href="/dittocoin-whitepaper.pdf" download="dittocoin-whitepaper.pdf" className="text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-mint)] transition-colors cursor-pointer" data-testid="link-nav-whitepaper">
                Whitepaper
              </a>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/stake">
              <span className="hidden md:inline-flex items-center memphis-btn-mint rounded-xl px-5 text-sm h-9 font-bold uppercase tracking-wider cursor-pointer" data-testid="link-nav-earn">
                Earn
              </span>
            </Link>
            <div className="hidden sm:flex items-center gap-2">
              <WalletButton />
            </div>
            <a
              href="https://github.com/thekiefthief/dittocoin"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:flex items-center p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              data-testid="link-nav-github"
              aria-label="GitHub"
            >
              <SiGithub className="w-4 h-4" />
            </a>
            <ThemeToggle />
            {actions}
            <button
              className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors"
              onClick={() => setMenuOpen(!menuOpen)}
              data-testid="button-mobile-menu"
              aria-label="Toggle menu"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="md:hidden border-t border-border bg-background/98 backdrop-blur-md">
            <div className="max-w-6xl mx-auto px-4 py-4 space-y-3">
              {NAV_LINKS.map((link) => (
                <Link key={link.href} href={link.href}>
                  <span
                    className={`block text-sm font-bold uppercase tracking-wider text-muted-foreground ${link.hoverColor} transition-colors cursor-pointer py-2`}
                    data-testid={`${link.testId}-mobile`}
                    onClick={() => setMenuOpen(false)}
                  >
                    {link.label}
                  </span>
                </Link>
              ))}
              <a
                href="/dittocoin-whitepaper.pdf"
                download="dittocoin-whitepaper.pdf"
                className="block text-sm font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-mint)] transition-colors cursor-pointer py-2"
                data-testid="link-nav-whitepaper-mobile"
                onClick={() => setMenuOpen(false)}
              >
                Whitepaper
              </a>
              <Link href="/stake">
                <span
                  className="inline-flex items-center memphis-btn-mint rounded-xl px-5 text-sm h-9 font-bold uppercase tracking-wider cursor-pointer mt-1"
                  data-testid="link-nav-earn-mobile"
                  onClick={() => setMenuOpen(false)}
                >
                  Earn
                </span>
              </Link>
              <div className="pt-2 border-t border-border sm:hidden">
                <WalletButton />
              </div>
            </div>
          </div>
        )}
      </nav>
      <SecurityBar />
      {children}
      <footer className="py-8 px-4 sm:px-6 bg-gradient-to-b from-transparent to-[#f8f5ff] dark:to-[#0d0820] relative" style={{ borderTop: '3px solid transparent', borderImage: 'linear-gradient(90deg, var(--memphis-mint), var(--memphis-purple), var(--memphis-pink)) 1' }}>
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <CoinShakerLogo className="w-7 h-7 rounded-lg" />
            <span className="font-bold text-lg"><span className="text-foreground">Ditto</span><span className="text-[var(--memphis-mint)]">Coin</span></span>
          </div>
          <div className="flex items-center flex-wrap justify-center sm:justify-end gap-x-5 gap-y-2">
            <Link href="/how-it-works">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-purple)] transition-colors cursor-pointer" data-testid="link-footer-how-it-works">
                Under the Hood
              </span>
            </Link>
            <a href="/dittocoin-whitepaper.pdf" download="dittocoin-whitepaper.pdf" className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-mint)] transition-colors cursor-pointer" data-testid="link-footer-whitepaper">
              Whitepaper
            </a>
            <Link href="/terms">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-yellow)] transition-colors cursor-pointer" data-testid="link-footer-terms">
                Terms
              </span>
            </Link>
            <Link href="/privacy">
              <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-[var(--memphis-pink)] transition-colors cursor-pointer" data-testid="link-footer-privacy">
                Privacy
              </span>
            </Link>
            <a
              href="https://github.com/thekiefthief/dittocoin"
              target="_blank"
              rel="noopener noreferrer"
              className="text-muted-foreground hover:text-foreground transition-colors"
              data-testid="link-footer-github"
              aria-label="GitHub"
            >
              <SiGithub className="w-5 h-5" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
