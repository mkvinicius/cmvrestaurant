import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { api, type Product, type Order } from "@/lib/api";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { UserPlus, Weight, ChefHat, GlassWater, IceCream, History, Camera, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { Html5Qrcode } from "html5-qrcode";

function BarcodeScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const readerId = "barcode-reader-scale-" + Date.now();
    if (containerRef.current) {
      containerRef.current.id = readerId;
    }

    const scanner = new Html5Qrcode(readerId);
    scannerRef.current = scanner;

    scanner.start(
      { facingMode: "environment" },
      { fps: 10, qrbox: { width: 250, height: 150 } },
      (decodedText) => {
        onDetected(decodedText);
        scanner.stop().catch(() => {});
        onClose();
      },
      () => {}
    ).then(() => {
      if (mountedRef.current) setStarting(false);
    }).catch((err: any) => {
      if (mountedRef.current) {
        setStarting(false);
        const msg = String(err);
        if (msg.includes("NotAllowedError") || msg.includes("Permission")) {
          setError("Permissão da câmera negada");
        } else if (msg.includes("NotFoundError") || msg.includes("no camera")) {
          setError("Nenhuma câmera encontrada");
        } else {
          setError("Erro ao acessar câmera");
        }
      }
    });

    return () => {
      mountedRef.current = false;
      scanner.stop().catch(() => {});
    };
  }, []);

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <p className="text-sm font-medium">Lendo código de barras...</p>
        <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-scanner">
          <XCircle className="w-4 h-4 mr-1" /> Fechar
        </Button>
      </div>
      {error ? (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700" data-testid="text-scanner-error">
          {error}
        </div>
      ) : (
        <>
          {starting && <p className="text-xs text-muted-foreground text-center">Iniciando câmera...</p>}
          <div ref={containerRef} className="w-full rounded-lg overflow-hidden" data-testid="barcode-scanner-view" />
          <p className="text-xs text-muted-foreground text-center">Aponte a câmera para o código de barras da bebida</p>
        </>
      )}
    </div>
  );
}

export default function ScaleTerminal() {
  const { stationId } = useAppStore();
  const queryClient = useQueryClient();
  const [customerName, setCustomerName] = useState("");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState("0.000");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const [shortcutBuffer, setShortcutBuffer] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const weightInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const { data: products = [] } = useQuery({
    queryKey: ["/api/products"],
    queryFn: api.getProducts,
  });

  const { data: activeOrders = [] } = useQuery({
    queryKey: ["/api/orders/active"],
    queryFn: api.getActiveOrders,
    refetchInterval: 5000,
  });

  const activeOrder = activeOrders.find((o: Order) => o.id === activeOrderId);

  useEffect(() => {
    if (products.length > 0 && !selectedProductId) {
      const defaultBuffet = products.find((p: Product) => p.category === 'BUFFET');
      if (defaultBuffet) setSelectedProductId(defaultBuffet.id);
    }
  }, [products, selectedProductId]);

  useEffect(() => {
    if (activeOrderId && weightInputRef.current) {
      setTimeout(() => weightInputRef.current?.focus(), 50);
    }
  }, [activeOrderId]);

  const createOrderMutation = useMutation({
    mutationFn: (data: { customerName: string; stationId: string }) => api.createOrder(data),
    onSuccess: (order) => {
      setActiveOrderId(order.id);
      setCustomerName("");
      queryClient.invalidateQueries({ queryKey: ["/api/orders/active"] });
      toast({ title: "Sessão Iniciada", description: `Pesagem para ${order.customerName}` });
    },
  });

  const addItemMutation = useMutation({
    mutationFn: (data: { orderId: string; productId: string; name: string; quantity: string; unitPrice: string; subtotal: string }) =>
      api.addItemToOrder(data.orderId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/orders/active"] });
    },
  });

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    createOrderMutation.mutate({ customerName: customerName.trim(), stationId });
  };

  const handleAddItem = (product: Product) => {
    if (!activeOrderId) {
      toast({ variant: "destructive", title: "Sem Cliente Ativo", description: "Crie um cliente primeiro." });
      return;
    }

    const normalizedWeight = weightInput.replace(',', '.');
    const qty = product.unit === 'KG' ? parseFloat(normalizedWeight) : 1;

    if (isNaN(qty) || qty <= 0) {
      toast({ variant: "destructive", title: "Quantidade Inválida" });
      return;
    }

    const subtotal = (parseFloat(product.price) * qty).toFixed(2);

    addItemMutation.mutate({
      orderId: activeOrderId,
      productId: product.id,
      name: product.name,
      quantity: qty.toFixed(3),
      unitPrice: product.price,
      subtotal,
    });

    toast({ title: "Item Adicionado", description: `${product.name} - ${qty.toFixed(3)} ${product.unit}` });

    if (product.unit === 'KG') {
      setWeightInput("0.000");
      if (weightInputRef.current) {
        weightInputRef.current.focus();
        setTimeout(() => weightInputRef.current?.select(), 10);
      }
    }
  };

  const handleBarcodeDetected = (code: string) => {
    const product = products.find((p: Product) => p.code === code);
    if (product) {
      handleAddItem(product);
      toast({ title: `Detectado: ${product.name}`, description: "Adicionado ao pedido" });
    } else {
      toast({ variant: "destructive", title: "Código não encontrado", description: `Código ${code} não registrado no sistema` });
    }
  };

  const handleWeightKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === '*') {
      e.preventDefault();
      setShortcutBuffer('*');
      return;
    }

    if (shortcutBuffer === '*' && /^[0-9]$/.test(e.key)) {
      e.preventDefault();
      setShortcutBuffer('');
      const drinks = products.filter((p: Product) => p.category !== 'BUFFET');
      const idx = parseInt(e.key) - 1;
      if (idx >= 0 && idx < drinks.length) {
        handleAddItem(drinks[idx]);
        toast({ title: `Quick Add: ${drinks[idx].name}` });
      }
      return;
    }

    if (shortcutBuffer === '*') {
      setShortcutBuffer('');
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      if (!selectedProductId) {
        toast({ variant: "destructive", title: "Selecione um Produto", description: "Escolha uma opção de buffet." });
        return;
      }
      const product = products.find((p: Product) => p.id === selectedProductId);
      if (product) handleAddItem(product);
    }
  };

  const handleManualWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setWeightInput(e.target.value);
  };

  const handleNumpad = (val: string) => {
    setWeightInput(prev => {
      if (val === 'C') return "0.000";
      const raw = prev.replace('.', '') + val;
      const num = parseInt(raw) / 1000;
      return num.toFixed(3);
    });
    weightInputRef.current?.focus();
  };

  const drinks = products.filter((p: Product) => p.category !== 'BUFFET');

  return (
    <Layout>
      <div className="flex flex-col lg:flex-row h-[calc(100vh-49px)] bg-muted/20">
        <div className="flex-1 p-3 md:p-6 flex flex-col gap-4 md:gap-6 max-w-3xl mx-auto w-full overflow-y-auto">
          <Card className={cn("border-2 transition-colors", activeOrderId ? "border-primary/20" : "border-primary shadow-lg shadow-primary/10")}>
            <CardContent className="p-3 md:p-6">
              {!activeOrder ? (
                <form onSubmit={handleCreateOrder} className="flex flex-col sm:flex-row gap-3 md:gap-4">
                  <div className="relative flex-1">
                    <UserPlus className="absolute left-3 top-3 md:top-3.5 h-5 w-5 text-muted-foreground" />
                    <Input
                      placeholder="Nome do Cliente / Mesa"
                      className="pl-10 h-11 md:h-12 text-base md:text-lg"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      autoFocus
                      data-testid="input-customer-name"
                    />
                  </div>
                  <Button type="submit" size="lg" className="h-11 md:h-12 px-6 md:px-8 font-semibold" data-testid="button-start-order">
                    Iniciar
                  </Button>
                </form>
              ) : (
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-xs md:text-sm text-muted-foreground uppercase tracking-wider font-semibold">Cliente Atual</div>
                    <div className="text-xl md:text-2xl font-bold" data-testid="text-customer-name">{activeOrder.customerName}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="lg:hidden h-9 w-9"
                      onClick={() => setShowHistory(!showHistory)}
                    >
                      <History className="w-4 h-4" />
                    </Button>
                    <Button variant="outline" onClick={() => setActiveOrderId(null)} data-testid="button-change-customer" className="text-sm">
                      Trocar
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {showHistory && activeOrder && (
            <Card className="lg:hidden animate-in slide-in-from-top-2 duration-200">
              <CardContent className="p-3">
                <h3 className="font-semibold text-sm text-muted-foreground mb-3 flex items-center gap-2">
                  <Weight className="w-4 h-4" />
                  Histórico ({activeOrder.items?.length || 0} itens) — R$ {parseFloat(activeOrder.total).toFixed(2)}
                </h3>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {activeOrder.items?.slice().reverse().map((item) => (
                    <div key={item.id} className="flex justify-between text-sm bg-muted/30 p-2 rounded border">
                      <span>{item.name} ({parseFloat(item.quantity).toFixed(3)})</span>
                      <span className="font-mono font-medium">R$ {parseFloat(item.subtotal).toFixed(2)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 flex-1">
            <div className="flex flex-col gap-3 md:gap-4">
              <div className="bg-black text-green-500 font-mono text-4xl md:text-6xl font-bold p-5 md:p-8 rounded-xl border-4 border-gray-800 shadow-inner text-right tabular-nums tracking-widest relative overflow-hidden group" data-testid="display-weight">
                <Input
                  ref={weightInputRef}
                  value={weightInput}
                  onChange={handleManualWeightChange}
                  onKeyDown={handleWeightKeyDown}
                  className="absolute inset-0 w-full h-full opacity-0 cursor-text text-transparent bg-transparent border-none focus:ring-0 z-10"
                  autoComplete="off"
                  inputMode="decimal"
                  data-testid="input-weight"
                />
                <span className="relative z-0">{weightInput}</span> <span className="text-lg md:text-2xl text-gray-500 relative z-0">kg</span>
                <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
              </div>

              <div className="grid grid-cols-3 gap-1.5 md:gap-2">
                {[1,2,3,4,5,6,7,8,9,0].map(n => (
                  <Button
                    key={n}
                    variant="secondary"
                    className="h-12 md:h-14 text-xl md:text-2xl font-bold"
                    onClick={() => handleNumpad(n.toString())}
                    data-testid={`button-numpad-${n}`}
                  >
                    {n}
                  </Button>
                ))}
                <Button
                  variant="destructive"
                  className="h-12 md:h-14 col-span-2 text-lg md:text-xl font-bold"
                  onClick={() => handleNumpad('C')}
                  data-testid="button-numpad-clear"
                >
                  LIMPAR
                </Button>
              </div>
            </div>

            <div className="bg-card rounded-xl border p-3 md:p-4 flex flex-col gap-3 min-h-[300px] md:min-h-[400px]">
              <h3 className="font-semibold text-muted-foreground mb-1 text-sm">Seleção Rápida</h3>
              <ScrollArea className="flex-1 pr-2">
                <div className="space-y-3 md:space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">Buffet (Por Peso)</div>
                    <div className="grid grid-cols-1 gap-2">
                      {products.filter((p: Product) => p.category === 'BUFFET').map((product: Product) => (
                        <Button
                          key={product.id}
                          variant={selectedProductId === product.id ? "default" : "outline"}
                          className={cn(
                            "h-16 md:h-20 justify-start px-3 md:px-4 relative overflow-hidden group transition-all",
                            selectedProductId === product.id
                              ? "border-primary shadow-md shadow-primary/20 scale-[1.02]"
                              : "hover:border-primary hover:bg-primary/5"
                          )}
                          onClick={() => {
                            setSelectedProductId(product.id);
                            weightInputRef.current?.focus();
                          }}
                          data-testid={`button-product-${product.id}`}
                        >
                          <div className={cn(
                            "absolute right-0 bottom-0 p-10 rounded-tl-full translate-x-4 translate-y-4 transition-colors",
                            selectedProductId === product.id ? "bg-white/20" : "bg-primary/5 group-hover:bg-primary/10"
                          )} />
                          {selectedProductId === product.id && (
                            <div className="absolute right-3 top-3 animate-in zoom-in-50 duration-200">
                              <div className="bg-white text-primary rounded-full p-1 shadow-sm">
                                <Weight className="w-3 h-3 md:w-4 md:h-4" />
                              </div>
                            </div>
                          )}
                          <ChefHat className={cn("w-5 h-5 md:w-6 md:h-6 mr-2 md:mr-3", selectedProductId === product.id ? "text-primary-foreground" : "text-primary")} />
                          <div className="text-left">
                            <div className="font-semibold text-sm md:text-lg">{product.name}</div>
                            <div className={cn("text-xs md:text-sm", selectedProductId === product.id ? "text-primary-foreground/80" : "text-muted-foreground")}>
                              R$ {parseFloat(product.price).toFixed(2)} / kg
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>

                  {showScanner && (
                    <div className="space-y-2 border-t pt-2">
                      <BarcodeScanner
                        onDetected={handleBarcodeDetected}
                        onClose={() => setShowScanner(false)}
                      />
                    </div>
                  )}

                  {!showScanner && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => setShowScanner(true)}
                      data-testid="button-scan-barcode"
                    >
                      <Camera className="w-4 h-4 mr-2" /> Ler Código de Barras
                    </Button>
                  )}

                  <div className="space-y-2">
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">
                      Bebidas & Extras — *1, *2...
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 md:gap-2">
                      {drinks.map((product: Product, idx: number) => (
                        <Button
                          key={product.id}
                          variant="secondary"
                          className="h-14 md:h-16 justify-start px-2 md:px-3"
                          onClick={() => handleAddItem(product)}
                          data-testid={`button-drink-${product.id}`}
                        >
                          <span className="text-[10px] md:text-xs font-mono text-muted-foreground mr-1">*{idx+1}</span>
                          {product.category === 'DRINK' ? <GlassWater className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1.5 md:mr-2 opacity-50 shrink-0" /> : <IceCream className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1.5 md:mr-2 opacity-50 shrink-0" />}
                          <div className="text-left overflow-hidden">
                            <div className="font-medium truncate text-xs md:text-sm">{product.name}</div>
                            <div className="text-[10px] md:text-xs text-muted-foreground">R$ {parseFloat(product.price).toFixed(2)}</div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>

        <div className="hidden lg:flex w-80 border-l bg-background p-4 flex-col">
          <h3 className="font-semibold text-sm text-muted-foreground mb-4 flex items-center gap-2">
            <Weight className="w-4 h-4" />
            Histórico da Sessão
          </h3>
          <ScrollArea className="flex-1">
            <div className="space-y-3">
              {activeOrder?.items?.slice().reverse().map((item) => (
                <div key={item.id} className="bg-muted/30 p-3 rounded-lg border text-sm animate-in slide-in-from-right-2 duration-300" data-testid={`item-${item.id}`}>
                  <div className="flex justify-between font-medium">
                    <span>{item.name}</span>
                    <span>R$ {parseFloat(item.subtotal).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground text-xs mt-1">
                    <span>{parseFloat(item.quantity).toFixed(3)} {products.find((p: Product) => p.id === item.productId)?.unit}</span>
                    <span>Agora</span>
                  </div>
                </div>
              ))}
              {!activeOrder && (
                <div className="text-center text-muted-foreground text-sm py-10 opacity-50">
                  Inicie um pedido para ver os itens aqui.
                </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </Layout>
  );
}
