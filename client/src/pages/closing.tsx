import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { api, DailySummary, Order } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Loader2, TrendingUp, CreditCard, Banknote, QrCode, Receipt } from "lucide-react";

const methodLabels: Record<string, string> = {
  CASH: "Dinheiro",
  CREDIT: "Crédito",
  PIX: "PIX",
};

export default function ClosingPage() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);

  const { data: summary, isLoading: loadingSummary } = useQuery<DailySummary[]>({
    queryKey: ["/api/payments/daily-summary", selectedDate],
    queryFn: () => api.getDailySummary(selectedDate),
  });

  const { data: allOrders, isLoading: loadingOrders } = useQuery<Order[]>({
    queryKey: ["/api/orders"],
    queryFn: () => api.getAllOrders(),
  });

  const formatCurrency = (value: string | number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
    }).format(Number(value));
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case "CASH":
        return <Banknote className="h-4 w-4 text-green-600" />;
      case "CREDIT":
        return <CreditCard className="h-4 w-4 text-blue-600" />;
      case "PIX":
        return <QrCode className="h-4 w-4 text-purple-600" />;
      default:
        return <Receipt className="h-4 w-4" />;
    }
  };

  const getMethodColor = (method: string) => {
    switch (method) {
      case "CASH":
        return "bg-green-500";
      case "CREDIT":
        return "bg-blue-500";
      case "PIX":
        return "bg-purple-500";
      default:
        return "bg-gray-500";
    }
  };

  const filteredOrders = allOrders?.filter((order) => {
    const orderDate = new Date(order.createdAt).toISOString().split("T")[0];
    return orderDate === selectedDate && order.status === "PAID";
  });

  const grandTotal = summary?.reduce((acc, curr) => acc + Number(curr.total), 0) || 0;
  const maxAmount = Math.max(...(summary?.map((s) => Number(s.total)) || [1]));

  return (
    <Layout>
      <div className="flex-1 space-y-4 p-3 md:p-6 pt-6 overflow-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight" data-testid="text-page-title">Fechamento Diário</h2>
          <div className="flex items-center space-x-2">
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-full sm:w-[200px]"
              data-testid="input-date-selector"
            />
          </div>
        </div>

        {loadingSummary ? (
          <div className="flex h-[200px] items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <Card className="bg-primary/5 border-primary/20 sm:hidden" data-testid="card-summary-total">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Geral</CardTitle>
                <TrendingUp className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent className="p-3 md:p-6 pt-0">
                <div className="text-2xl font-bold text-primary">{formatCurrency(grandTotal)}</div>
                <p className="text-xs text-muted-foreground">
                  Total de {format(new Date(selectedDate + "T12:00:00"), "PP", { locale: ptBR })}
                </p>
              </CardContent>
            </Card>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
              {["CASH", "CREDIT", "PIX"].map((method) => {
                const data = summary?.find((s) => s.method === method) || { total: "0", count: 0 };
                return (
                  <Card key={method} data-testid={`card-summary-${method.toLowerCase()}`}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">{methodLabels[method] || method}</CardTitle>
                      {getMethodIcon(method)}
                    </CardHeader>
                    <CardContent className="p-3 md:p-6 pt-0">
                      <div className="text-2xl font-bold">{formatCurrency(data.total)}</div>
                      <p className="text-xs text-muted-foreground">
                        {data.count} {data.count === 1 ? "transação" : "transações"}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
              <Card className="hidden sm:block bg-primary/5 border-primary/20" data-testid="card-summary-total-desktop">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Geral</CardTitle>
                  <TrendingUp className="h-4 w-4 text-primary" />
                </CardHeader>
                <CardContent className="p-3 md:p-6 pt-0">
                  <div className="text-2xl font-bold text-primary">{formatCurrency(grandTotal)}</div>
                  <p className="text-xs text-muted-foreground">
                    Total de {format(new Date(selectedDate + "T12:00:00"), "PP", { locale: ptBR })}
                  </p>
                </CardContent>
              </Card>
            </div>
          </>
        )}

        <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
          <Card className="lg:col-span-4" data-testid="card-visual-representation">
            <CardHeader>
              <CardTitle className="text-base md:text-lg">Distribuição de Vendas</CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <div className="space-y-4 pt-4">
                {summary && summary.length > 0 ? (
                  summary.map((s) => (
                    <div key={s.method} className="space-y-2">
                      <div className="flex items-center justify-between text-xs sm:text-sm">
                        <span className="font-medium">{methodLabels[s.method] || s.method}</span>
                        <span className="text-muted-foreground">{formatCurrency(s.total)}</span>
                      </div>
                      <div className="h-4 w-full rounded-full bg-secondary overflow-hidden" data-testid={`progress-${s.method.toLowerCase()}`}>
                        <div
                          className={`h-full ${getMethodColor(s.method)} transition-all`}
                          style={{ width: `${(Number(s.total) / maxAmount) * 100}%` }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="flex h-[150px] items-center justify-center text-muted-foreground italic">
                    Sem dados disponíveis para esta data
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-3" data-testid="card-recent-orders">
            <CardHeader>
              <CardTitle className="text-base md:text-lg">Pedidos Pagos Recentes</CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-6 pt-0">
              <ScrollArea className="h-[300px]">
                {loadingOrders ? (
                  <div className="flex h-full items-center justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : filteredOrders && filteredOrders.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="text-xs sm:text-sm">Hora</TableHead>
                          <TableHead className="text-xs sm:text-sm">Cliente</TableHead>
                          <TableHead className="text-right text-xs sm:text-sm">Total</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filteredOrders
                          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                          .map((order) => (
                            <TableRow key={order.id} data-testid={`row-order-${order.id}`}>
                              <TableCell className="text-xs">
                                {format(new Date(order.createdAt), "HH:mm")}
                              </TableCell>
                              <TableCell className="font-medium truncate max-w-[80px] sm:max-w-[120px] text-xs sm:text-sm">
                                {order.customerName || "Cliente Avulso"}
                              </TableCell>
                              <TableCell className="text-right font-mono text-xs sm:text-sm">
                                {formatCurrency(order.total)}
                              </TableCell>
                            </TableRow>
                          ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="flex h-full items-center justify-center text-muted-foreground italic py-8">
                    Nenhum pedido pago encontrado
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
