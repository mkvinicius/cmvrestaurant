import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { usePosStore, Order, OrderStatus } from "@/lib/mock-db";
import { format } from "date-fns";
import { Search, ShoppingBag, CreditCard, Wallet, Banknote, QrCode, CheckCircle2, Clock, XCircle, AlertCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

export default function Cashier() {
  const { orders, updateOrderStatus, processPayment } = usePosStore();
  const [search, setSearch] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentStep, setPaymentStep] = useState<'METHOD' | 'PIX_QR' | 'CONFIRM'>('METHOD');
  const { toast } = useToast();

  const filteredOrders = useMemo(() => {
    return orders.filter(o => 
      (o.customerName?.toLowerCase().includes(search.toLowerCase()) || 
       o.id.includes(search)) &&
      o.status !== 'PAID' && o.status !== 'CANCELLED'
    ).sort((a, b) => b.updatedAt - a.updatedAt);
  }, [orders, search]);

  const selectedOrder = orders.find(o => o.id === selectedOrderId);

  const handleOpenPayment = () => {
    if (!selectedOrder) return;
    setPaymentModalOpen(true);
    setPaymentStep('METHOD');
  };

  const handlePayment = (method: 'CASH' | 'CREDIT' | 'PIX') => {
    if (!selectedOrder) return;
    
    if (method === 'PIX') {
      setPaymentStep('PIX_QR');
    } else {
      processPayment(selectedOrder.id, method);
      setPaymentModalOpen(false);
      toast({
        title: "Payment Confirmed",
        description: `Order #${selectedOrder.id.slice(0,4)} paid via ${method}`,
        variant: "default",
      });
      setSelectedOrderId(null);
    }
  };

  const handleConfirmPix = () => {
    if (!selectedOrder) return;
    processPayment(selectedOrder.id, 'PIX');
    setPaymentModalOpen(false);
    toast({
      title: "PIX Payment Pending",
      description: "Waiting for transfer confirmation.",
    });
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-65px)]">
        {/* Left Column: Queue */}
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
              />
            </div>
          </div>
          
          <ScrollArea className="flex-1">
            <div className="p-3 space-y-2">
              {filteredOrders.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  No active orders found.
                </div>
              ) : (
                filteredOrders.map(order => (
                  <div 
                    key={order.id}
                    onClick={() => setSelectedOrderId(order.id)}
                    className={cn(
                      "p-3 rounded-lg border cursor-pointer transition-all hover:border-primary/50 space-y-2",
                      selectedOrderId === order.id ? "bg-primary/5 border-primary shadow-sm" : "bg-card hover:bg-accent/50"
                    )}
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
                      <span className="font-mono font-bold">R$ {order.total.toFixed(2)}</span>
                    </div>
                    
                    <div className="text-xs text-muted-foreground flex justify-between pt-1">
                      <span>{order.items.length} items</span>
                      <span>{format(order.updatedAt, 'HH:mm')}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Right Column: Order Details */}
        <div className="flex-1 flex flex-col bg-background">
          {selectedOrder ? (
            <>
              <div className="p-6 border-b flex justify-between items-start bg-card/50">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight">
                    {selectedOrder.customerName || "Guest Customer"}
                  </h1>
                  <p className="text-muted-foreground font-mono text-sm mt-1">
                    Order ID: {selectedOrder.id} • Started {format(selectedOrder.createdAt, 'HH:mm')}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-sm text-muted-foreground uppercase tracking-wider font-medium mb-1">Total Due</div>
                  <div className="text-4xl font-mono font-bold tracking-tighter text-foreground">
                    R$ {selectedOrder.total.toFixed(2)}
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
                    {selectedOrder.items.map(item => (
                      <tr key={item.id} className="group">
                        <td className="py-4 pl-2 font-medium">
                          {item.name}
                          <div className="text-xs text-muted-foreground font-normal">Code: {item.productId}</div>
                        </td>
                        <td className="py-4 text-right font-mono text-muted-foreground">
                          {item.quantity.toFixed(3)}
                        </td>
                        <td className="py-4 text-right font-mono text-muted-foreground">
                          {item.unitPrice.toFixed(2)}
                        </td>
                        <td className="py-4 text-right font-mono font-bold pr-2">
                          {item.subtotal.toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {selectedOrder.items.length === 0 && (
                  <div className="py-20 text-center text-muted-foreground bg-muted/10 rounded-xl border border-dashed mt-4">
                    <ShoppingBag className="w-10 h-10 mx-auto mb-3 opacity-20" />
                    No items added yet.
                    <p className="text-sm mt-1">Use the Scale Terminal to add items.</p>
                  </div>
                )}
              </ScrollArea>

              <div className="p-6 border-t bg-card mt-auto grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="h-14 text-base"
                  onClick={() => updateOrderStatus(selectedOrder.id, 'CANCELLED')}
                >
                  Cancel Order
                </Button>
                <Button 
                  size="lg" 
                  className="h-14 text-lg font-semibold shadow-lg shadow-primary/20"
                  onClick={handleOpenPayment}
                  disabled={selectedOrder.items.length === 0}
                >
                  Proceed to Payment
                </Button>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8">
              <div className="w-24 h-24 bg-muted rounded-full flex items-center justify-center mb-6">
                <ShoppingBag className="w-10 h-10 opacity-50" />
              </div>
              <h3 className="text-xl font-medium text-foreground">No Order Selected</h3>
              <p className="mt-2 text-center max-w-sm">Select an active order from the queue on the left to view details and process payment.</p>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Process Payment</DialogTitle>
            <DialogDescription>
              Select payment method for Order #{selectedOrder?.id.slice(0,4)}
            </DialogDescription>
          </DialogHeader>

          <div className="py-6">
            <div className="text-center mb-8">
              <span className="text-4xl font-bold font-mono">
                R$ {selectedOrder?.total.toFixed(2)}
              </span>
            </div>

            {paymentStep === 'METHOD' && (
              <div className="grid grid-cols-2 gap-4">
                <Button 
                  variant="outline" 
                  className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                  onClick={() => handlePayment('CASH')}
                >
                  <Banknote className="w-8 h-8 text-green-600" />
                  <span className="font-semibold">Cash</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5"
                  onClick={() => handlePayment('CREDIT')}
                >
                  <CreditCard className="w-8 h-8 text-blue-600" />
                  <span className="font-semibold">Card</span>
                </Button>
                <Button 
                  variant="outline" 
                  className="h-24 flex flex-col gap-2 hover:border-primary hover:bg-primary/5 col-span-2"
                  onClick={() => handlePayment('PIX')}
                >
                  <QrCode className="w-8 h-8 text-orange-500" />
                  <span className="font-semibold">PIX</span>
                </Button>
              </div>
            )}

            {paymentStep === 'PIX_QR' && (
              <div className="text-center space-y-6 animate-in zoom-in-95 duration-200">
                <div className="bg-white p-4 inline-block rounded-xl border shadow-sm">
                  {/* Mock QR Code */}
                  <div className="w-48 h-48 bg-gray-900 pattern-grid-lg opacity-90 relative overflow-hidden flex items-center justify-center text-white/50 text-xs">
                    [QR CODE SIMULATION]
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  Ask customer to scan the QR code.
                </div>
                <Button className="w-full" size="lg" onClick={handleConfirmPix}>
                  Confirm Pending Transaction
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Layout>
  );
}

function BadgeStatus({ status }: { status: OrderStatus }) {
  const styles = {
    OPEN: "bg-[hsl(var(--status-open))] text-[hsl(var(--status-open-fg))]",
    READY_TO_PAY: "bg-[hsl(var(--status-ready))] text-[hsl(var(--status-ready-fg))]",
    PIX_PENDING: "bg-[hsl(var(--status-pending))] text-[hsl(var(--status-pending-fg))]",
    PAID: "bg-[hsl(var(--status-paid))] text-[hsl(var(--status-paid-fg))]",
    CANCELLED: "bg-[hsl(var(--status-cancelled))] text-[hsl(var(--status-cancelled-fg))]",
  };

  return (
    <span className={cn(
      "px-2 py-0.5 rounded-full text-[10px] font-bold tracking-wide uppercase border border-black/5", 
      styles[status]
    )}>
      {status.replace(/_/g, " ")}
    </span>
  );
}
