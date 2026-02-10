import { Link, useLocation } from "wouter";
import { usePosStore } from "@/lib/mock-db";
import { cn } from "@/lib/utils";
import { Wifi, WifiOff, RefreshCw, LayoutGrid, Monitor, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/toaster";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { stationId, isOnline, toggleOnline, syncQueue, processSyncQueue } = usePosStore();
  
  const pendingEvents = syncQueue.filter(e => e.status === 'PENDING').length;

  return (
    <div className="min-h-screen bg-background font-sans text-foreground flex flex-col">
      {/* Header */}
      <header className="border-b bg-card px-6 py-3 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-4">
          <Link href="/">
            <div className="font-mono font-bold text-lg tracking-tight flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
              <div className="h-8 w-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground">
                POS
              </div>
              <span>ResilientSys</span>
            </div>
          </Link>
          
          <div className="h-6 w-px bg-border mx-2" />
          
          <div className="flex items-center gap-1 text-sm text-muted-foreground bg-muted/50 px-3 py-1 rounded-full border">
            {stationId === 'cashier' && <Monitor className="w-4 h-4" />}
            {stationId.startsWith('scale') && <Scale className="w-4 h-4" />}
            <span className="capitalize font-medium">{stationId}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Sync Status */}
          <div className="flex items-center gap-2 mr-4">
            <span className="text-xs font-medium text-muted-foreground tabular-nums">
              {pendingEvents} Pending
            </span>
            <Button 
              variant="outline" 
              size="icon" 
              className={cn("h-8 w-8", pendingEvents === 0 && "opacity-50")}
              onClick={() => processSyncQueue()}
              disabled={!isOnline || pendingEvents === 0}
            >
              <RefreshCw className={cn("w-3.5 h-3.5", pendingEvents > 0 && isOnline && "animate-spin")} />
            </Button>
          </div>

          {/* Network Toggle */}
          <Button 
            variant={isOnline ? "outline" : "destructive"} 
            size="sm"
            onClick={toggleOnline}
            className="gap-2 transition-colors"
          >
            {isOnline ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
            {isOnline ? "Online" : "Offline Mode"}
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 relative overflow-hidden flex flex-col">
        {children}
      </main>
      
      <Toaster />
    </div>
  );
}
