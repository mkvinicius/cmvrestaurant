import { Layout } from "@/components/layout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { usePosStore } from "@/lib/mock-db";
import { Monitor, Scale, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";

export default function Dashboard() {
  const { setStationId } = usePosStore();
  const [, setLocation] = useLocation();

  const handleSelectStation = (id: 'cashier' | 'scale1' | 'scale2') => {
    setStationId(id);
    setLocation(id === 'cashier' ? '/cashier' : '/scale');
  };

  return (
    <Layout>
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-muted/20">
        <div className="max-w-2xl w-full space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold tracking-tight">Select Terminal</h1>
            <p className="text-muted-foreground text-lg">
              Identify this device to start the session.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card 
              className="group cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all"
              onClick={() => handleSelectStation('cashier')}
            >
              <CardHeader>
                <Monitor className="w-12 h-12 text-primary mb-2" />
                <CardTitle>Cashier Station</CardTitle>
                <CardDescription>Local Server • Master Terminal</CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Process Payments</li>
                  <li>• Manage Orders</li>
                  <li>• System Admin</li>
                </ul>
                <Button className="w-full mt-6 group-hover:bg-primary/90" variant="outline">
                  Launch Cashier <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </CardContent>
            </Card>

            <div className="space-y-6">
              <Card 
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale1')}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-8 h-8 text-primary" />
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">ID: SCALE-01</span>
                  </div>
                  <CardTitle className="mt-2">Scale Terminal #1</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="secondary">Select</Button>
                </CardContent>
              </Card>

              <Card 
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale2')}
              >
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-8 h-8 text-primary" />
                    <span className="text-xs font-mono bg-muted px-2 py-1 rounded">ID: SCALE-02</span>
                  </div>
                  <CardTitle className="mt-2">Scale Terminal #2</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button className="w-full" variant="secondary">Select</Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
