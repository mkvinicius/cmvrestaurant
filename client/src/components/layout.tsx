import { Link, useLocation } from "wouter";
import { useAppStore } from "@/lib/store";
import { useAuth, hasModuleAccess } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import { Wifi, WifiOff, RefreshCw, LayoutGrid, Monitor, Scale, Package, ChefHat, Users, BarChart3, Menu, X, LogOut, UserCircle, Shield, DollarSign, UserCog, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster";
import { useEffect, useState } from "react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { stationId, isOnline, setOnline, syncQueue, processSyncQueue } = useAppStore();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const pendingEvents = syncQueue.filter(e => e.status === 'PENDING').length;

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    setOnline(navigator.onLine);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setOnline]);

  useEffect(() => {
    if (isOnline && pendingEvents > 0) {
      processSyncQueue();
    }
  }, [isOnline, pendingEvents, processSyncQueue]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location]);

  const allNavItems = [
    { href: "/", label: "Terminal", icon: LayoutGrid, module: null },
    { href: "/cashier", label: "Caixa", icon: Monitor, module: "cashier" },
    { href: "/scale", label: "Balança", icon: Scale, module: "scale" },
    { href: "/inventory", label: "Estoque", icon: Package, module: "inventory" },
    { href: "/kitchen", label: "Cozinha", icon: ChefHat, module: "kitchen" },
    { href: "/customers", label: "Clientes", icon: Users, module: "customers" },
    { href: "/closing", label: "Fechamento", icon: BarChart3, module: "closing" },
    { href: "/financeiro", label: "Financeiro", icon: DollarSign, module: "financeiro" },
    { href: "/rh", label: "RH", icon: UserCog, module: "rh" },
    { href: "/patrimonio", label: "Patrimônio", icon: ClipboardList, module: "patrimonio" },
    ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin", icon: Shield, module: null }] : []),
  ];

  const navItems = allNavItems.filter(item =>
    item.module === null || hasModuleAccess(user, item.module)
  );

  return (
    <div className="min-h-screen bg-background font-sans text-foreground flex flex-col">
      <header className="border-b bg-card px-3 md:px-4 py-2 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2 md:gap-3">
          <Link href="/">
            <div className="font-mono font-bold text-base md:text-lg tracking-tight flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" data-testid="link-home">
              <div className="h-7 w-7 md:h-8 md:w-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground text-[10px] md:text-xs font-bold">
                OS
              </div>
              <span className="hidden sm:inline">RestaurantOS</span>
            </div>
          </Link>

          <div className="h-6 w-px bg-border mx-1 hidden md:block" />

          <nav className="hidden lg:flex items-center gap-1">
            {navItems.map(item => (
              <Link key={item.href} href={item.href}>
                <Button
                  variant={location === item.href ? "secondary" : "ghost"}
                  size="sm"
                  className={cn("gap-1.5 text-xs h-8", location === item.href && "font-semibold")}
                  data-testid={`nav-${item.label.toLowerCase()}`}
                >
                  <item.icon className="w-3.5 h-3.5" />
                  {item.label}
                </Button>
              </Link>
            ))}
          </nav>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            data-testid="button-mobile-menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </Button>
        </div>

        <div className="flex items-center gap-2 md:gap-3">
          <div className="hidden sm:flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full border">
            {stationId === 'cashier' && <Monitor className="w-3 h-3" />}
            {stationId.startsWith('scale') && <Scale className="w-3 h-3" />}
            <span className="capitalize font-medium">{stationId}</span>
          </div>

          {pendingEvents > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground tabular-nums hidden sm:inline">
                {pendingEvents}
              </span>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                onClick={() => processSyncQueue()}
                disabled={!isOnline}
              >
                <RefreshCw className={cn("w-3 h-3", pendingEvents > 0 && isOnline && "animate-spin")} />
              </Button>
            </div>
          )}

          <div className={cn(
            "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium border",
            isOnline
              ? "bg-green-500/10 text-green-700 border-green-500/20"
              : "bg-red-500/10 text-red-700 border-red-500/20"
          )}>
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span className="hidden sm:inline">{isOnline ? "Online" : "Offline"}</span>
          </div>

          {user && (
            <div className="flex items-center gap-1.5">
              <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground">
                <UserCircle className="w-3.5 h-3.5" />
                <span className="font-medium">{user.displayName || user.username}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                onClick={() => logout()}
                data-testid="button-logout"
                title="Sair"
              >
                <LogOut className="w-3.5 h-3.5" />
              </Button>
            </div>
          )}
        </div>
      </header>

      {mobileMenuOpen && (
        <div className="lg:hidden border-b bg-card px-3 py-2 flex flex-wrap gap-1 animate-in slide-in-from-top-1 duration-200 z-40">
          {navItems.map(item => (
            <Link key={item.href} href={item.href}>
              <Button
                variant={location === item.href ? "secondary" : "ghost"}
                size="sm"
                className={cn("gap-1.5 text-xs h-9 flex-1", location === item.href && "font-semibold")}
                data-testid={`nav-mobile-${item.label.toLowerCase()}`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Button>
            </Link>
          ))}
          {user && (
            <div className="w-full flex items-center justify-between pt-2 mt-1 border-t text-xs text-muted-foreground px-1">
              <span className="flex items-center gap-1.5">
                <UserCircle className="w-3.5 h-3.5" />
                {user.displayName || user.username}
                <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded uppercase font-semibold">{user.role}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1"
                onClick={() => logout()}
                data-testid="button-mobile-logout"
              >
                <LogOut className="w-3 h-3" />
                Sair
              </Button>
            </div>
          )}
        </div>
      )}

      <main className="flex-1 relative overflow-hidden flex flex-col">
        {children}
      </main>

      <Toaster />
    </div>
  );
}
