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
import NotFound from "@/pages/not-found";
import { ChatWidget } from "@/components/chat-widget";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/mix" component={MixPage} />
      <Route path="/status" component={StatusPage} />
      <Route path="/stake" component={StakePage} />
      <Route path="/how-it-works" component={HowItWorksPage} />
      <Route path="/admin" component={AdminPage} />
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
