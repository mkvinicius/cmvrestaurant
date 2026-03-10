import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth, hasModuleAccess } from "@/hooks/use-auth";
import { Loader2, ShieldAlert } from "lucide-react";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import Cashier from "@/pages/cashier";
import ScaleTerminal from "@/pages/scale";
import Inventory from "@/pages/inventory";
import Kitchen from "@/pages/kitchen";
import Customers from "@/pages/customers";
import Closing from "@/pages/closing";
import AdminPage from "@/pages/admin";
import Financeiro from "@/pages/financeiro";
import RH from "@/pages/rh";
import Patrimonio from "@/pages/patrimonio";
import LoginPage from "@/pages/login";
import PortalPage from "@/pages/portal";
import CustomerApp from "@/pages/customer-app";
import { Layout } from "@/components/layout";

function AccessDenied() {
  return (
    <Layout>
      <div className="flex-1 flex items-center justify-center p-8">
        <div className="text-center space-y-3">
          <ShieldAlert className="w-12 h-12 mx-auto text-destructive" />
          <h2 className="text-xl font-bold">Acesso Negado</h2>
          <p className="text-muted-foreground text-sm">Voce nao tem permissao para acessar este modulo.</p>
        </div>
      </div>
    </Layout>
  );
}

function ProtectedModule({ moduleName, component: Component }: { moduleName: string; component: React.ComponentType }) {
  const { user } = useAuth();
  if (!hasModuleAccess(user, moduleName)) return <AccessDenied />;
  return <Component />;
}

function ProtectedRouter() {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-muted/20">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/cashier">{() => <ProtectedModule moduleName="cashier" component={Cashier} />}</Route>
      <Route path="/scale">{() => <ProtectedModule moduleName="scale" component={ScaleTerminal} />}</Route>
      <Route path="/inventory">{() => <ProtectedModule moduleName="inventory" component={Inventory} />}</Route>
      <Route path="/kitchen">{() => <ProtectedModule moduleName="kitchen" component={Kitchen} />}</Route>
      <Route path="/customers">{() => <ProtectedModule moduleName="customers" component={Customers} />}</Route>
      <Route path="/closing">{() => <ProtectedModule moduleName="closing" component={Closing} />}</Route>
      <Route path="/financeiro">{() => <ProtectedModule moduleName="financeiro" component={Financeiro} />}</Route>
      <Route path="/rh">{() => <ProtectedModule moduleName="rh" component={RH} />}</Route>
      <Route path="/patrimonio">{() => <ProtectedModule moduleName="patrimonio" component={Patrimonio} />}</Route>
      <Route path="/admin" component={AdminPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Switch>
          <Route path="/portal" component={PortalPage} />
          <Route path="/app" component={CustomerApp} />
          <Route>
            <AuthProvider>
              <ProtectedRouter />
            </AuthProvider>
          </Route>
        </Switch>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
