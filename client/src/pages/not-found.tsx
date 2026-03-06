import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Shuffle, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background grid-bg flex flex-col items-center justify-center px-4">
      <Shuffle className="w-12 h-12 text-primary mb-4" />
      <h1 className="text-4xl font-bold mb-2">404</h1>
      <p className="text-muted-foreground mb-6">This page doesn't exist</p>
      <Link href="/">
        <Button data-testid="button-404-home">
          <Home className="w-4 h-4 mr-1" />
          Back to Home
        </Button>
      </Link>
    </div>
  );
}
