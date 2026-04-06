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
import AdminPage from "@/pages/admin";
import HowItWorksPage from "@/pages/how-it-works";
import CoinsPage from "@/pages/coins";
import CoinPage from "@/pages/coin";
import TermsPage from "@/pages/terms";
import PrivacyPage from "@/pages/privacy";
import SuperAdminPage from "@/pages/superadmin";
import NotFound from "@/pages/not-found";
import { ChatWidget } from "@/components/chat-widget";
import { ConsentBanner } from "@/components/consent-banner";

function Router() {
  return (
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
            <ChatWidget />
          </TooltipProvider>
        </QueryClientProvider>
      </WalletProvider>
    </ThemeProvider>
  );
}

export default App;
