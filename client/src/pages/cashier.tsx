import { useState, useMemo, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout";
import { api, type Order, type OrderStatus } from "@/lib/api";
import { format } from "date-fns";
import { Search, ShoppingBag, CreditCard, Wallet, Banknote, QrCode, CheckCircle2, Clock, XCircle, Receipt, Printer } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export default function Cashier() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'METHOD' | 'CASH_CHANGE' | 'PIX_QR' | 'RECEIPT'>('METHOD');
  const [selectedMethod, setSelectedMethod] = useState<'CASH' | 'CREDIT' | 'PIX' | null>(null);
  const [amountReceived, setAmountReceived] = useState("");
  const [changeAmount, setChangeAmount] = useState(0);
  const [lastPayment, setLastPayment] = useState<{ method: string; amount: string; received?: string; change?: string } | null>(null);
  const { toast } = useToast();

  const { data: activeOrders = [] } = useQuery({
    queryKey: ["/api/orders/active"],
    queryFn: api.getActiveOrders,
    refetchInterval: 3000,
  });

  const filteredOrders = useMemo(() => {
    return activeOrders.filter((o: Order) =>
      (o.customerName?.toLowerCase().includes(search.toLowerCase()) ||
        o.id.includes(search)) &&
      o.status !== 'PAID' && o.status !== 'CANCELLED'
    );
  }, [activeOrders, search]);

  const selectedOrder = activeOrders.find((o: Order) => o.id === selectedOrderId);

  const updateOrderMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.updateOrder(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/orders/active"] }),
  });

  const paymentMutation = useMutation({
    mutationFn: (data: { orderId: string; method: 'CASH' | 'CREDIT' | 'PIX'; amount: string; amountReceived?: string; change?: string }) =>
      api.processPayment(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["/api/orders/active"] }),
  });

  const handleOpenPayment = useCallback(() => {
    if (!selectedOrder) return;
    setPaymentModalOpen(true);
    setPaymentStep('METHOD');
    setSelectedMethod(null);
    setAmountReceived("");
    setChangeAmount(0);
  }, [selectedOrder]);

  const handleSelectMethod = useCallback((method: 'CASH' | 'CREDIT' | 'PIX') => {
    if (!selectedOrder) return;
    setSelectedMethod(method);

    if (method === 'CASH') {
      setPaymentStep('CASH_CHANGE');
      setAmountReceived("");
    } else if (method === 'PIX') {
      setPaymentStep('PIX_QR');
    } else {
      processPaymentFinal(method);
    }
  }, [selectedOrder]);

  const processPaymentFinal = (method: 'CASH' | 'CREDIT' | 'PIX', received?: string, change?: string) => {
    if (!selectedOrder) return;
    const amount = selectedOrder.total;

    paymentMutation.mutate({
      orderId: selectedOrder.id,
      method,
      amount,
      amountReceived: received,
      change,
    });

    setLastPayment({ method, amount, received, change });
    setPaymentStep('RECEIPT');
  };

  const handleCashConfirm = () => {
    if (!selectedOrder) return;
    const received = parseFloat(amountReceived.replace(',', '.'));
    const total = parseFloat(selectedOrder.total);

    if (isNaN(received) || received < total) {
      toast({ variant: "destructive", title: "Insufficient amount", description: `Minimum: R$ ${total.toFixed(2)}` });
      return;
    }

    const change = received - total;
    setChangeAmount(change);
    processPaymentFinal('CASH', received.toFixed(2), change.toFixed(2));
  };

  const handleConfirmPix = () => {
    processPaymentFinal('PIX');
  };

  const handleCloseReceipt = () => {
    setPaymentModalOpen(false);
    setSelectedOrderId(null);
    setLastPayment(null);
    toast({ title: "Payment Confirmed", description: "Order closed successfully." });
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        if (paymentModalOpen && paymentStep === 'METHOD') handleSelectMethod('CASH');
        else if (selectedOrder && !paymentModalOpen) handleOpenPayment();
      }
      if (e.key === 'F3') {
        e.preventDefault();
        if (paymentModalOpen && paymentStep === 'METHOD') handleSelectMethod('CREDIT');
      }
      if (e.key === 'F4') {
        e.preventDefault();
        if (paymentModalOpen && paymentStep === 'METHOD') handleSelectMethod('PIX');
      }
      if (e.key === 'Enter' && paymentModalOpen) {
        if (paymentStep === 'CASH_CHANGE') {
          e.preventDefault();
          handleCashConfirm();
        }
        if (paymentStep === 'RECEIPT') {
          e.preventDefault();
          handleCloseReceipt();
        }
      }
      if (e.key === 'Escape' && paymentModalOpen) {
        setPaymentModalOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paymentModalOpen, paymentStep, selectedOrder, handleOpenPayment, handleSelectMethod]);

  return (
    <Layout>
      <div className="flex h-[calc(100vh-49px)]">
        <div className="w-[400px] border-r bg-muted/10 flex flex-col">
          <div className="p-4 border-b space-y-3 bg-card">
            <h2 className="font-semibold text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-muted-foreground" />
              Active Queue
            </h2>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search name or order ID..."
                className="pl-9 bg-background"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                data-testid="input-search-orders"
              />
            </div>
          </div>

          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {filteredOrders.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground" data-testid="text-no-orders">
                  No active orders found.
                </div>
              ) : (
                filteredOrders.map((order: Order) => (
                  <div
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={cn(
                      "p-3 rounded-lg border cursor-pointer transition-all hover:border-primary/50 space-y-2",
                      selectedOrderId === order.id ? "bg-primary/5 border-primary shadow-sm" : "bg-card hover:bg-accent/50"
                    )}
                    data-testid={`card-order-${order.id}`}
                  >
                    <div className="flex justify-between items-start">
                      <div className="font-medium text-base truncate pr-2">
                        {order.customerName || "Guest Customer"}
                      </div>
                      <span className="font-mono text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                        #{order.id.slice(0, 4)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-sm">
                      <BadgeStatus status={order.status} />
                      <span className="font-mono font-bold">R$ {parseFloat(order.total).toFixed(2)}</span>
                    </div>
                    <div className="text-xs text-muted-foreground flex justify-between pt-1">
                      <span>{order.items?.length || 0} items</span>
                      <span>{format(new Date(order.updatedAt), 'HH:mm')}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        <div className="flex-1 flex flex-col bg-background">
          {selectedOrder ? (
            <>
              <div className="p-6 border-b flex justify-between items-start bg-card/50">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight" data-testid="text-order-customer">
                    {selectedOrder.customerName || "Guest Customer"}
                  </h1>
                  <p className="text-muted-foreground font-mono text-sm mt-1">
                    Order #{selectedOrder.id.slice(0, 8)} • {format(new Date(selectedOrder.createdAt), 'HH:mm')}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground uppercase tracking-wider font-medium mb-1">Total Due</div>
                  <div className="text-4xl font-mono font-bold tracking-tighter text-foreground" data-testid="text-order-total">
                    R$ {parseFloat(selectedOrder.total).toFixed(2)}
                  </div>
                </div>
              </div>

              <ScrollArea className="flex-1 p-6">
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground border-b">
                    <tr>
                      <th className="text-left font-medium pb-3 pl-2">Item</th>
                      <th className="text-right font-medium pb-3">Qty/Wgt</th>
                      <th className="text-right font-medium pb-3">Price</th>
                      <th className="text-right font-medium pb-3 pr-2">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {selectedOrder.items?.map(item => (
                      <tr key={item.id} className="group" data-testid={`row-item-${item.id}`}>
                        <td className="py-4 pl-2 font-medium">{item.name}</td>
                        <td className="py-4 text-right font-mono text-muted-foreground">
                          {parseFloat(item.quantity).toFixed(3)}
                        </td>
                        <td className="py-4 text-right font-mono text-muted-foreground">
                          {parseFloat(item.unitPrice).toFixed(2)}
                        </td>
                        <td className="py-4 text-right font-mono font-bold pr-2">
                          {parseFloat(item.subtotal).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {(!selectedOrder.items || selectedOrder.items.length === 0) && (
                  <div className="py-20 text-center text-muted-foreground bg-muted/10 rounded-xl border border-dashed mt-4">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    No items added yet.
                  </div>
                )}
              </ScrollArea>

              <div className="p-6 border-t bg-card mt-auto grid grid-cols-2 gap-4">
                <Button
                  variant="outline"
                  size="lg"
                  className="h-14 text-base"
                  onClick={() => updateOrderMutation.mutate({ id: selectedOrder.id, data: { status: 'CANCELLED' } })}
                  data-testid="button-cancel-order"
                >
                  Cancel Order
                </Button>
                <Button
                  size="lg"
                  className="h-14 text-lg font-semibold shadow-lg shadow-primary/20"
                  onClick={handleOpenPayment}
                  disabled={!selectedOrder.items || selectedOrder.items.length === 0}
                  data-testid="button-open-payment"
                >
                  Payment (F2)
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <ShoppingBag className="w-10 h-10 opacity-50" />
              </div>
              <h3 className="text-xl font-medium text-foreground">No Order Selected</h3>
              <p className="mt-2 text-center max-w-sm">Select an active order from the queue to process payment.</p>
            </div>
          )}
        </div>
      </div>

      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {paymentStep === 'RECEIPT' ? 'Receipt' : 'Process Payment'}
            </DialogTitle>
            <DialogDescription>
              {paymentStep === 'RECEIPT'
                ? `Payment completed for Order #${selectedOrder?.id.slice(0, 4)}`
                : `Order #${selectedOrder?.id.slice(0, 4)} — R$ ${selectedOrder ? parseFloat(selectedOrder.total).toFixed(2) : '0.00'}`}
            </DialogDescription>
          </DialogHeader>

          <div className="py-4">
            {paymentStep === 'METHOD' && (
              <>
                <div className="text-center mb-6">
                  <span className="text-4xl font-bold font-mono" data-testid="text-payment-total">
                    R$ {selectedOrder ? parseFloat(selectedOrder.total).toFixed(2) : '0.00'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Button
                    variant="outline"
                    className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                    onClick={() => handleSelectMethod('CASH')}
                    data-testid="button-pay-cash"
                  >
                    <Banknote className="w-8 h-8 text-green-600" />
                    <span className="font-semibold">Cash (F2)</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                    onClick={() => handleSelectMethod('CREDIT')}
                    data-testid="button-pay-credit"
                  >
                    <CreditCard className="w-8 h-8 text-blue-600" />
                    <span className="font-semibold">Card (F3)</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5 col-span-2"
                    onClick={() => handleSelectMethod('PIX')}
                    data-testid="button-pay-pix"
                  >
                    <QrCode className="w-8 h-8 text-orange-500" />
                    <span className="font-semibold">PIX (F4)</span>
                  </Button>
                </div>
              </>
            )}

            {paymentStep === 'CASH_CHANGE' && (
              <div className="space-y-6 animate-in slide-in-from-right-2 duration-200">
                <div className="text-center">
                  <div className="text-sm text-muted-foreground mb-1">Total</div>
                  <span className="text-3xl font-bold font-mono">
                    R$ {selectedOrder ? parseFloat(selectedOrder.total).toFixed(2) : '0.00'}
                  </span>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Amount Received (R$)</label>
                  <Input
                    value={amountReceived}
                    onChange={(e) => {
                      setAmountReceived(e.target.value);
                      const received = parseFloat(e.target.value.replace(',', '.'));
                      const total = parseFloat(selectedOrder?.total || '0');
                      if (!isNaN(received) && received >= total) {
                        setChangeAmount(received - total);
                      } else {
                        setChangeAmount(0);
                      }
                    }}
                    placeholder="0.00"
                    className="text-2xl font-mono h-14 text-center"
                    autoFocus
                    data-testid="input-amount-received"
                  />
                </div>
                {changeAmount > 0 && (
                  <div className="bg-green-50 dark:bg-green-950/30 border border-green-200 dark:border-green-800 rounded-lg p-4 text-center animate-in zoom-in-95 duration-200">
                    <div className="text-sm text-green-700 dark:text-green-400 font-medium mb-1">Change</div>
                    <div className="text-3xl font-bold font-mono text-green-700 dark:text-green-400" data-testid="text-change-amount">
                      R$ {changeAmount.toFixed(2)}
                    </div>
                  </div>
                )}
                <Button className="w-full h-12 text-lg font-semibold" onClick={handleCashConfirm} data-testid="button-confirm-cash">
                  Confirm Payment (Enter)
                </Button>
              </div>
            )}

            {paymentStep === 'PIX_QR' && (
              <div className="text-center space-y-6 animate-in zoom-in-95 duration-200">
                <div className="bg-white p-4 inline-block rounded-xl border shadow-sm">
                  <div className="w-48 h-48 bg-gray-900 relative overflow-hidden flex items-center justify-center text-white/50 text-xs rounded">
                    [QR CODE]
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  Ask customer to scan the QR code.
                </div>
                <Button className="w-full" size="lg" onClick={handleConfirmPix} data-testid="button-confirm-pix">
                  Confirm PIX Received
                </Button>
              </div>
            )}

            {paymentStep === 'RECEIPT' && lastPayment && (
              <div className="space-y-4 animate-in slide-in-from-bottom-2 duration-300">
                <div className="bg-muted/30 rounded-xl border p-6 font-mono text-sm">
                  <div className="text-center mb-4">
                    <div className="text-lg font-bold">RestaurantOS</div>
                    <div className="text-xs text-muted-foreground">NON-FISCAL RECEIPT</div>
                  </div>
                  <div className="border-t border-dashed pt-3 space-y-1">
                    <div className="flex justify-between">
                      <span>Customer:</span>
                      <span>{selectedOrder?.customerName || "Guest"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Order:</span>
                      <span>#{selectedOrder?.id.slice(0, 8)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Date:</span>
                      <span>{format(new Date(), 'dd/MM/yyyy HH:mm')}</span>
                    </div>
                  </div>
                  <div className="border-t border-dashed pt-3 mt-3 space-y-1">
                    {selectedOrder?.items?.map(item => (
                      <div key={item.id} className="flex justify-between text-xs">
                        <span className="truncate mr-2">{item.name} x{parseFloat(item.quantity).toFixed(3)}</span>
                        <span>R$ {parseFloat(item.subtotal).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-dashed pt-3 mt-3 space-y-1">
                    <div className="flex justify-between font-bold text-base">
                      <span>TOTAL:</span>
                      <span data-testid="text-receipt-total">R$ {parseFloat(lastPayment.amount).toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Method:</span>
                      <span>{lastPayment.method}</span>
                    </div>
                    {lastPayment.received && (
                      <div className="flex justify-between">
                        <span>Received:</span>
                        <span>R$ {parseFloat(lastPayment.received).toFixed(2)}</span>
                      </div>
                    )}
                    {lastPayment.change && parseFloat(lastPayment.change) > 0 && (
                      <div className="flex justify-between font-bold text-green-600">
                        <span>CHANGE:</span>
                        <span>R$ {parseFloat(lastPayment.change).toFixed(2)}</span>
                      </div>
                    )}
                  </div>
                  <div className="border-t border-dashed pt-3 mt-3 text-center text-xs text-muted-foreground">
                    <CheckCircle2 className="w-5 h-5 mx-auto mb-1 text-green-500" />
                    Thank you for your visit!
                  </div>
                </div>
                <Button className="w-full h-12" onClick={handleCloseReceipt} data-testid="button-close-receipt">
                  <Printer className="w-4 h-4 mr-2" />
                  Close (Enter)
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function BadgeStatus({ status }: { status: string }) {
  const styles: Record<string, string> = {
    OPEN: "bg-[hsl(var(--status-open))] text-[hsl(var(--status-open-fg))]",
    READY_TO_PAY: "bg-[hsl(var(--status-ready))] text-[hsl(var(--status-ready-fg))]",
    PIX_PENDING: "bg-[hsl(var(--status-pending))] text-[hsl(var(--status-pending-fg))]",
    PAID: "bg-[hsl(var(--status-paid))] text-[hsl(var(--status-paid-fg))]",
    CANCELLED: "bg-[hsl(var(--status-cancelled))] text-[hsl(var(--status-cancelled-fg))]",
  };

  return (
    <span className={cn(
      "px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border border-black/5",
      styles[status] || "bg-muted text-muted-foreground"
    )} data-testid={`badge-status-${status}`}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
