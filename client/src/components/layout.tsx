import { Link, useLocation } from "wouter";
import { useAppStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Wifi, WifiOff, RefreshCw, LayoutGrid, Monitor, Scale, Package, ChefHat, Users, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster";
import { useEffect } from "react";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { stationId, isOnline, setOnline, syncQueue, processSyncQueue } = useAppStore();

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

  const navItems = [
    { href: "/", label: "Terminal", icon: LayoutGrid },
    { href: "/cashier", label: "Cashier", icon: Monitor },
    { href: "/scale", label: "Scale", icon: Scale },
    { href: "/inventory", label: "Inventory", icon: Package },
    { href: "/kitchen", label: "Kitchen", icon: ChefHat },
    { href: "/customers", label: "Customers", icon: Users },
    { href: "/closing", label: "Closing", icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-background font-sans text-foreground flex flex-col">
      <header className="border-b bg-card px-4 py-2 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <Link href="/">
            <div className="font-mono font-bold text-lg tracking-tight flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity" data-testid="link-home">
              <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground text-xs font-bold">
                OS
              </div>
              <span>RestaurantOS</span>
            </div>
          </Link>

          <div className="h-6 w-px bg-border mx-1" />

          <nav className="flex items-center gap-1">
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
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded-full border">
            {stationId === 'cashier' && <Monitor className="w-3 h-3" />}
            {stationId.startsWith('scale') && <Scale className="w-3 h-3" />}
            <span className="capitalize font-medium">{stationId}</span>
          </div>

          {pendingEvents > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-medium text-muted-foreground tabular-nums">
                {pendingEvents} pending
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
            "flex items-center gap-1.5 px-2 py-1 rounded-full text-xs font-medium border",
            isOnline
              ? "bg-green-500/10 text-green-700 border-green-500/20"
              : "bg-red-500/10 text-red-700 border-red-500/20"
          )}>
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            {isOnline ? "Online" : "Offline"}
          </div>
        </div>
      </header>

      <main className="flex-1 relative overflow-hidden flex flex-col">
        {children}
      </main>

      <Toaster />
    </div>
  );
}
