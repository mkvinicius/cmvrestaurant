import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAppStore } from "@/lib/store";
import { Monitor, Scale, ArrowRight, Package, ChefHat, Users, BarChart3 } from "lucide-react";
import { useLocation } from "wouter";

export default function Dashboard() {
  const { setStationId } = useAppStore();
  const [, setLocation] = useLocation();

  const handleSelectStation = (id: 'cashier' | 'scale1' | 'scale2') => {
    setStationId(id);
    setLocation(id === 'cashier' ? '/cashier' : '/scale');
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-muted/20">
        <div className="max-w-4xl w-full space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight" data-testid="text-title">RestaurantOS</h1>
            <p className="text-muted-foreground text-lg">
              Select a terminal to start or navigate to a management module.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card
              className="group cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all"
              onClick={() => handleSelectStation('cashier')}
              data-testid="card-cashier"
            >
              <CardHeader>
                <Monitor className="w-12 h-12 text-primary mb-2" />
                <CardTitle>Cashier Station</CardTitle>
                <CardDescription>Process payments & manage orders</CardDescription>
              </CardHeader>
              <CardContent>
                <Button className="w-full group-hover:bg-primary/90" variant="outline" data-testid="button-launch-cashier">
                  Launch Cashier <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale1')}
                data-testid="card-scale1"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-8 h-8 text-primary" />
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">SCALE-01</span>
                  </div>
                  <CardTitle className="mt-2">Scale Terminal #1</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="secondary" data-testid="button-select-scale1">Select</Button>
                </CardContent>
              </Card>

              <Card
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale2')}
                data-testid="card-scale2"
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-8 h-8 text-primary" />
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">SCALE-02</span>
                  </div>
                  <CardTitle className="mt-2">Scale Terminal #2</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="secondary" data-testid="button-select-scale2">Select</Button>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/inventory')} data-testid="card-inventory">
              <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                <Package className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm font-medium">Inventory</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/kitchen')} data-testid="card-kitchen">
              <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                <ChefHat className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm font-medium">Kitchen</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/customers')} data-testid="card-customers">
              <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                <Users className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm font-medium">Customers</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/closing')} data-testid="card-closing">
              <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                <BarChart3 className="w-6 h-6 text-muted-foreground" />
                <span className="text-sm font-medium">Daily Closing</span>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
