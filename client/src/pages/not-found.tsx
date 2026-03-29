import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CoinShakerLogo } from "@/components/logo";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background grid-bg flex flex-col items-center justify-center px-4 relative memphis-triangles">
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <svg className="absolute top-20 left-12 w-16 h-16 text-primary/10" viewBox="0 0 48 48"><polygon points="24,4 44,40 4,40" fill="currentColor" /></svg>
        <svg className="absolute bottom-32 right-16 w-10 h-10 retro-orange-accent opacity-15" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="currentColor" /></svg>
        <svg className="absolute top-40 right-24 w-8 h-8 retro-turquoise-accent opacity-10" viewBox="0 0 32 32"><rect x="4" y="4" width="24" height="24" fill="currentColor" /></svg>
      </div>
      <CoinShakerLogo className="w-12 h-12 text-primary mb-4 relative z-10" />
      <h1 className="text-6xl font-bold mb-2 font-mono relative z-10 gradient-text">404</h1>
      <p className="text-muted-foreground mb-6 font-mono uppercase tracking-wider relative z-10">This page doesn't exist</p>
      <Link href="/">
        <Button data-testid="button-404-home" className="relative z-10 retro-orange-btn">
          <Home className="w-4 h-4 mr-1" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
