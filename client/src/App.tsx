import { Suspense, lazy } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { WalletProvider } from "@/hooks/use-wallet";
import Home from "@/pages/home";
import MixPage from "@/pages/mix";
import StatusPage from "@/pages/status";
import StakePage from "@/pages/stake";
import NotFound from "@/pages/not-found";
import { ChatWidget } from "@/components/chat-widget";
import { ConnectionChooserGlobal } from "@/components/connection-chooser-global";
import { ConsentBanner } from "@/components/consent-banner";

const AdminPage = lazy(() => import("@/pages/admin"));
const HowItWorksPage = lazy(() => import("@/pages/how-it-works"));
const CoinsPage = lazy(() => import("@/pages/coins"));
const CoinPage = lazy(() => import("@/pages/coin"));
const TermsPage = lazy(() => import("@/pages/terms"));
const PrivacyPage = lazy(() => import("@/pages/privacy"));
const SuperAdminPage = lazy(() => import("@/pages/superadmin"));

function LazyFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<LazyFallback />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/mix" component={MixPage} />
        <Route path="/status" component={StatusPage} />
        <Route path="/stake" component={StakePage} />
        <Route path="/how-it-works" component={HowItWorksPage} />
        <Route path="/coins" component={CoinsPage} />
        <Route path="/coins/:currency" component={CoinPage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/terms" component={TermsPage} />
        <Route path="/privacy" component={PrivacyPage} />
        <Route path="/superadmin" component={SuperAdminPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ThemeProvider>
      <WalletProvider>
        <QueryClientProvider client={queryClient}>
          <TooltipProvider>
            <Toaster />
            <Router />
            <ConnectionChooserGlobal />
            <ChatWidget />
            <ConsentBanner />
          </TooltipProvider>

        </QueryClientProvider>
      </WalletProvider>
    </ThemeProvider>
  );
}

export default App;
