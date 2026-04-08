import { Link } from "wouter";
import { Helmet } from "react-helmet-async";
import { Button } from "@/components/ui/button";
import { DittoLogo } from "@/components/logo";
import { Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <Helmet>
        <meta name="robots" content="noindex, nofollow" />
        <title>Page Not Found | DittoTumbler</title>
      </Helmet>
      <DittoLogo className="w-14 h-14 mb-6" />
      <h1 className="text-7xl font-bold mb-3 gradient-text">404</h1>
      <p className="text-muted-foreground mb-8 text-lg">This page doesn't exist</p>
      <Link href="/">
        <Button data-testid="button-404-home" size="lg">
          <Home className="w-4 h-4 mr-2" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
