import { useState, useRef, useEffect } from "react";
import { Layout } from "@/components/layout";
import { usePosStore, Product } from "@/lib/mock-db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import { UserPlus, Search, Weight, ChefHat, GlassWater, IceCream } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ScaleTerminal() {
  const { products, addOrder, addItemToOrder, orders } = usePosStore();
  const [customerName, setCustomerName] = useState("");
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [weightInput, setWeightInput] = useState("0.000");
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);
  const weightInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const activeOrder = orders.find(o => o.id === activeOrderId);

  // Set default product on mount or when products change
  useEffect(() => {
    if (products.length > 0 && !selectedProductId) {
      const defaultBuffet = products.find(p => p.category === 'BUFFET');
      if (defaultBuffet) {
        setSelectedProductId(defaultBuffet.id);
      }
    }
  }, [products, selectedProductId]);

  // Auto-focus weight input when an order is active
  useEffect(() => {
    if (activeOrderId && weightInputRef.current) {
      // Small timeout to ensure DOM is ready and transition is done
      setTimeout(() => {
        weightInputRef.current?.focus();
      }, 50);
    }
  }, [activeOrderId]);

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) return;
    
    const id = addOrder(customerName);
    setActiveOrderId(id);
    setCustomerName("");
    toast({
      title: "Session Started",
      description: `Weighing session for ${customerName}`,
    });
    // Focus will be handled by the useEffect above
  };

  const handleAddItem = (product: Product) => {
    if (!activeOrderId) {
      toast({
        variant: "destructive",
        title: "No Active Customer",
        description: "Please select or create a customer first.",
      });
      return;
    }

    // Replace comma with dot for international format parsing
    const normalizedWeight = weightInput.replace(',', '.');
    const qty = product.unit === 'KG' ? parseFloat(normalizedWeight) : 1;
    
    if (isNaN(qty) || qty <= 0) {
      toast({ variant: "destructive", title: "Invalid Quantity" });
      return;
    }

    addItemToOrder(activeOrderId, product, qty);
    
    toast({
      title: "Item Added",
      description: `${product.name} - ${qty.toFixed(3)} ${product.unit}`,
    });

    // Reset weight after add
    if (product.unit === 'KG') {
      setWeightInput("0.000");
      // Keep focus on weight input for next item
      if (weightInputRef.current) {
        weightInputRef.current.focus();
        // Select all text so they can type over it immediately
        setTimeout(() => weightInputRef.current?.select(), 10);
      }
    }
  };

  const handleWeightKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (!selectedProductId) {
        toast({ 
          variant: "destructive",
          title: "Select a Product",
          description: "Please select a buffet option first."
        });
        return;
      }
      
      const product = products.find(p => p.id === selectedProductId);
      if (product) {
        handleAddItem(product);
      }
    }
  };

  const handleManualWeightChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Allow typing numbers and dots
    const val = e.target.value;
    // Simple validation/masking could go here
    setWeightInput(val);
  };

  // Simple Numpad logic for weight simulation (still useful for touch)
  const handleNumpad = (val: string) => {
    setWeightInput(prev => {
      if (val === 'C') return "0.000";
      const raw = prev.replace('.', '') + val;
      const num = parseInt(raw) / 1000;
      return num.toFixed(3);
    });
    // Keep focus
    weightInputRef.current?.focus();
  };

  return (
    <Layout>
      <div className="flex h-[calc(100vh-65px)] bg-muted/20">
        
        {/* Left: Weighing & Input */}
        <div className="flex-1 p-6 flex flex-col gap-6 max-w-3xl mx-auto w-full overflow-y-auto">
          
          {/* Customer Selection Card */}
          <Card className={cn("border-2 transition-colors", activeOrderId ? "border-primary/20" : "border-primary shadow-lg shadow-primary/10")}>
            <CardContent className="p-6">
              {!activeOrder ? (
                <form onSubmit={handleCreateOrder} className="flex gap-4">
                  <div className="relative flex-1">
                    <UserPlus className="absolute left-3 top-3.5 h-5 w-5 text-muted-foreground" />
                    <Input 
                      placeholder="Customer Name / Table #" 
                      className="pl-10 h-12 text-lg"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <Button type="submit" size="lg" className="h-12 px-8 font-semibold">
                    Start Order
                  </Button>
                </form>
              ) : (
                <div className="flex justify-between items-center">
                  <div>
                    <div className="text-sm text-muted-foreground uppercase tracking-wider font-semibold">Current Customer</div>
                    <div className="text-2xl font-bold">{activeOrder.customerName}</div>
                  </div>
                  <Button variant="outline" onClick={() => setActiveOrderId(null)}>
                    Change Customer
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Scale Display */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 flex-1">
            <div className="flex flex-col gap-4">
              <div className="bg-black text-green-500 font-mono text-6xl font-bold p-8 rounded-xl border-4 border-gray-800 shadow-inner text-right tabular-nums tracking-widest relative overflow-hidden group">
                 {/* Visible fake cursor if input is focused */}
                 <Input
                    ref={weightInputRef}
                    value={weightInput}
                    onChange={handleManualWeightChange}
                    onKeyDown={handleWeightKeyDown}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-text text-transparent bg-transparent border-none focus:ring-0 z-10"
                    autoComplete="off"
                    inputMode="decimal"
                  />
                 <span className="relative z-0">{weightInput}</span> <span className="text-2xl text-gray-500 relative z-0">kg</span>
                 {/* Gloss effect */}
                 <div className="absolute top-0 left-0 w-full h-1/2 bg-gradient-to-b from-white/10 to-transparent pointer-events-none" />
              </div>

              {/* Numpad Mockup */}
              <div className="grid grid-cols-3 gap-2 flex-1">
                {[1,2,3,4,5,6,7,8,9,0].map(n => (
                  <Button 
                    key={n} 
                    variant="secondary" 
                    className="h-full text-2xl font-bold"
                    onClick={() => handleNumpad(n.toString())}
                  >
                    {n}
                  </Button>
                ))}
                <Button 
                  variant="destructive" 
                  className="h-full col-span-2 text-xl font-bold"
                  onClick={() => handleNumpad('C')}
                >
                  CLEAR
                </Button>
              </div>
            </div>

            {/* Product Quick Keys */}
            <div className="bg-card rounded-xl border p-4 flex flex-col gap-3 min-h-[400px]">
              <h3 className="font-semibold text-muted-foreground mb-1">Quick Select</h3>
              <ScrollArea className="flex-1 pr-2">
                <div className="space-y-4">
                  {/* Buffet Section */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">Buffet (By Weight)</div>
                    <div className="grid grid-cols-1 gap-2">
                      {products.filter(p => p.category === 'BUFFET').map(product => (
                        <Button 
                          key={product.id}
                          variant={selectedProductId === product.id ? "default" : "outline"}
                          className={cn(
                            "h-20 justify-start px-4 relative overflow-hidden group transition-all",
                            selectedProductId === product.id 
                              ? "border-primary shadow-md shadow-primary/20 scale-[1.02]" 
                              : "hover:border-primary hover:bg-primary/5"
                          )}
                          onClick={() => {
                            setSelectedProductId(product.id);
                            // handleAddItem(product); // Optional: if clicking should add immediately
                            weightInputRef.current?.focus(); // Keep focus on input
                          }}
                        >
                          <div className={cn(
                            "absolute right-0 bottom-0 p-10 rounded-tl-full translate-x-4 translate-y-4 transition-colors",
                             selectedProductId === product.id ? "bg-white/20" : "bg-primary/5 group-hover:bg-primary/10"
                          )} />
                          
                          {selectedProductId === product.id && (
                             <div className="absolute right-3 top-3 animate-in zoom-in-50 duration-200">
                               <div className="bg-white text-primary rounded-full p-1 shadow-sm">
                                 <Weight className="w-4 h-4" />
                               </div>
                             </div>
                          )}

                          <ChefHat className={cn("w-6 h-6 mr-3", selectedProductId === product.id ? "text-primary-foreground" : "text-primary")} />
                          <div className="text-left">
                            <div className="font-semibold text-lg">{product.name}</div>
                            <div className={cn("text-sm", selectedProductId === product.id ? "text-primary-foreground/80" : "text-muted-foreground")}>
                              R$ {product.price.toFixed(2)} / kg
                            </div>
                          </div>
                        </Button>
                      ))}
                    </div>
                  </div>

                  {/* Drinks Section */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-primary uppercase tracking-wider">Drinks & Extras (Unit)</div>
                    <div className="grid grid-cols-2 gap-2">
                      {products.filter(p => p.category !== 'BUFFET').map(product => (
                        <Button 
                          key={product.id}
                          variant="secondary"
                          className="h-16 justify-start px-3"
                          onClick={() => handleAddItem(product)}
                        >
                           {product.category === 'DRINK' ? <GlassWater className="w-4 h-4 mr-2 opacity-50" /> : <IceCream className="w-4 h-4 mr-2 opacity-50" />}
                           <div className="text-left overflow-hidden">
                             <div className="font-medium truncate text-sm">{product.name}</div>
                             <div className="text-xs text-muted-foreground">R$ {product.price.toFixed(2)}</div>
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

        {/* Right: Recent Activity (Mini Queue) */}
        <div className="w-80 border-l bg-background p-4 flex flex-col">
          <h3 className="font-semibold text-sm text-muted-foreground mb-4 flex items-center gap-2">
            <Weight className="w-4 h-4" />
            Session History
          </h3>
          <ScrollArea className="flex-1">
            <div className="space-y-3">
              {activeOrder?.items.slice().reverse().map((item, idx) => (
                <div key={item.id} className="bg-muted/30 p-3 rounded-lg border text-sm animate-in slide-in-from-right-2 duration-300">
                  <div className="flex justify-between font-medium">
                    <span>{item.name}</span>
                    <span>R$ {item.subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground text-xs mt-1">
                    <span>{item.quantity.toFixed(3)} {products.find(p => p.id === item.productId)?.unit}</span>
                    <span>Just now</span>
                  </div>
                </div>
              ))}
              {!activeOrder && (
                 <div className="text-center text-muted-foreground text-sm py-10 opacity-50">
                   Start an order to see items here.
                 </div>
              )}
            </div>
          </ScrollArea>
        </div>
      </div>
    </Layout>
  );
}
