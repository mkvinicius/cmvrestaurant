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
      <div className="flex-1 flex flex-col items-center justify-center p-4 md:p-8 bg-muted/20 overflow-y-auto">
        <div className="max-w-4xl w-full space-y-6 md:space-y-8">
          <div className="text-center space-y-2">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight" data-testid="text-title">RestaurantOS</h1>
            <p className="text-muted-foreground text-sm md:text-lg">
              Selecione um terminal ou navegue para um módulo de gestão.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
            <Card
              className="group cursor-pointer hover:border-primary/50 hover:shadow-lg transition-all"
              onClick={() => handleSelectStation('cashier')}
              data-testid="card-cashier"
            >
              <CardHeader className="p-4 md:p-6">
                <Monitor className="w-10 h-10 md:w-12 md:h-12 text-primary mb-2" />
                <CardTitle className="text-lg md:text-xl">Caixa</CardTitle>
                <CardDescription>Processar pagamentos e gerenciar pedidos</CardDescription>
              </CardHeader>
              <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
                <Button className="w-full group-hover:bg-primary/90" variant="outline" data-testid="button-launch-cashier">
                  Abrir Caixa <ArrowRight className="ml-2 w-4 h-4" />
                </Button>
              </CardContent>
            </Card>

            <div className="grid grid-cols-2 md:grid-cols-1 gap-4 md:gap-6">
              <Card
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale1')}
                data-testid="card-scale1"
              >
                <CardHeader className="p-4 md:p-6 pb-2 md:pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-7 h-7 md:w-8 md:h-8 text-primary" />
                    <span className="text-[10px] md:text-xs font-mono bg-muted px-1.5 md:px-2 py-1 rounded">BAL-01</span>
                  </div>
                  <CardTitle className="mt-2 text-base md:text-lg">Balança #1</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
                  <Button className="w-full" variant="secondary" data-testid="button-select-scale1">Selecionar</Button>
                </CardContent>
              </Card>

              <Card
                className="group cursor-pointer hover:border-primary/50 hover:shadow-md transition-all"
                onClick={() => handleSelectStation('scale2')}
                data-testid="card-scale2"
              >
                <CardHeader className="p-4 md:p-6 pb-2 md:pb-3">
                  <div className="flex justify-between items-start">
                    <Scale className="w-7 h-7 md:w-8 md:h-8 text-primary" />
                    <span className="text-[10px] md:text-xs font-mono bg-muted px-1.5 md:px-2 py-1 rounded">BAL-02</span>
                  </div>
                  <CardTitle className="mt-2 text-base md:text-lg">Balança #2</CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 md:p-6 md:pt-0">
                  <Button className="w-full" variant="secondary" data-testid="button-select-scale2">Selecionar</Button>
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/inventory')} data-testid="card-inventory">
              <CardContent className="p-3 md:p-4 flex flex-col items-center gap-1.5 md:gap-2 text-center">
                <Package className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground" />
                <span className="text-xs md:text-sm font-medium">Estoque</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/kitchen')} data-testid="card-kitchen">
              <CardContent className="p-3 md:p-4 flex flex-col items-center gap-1.5 md:gap-2 text-center">
                <ChefHat className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground" />
                <span className="text-xs md:text-sm font-medium">Cozinha</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/customers')} data-testid="card-customers">
              <CardContent className="p-3 md:p-4 flex flex-col items-center gap-1.5 md:gap-2 text-center">
                <Users className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground" />
                <span className="text-xs md:text-sm font-medium">Clientes</span>
              </CardContent>
            </Card>
            <Card className="cursor-pointer hover:border-primary/30 transition-all" onClick={() => setLocation('/closing')} data-testid="card-closing">
              <CardContent className="p-3 md:p-4 flex flex-col items-center gap-1.5 md:gap-2 text-center">
                <BarChart3 className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground" />
                <span className="text-xs md:text-sm font-medium">Fechamento</span>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
