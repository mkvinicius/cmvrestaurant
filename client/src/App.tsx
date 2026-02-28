import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Cashier from "@/pages/cashier";
import ScaleTerminal from "@/pages/scale";
import Inventory from "@/pages/inventory";
import Kitchen from "@/pages/kitchen";
import Customers from "@/pages/customers";
import Closing from "@/pages/closing";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/cashier" component={Cashier} />
      <Route path="/scale" component={ScaleTerminal} />
      <Route path="/inventory" component={Inventory} />
      <Route path="/kitchen" component={Kitchen} />
      <Route path="/customers" component={Customers} />
      <Route path="/closing" component={Closing} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
