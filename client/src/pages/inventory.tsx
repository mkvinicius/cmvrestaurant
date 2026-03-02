import { useState, useRef, useEffect, useCallback } from "react";
import { Layout } from "@/components/layout";
import { api, type Product, type Category, type Supplier, type StockMovement, type InventoryReport, type UnitType } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Plus, Edit, Trash2, AlertTriangle, Package, Tags, Truck,
  ArrowUpDown, BarChart3, TrendingDown, TrendingUp, DollarSign, Camera, XCircle,
  Sparkles, Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Html5Qrcode } from "html5-qrcode";

function BarcodeScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(true);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const readerId = "barcode-reader-" + Date.now();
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
          setError("Permissao da camera negada. Habilite o acesso a camera nas configuracoes do navegador.");
        } else if (msg.includes("NotFoundError") || msg.includes("no camera")) {
          setError("Nenhuma camera encontrada neste dispositivo.");
        } else {
          setError("Erro ao acessar a camera: " + msg);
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
        <p className="text-sm font-medium">Escaneando codigo de barras...</p>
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
          {starting && <p className="text-xs text-muted-foreground text-center">Iniciando camera...</p>}
          <div ref={containerRef} className="w-full rounded-lg overflow-hidden" data-testid="barcode-scanner-view" />
          <p className="text-xs text-muted-foreground text-center">Aponte a camera para o codigo de barras do produto</p>
        </>
      )}
    </div>
  );
}

const categoryLabels: Record<string, string> = {
  BUFFET: "Buffet", DRINK: "Bebida", DESSERT: "Sobremesa", OTHER: "Outros",
};

const movementTypeLabels: Record<string, string> = {
  IN: "Entrada", OUT: "Saida", ADJUSTMENT: "Ajuste",
};

function formatBRL(v: string | number | null | undefined): string {
  return `R$ ${parseFloat(String(v || "0")).toFixed(2).replace(".", ",")}`;
}

function ProductsTab({ products, categories, suppliers }: { products: Product[]; categories: Category[]; suppliers: Supplier[] }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isMovOpen, setIsMovOpen] = useState(false);
  const [selectedProdId, setSelectedProdId] = useState("");
  const [search, setSearch] = useState("");
  const [showAddScanner, setShowAddScanner] = useState(false);
  const [scannedCode, setScannedCode] = useState("");
  const [showMovScanner, setShowMovScanner] = useState(false);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/products"] });
    queryClient.invalidateQueries({ queryKey: ["/api/stock-movements"] });
  };

  const createMut = useMutation({
    mutationFn: api.createProduct,
    onSuccess: () => { invalidate(); setIsAddOpen(false); toast({ title: "Produto criado com sucesso" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Product> }) => api.updateProduct(id, data),
    onSuccess: () => { invalidate(); setIsEditOpen(false); setEditingProduct(null); toast({ title: "Produto atualizado" }); },
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: () => { invalidate(); toast({ title: "Produto removido" }); },
  });

  const movMut = useMutation({
    mutationFn: api.createStockMovement,
    onSuccess: () => { invalidate(); setIsMovOpen(false); toast({ title: "Movimentacao registrada" }); },
  });

  const filtered = products.filter(p =>
    p.active && (p.name.toLowerCase().includes(search.toLowerCase()) || p.code.toLowerCase().includes(search.toLowerCase()))
  );

  const supplierMap = Object.fromEntries(suppliers.map(s => [s.id, s.name]));
  const categoryMap = Object.fromEntries(categories.map(c => [c.id, c]));

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      code: fd.get("code") as string,
      name: fd.get("name") as string,
      price: fd.get("price") as string,
      costPrice: fd.get("costPrice") as string || "0",
      unit: fd.get("unit") as UnitType,
      category: fd.get("category") as any,
      categoryId: fd.get("categoryId") as string || undefined,
      supplierId: fd.get("supplierId") as string || undefined,
      stockQty: fd.get("stockQty") as string || "0",
      minStock: fd.get("minStock") as string || "0",
    } as any);
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editingProduct.id,
      data: {
        code: fd.get("code") as string,
        name: fd.get("name") as string,
        price: fd.get("price") as string,
        costPrice: fd.get("costPrice") as string || "0",
        unit: fd.get("unit") as UnitType,
        category: fd.get("category") as any,
        categoryId: fd.get("categoryId") as string || undefined,
        supplierId: fd.get("supplierId") as string || undefined,
        minStock: fd.get("minStock") as string || "0",
      } as any,
    });
  };

  const handleMov = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    movMut.mutate({
      productId: fd.get("productId") as string,
      type: fd.get("type") as any,
      quantity: fd.get("quantity") as string,
      reason: fd.get("reason") as string,
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2 sm:items-center justify-between">
        <Input
          placeholder="Buscar por nome ou codigo..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="max-w-xs text-sm"
          data-testid="input-search-products"
        />
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setIsMovOpen(true)} data-testid="button-stock-movement">
            <ArrowUpDown className="w-4 h-4 mr-1" /> Movimentacao
          </Button>
          <Button size="sm" onClick={() => setIsAddOpen(true)} data-testid="button-add-product">
            <Plus className="w-4 h-4 mr-1" /> Novo Produto
          </Button>
        </div>
      </div>

      <div className="block md:hidden space-y-3">
        {filtered.map(p => {
          const isLow = parseFloat(p.stockQty) < parseFloat(p.minStock || "0") && parseFloat(p.minStock || "0") > 0;
          const margin = parseFloat(p.price) - parseFloat(p.costPrice || "0");
          return (
            <div key={p.id} className="border rounded-lg p-3 space-y-2" data-testid={`card-product-${p.id}`}>
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm flex items-center gap-1">
                    {isLow && <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />}
                    {p.name}
                  </p>
                  <p className="font-mono text-xs text-muted-foreground">{p.code}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditingProduct(p); setIsEditOpen(true); }} data-testid={`button-edit-product-${p.id}`}>
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => confirm("Excluir este produto?") && deleteMut.mutate(p.id)} data-testid={`button-delete-product-${p.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="outline" className="text-xs">{categoryLabels[p.category]}</Badge>
                {p.supplierId && <Badge variant="secondary" className="text-xs">{supplierMap[p.supplierId] || "Fornecedor"}</Badge>}
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs pt-1 border-t">
                <div><span className="text-muted-foreground">Venda:</span> <span className="font-medium">{formatBRL(p.price)}</span></div>
                <div><span className="text-muted-foreground">Custo:</span> <span className="font-medium">{formatBRL(p.costPrice)}</span></div>
                <div><span className="text-muted-foreground">Margem:</span> <span className={cn("font-medium", margin > 0 ? "text-green-600" : "text-red-600")}>{formatBRL(margin)}</span></div>
              </div>
              <div className="flex justify-between text-xs">
                <span className={cn("font-mono font-medium", isLow ? "text-orange-600" : "")}>
                  Estoque: {parseFloat(p.stockQty).toFixed(p.unit === "KG" ? 3 : 0)} {p.unit}
                </span>
                <span className="text-muted-foreground">Min: {parseFloat(p.minStock || "0").toFixed(p.unit === "KG" ? 3 : 0)}</span>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && <p className="text-center py-8 text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Codigo</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Fornecedor</TableHead>
              <TableHead className="text-right">Venda</TableHead>
              <TableHead className="text-right">Custo</TableHead>
              <TableHead className="text-right">Margem</TableHead>
              <TableHead className="text-right">Estoque</TableHead>
              <TableHead className="text-right">Min</TableHead>
              <TableHead className="text-right">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map(p => {
              const isLow = parseFloat(p.stockQty) < parseFloat(p.minStock || "0") && parseFloat(p.minStock || "0") > 0;
              const margin = parseFloat(p.price) - parseFloat(p.costPrice || "0");
              return (
                <TableRow key={p.id} className={isLow ? "bg-orange-50" : ""} data-testid={`row-product-${p.id}`}>
                  <TableCell className="font-mono text-xs">{p.code}</TableCell>
                  <TableCell className="font-medium">
                    <span className="flex items-center gap-1">
                      {isLow && <AlertTriangle className="w-3.5 h-3.5 text-orange-500" />}
                      {p.name}
                    </span>
                  </TableCell>
                  <TableCell><Badge variant="outline">{categoryLabels[p.category]}</Badge></TableCell>
                  <TableCell className="text-sm">{p.supplierId ? supplierMap[p.supplierId] || "-" : "-"}</TableCell>
                  <TableCell className="text-right">{formatBRL(p.price)}</TableCell>
                  <TableCell className="text-right">{formatBRL(p.costPrice)}</TableCell>
                  <TableCell className={cn("text-right font-medium", margin > 0 ? "text-green-600" : "text-red-600")}>{formatBRL(margin)}</TableCell>
                  <TableCell className={cn("text-right font-mono", isLow ? "text-orange-600 font-bold" : "")}>
                    {parseFloat(p.stockQty).toFixed(p.unit === "KG" ? 3 : 0)} {p.unit}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{parseFloat(p.minStock || "0").toFixed(p.unit === "KG" ? 3 : 0)}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setSelectedProdId(p.id); setIsMovOpen(true); }} data-testid={`button-mov-product-${p.id}`}>
                        <ArrowUpDown className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditingProduct(p); setIsEditOpen(true); }} data-testid={`button-edit-product-${p.id}`}>
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir?") && deleteMut.mutate(p.id)} data-testid={`button-delete-product-${p.id}`}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {filtered.length === 0 && <p className="text-center py-8 text-sm text-muted-foreground">Nenhum produto encontrado.</p>}
      </div>

      <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) { setShowAddScanner(false); setScannedCode(""); } }}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader><DialogTitle>Novo Produto</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-4">
            {showAddScanner ? (
              <BarcodeScanner
                onDetected={(code) => { setScannedCode(code); setShowAddScanner(false); toast({ title: "Codigo detectado: " + code }); }}
                onClose={() => setShowAddScanner(false)}
              />
            ) : (
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={() => setShowAddScanner(true)} data-testid="button-scan-barcode-add">
                  <Camera className="w-4 h-4 mr-1" /> Escanear Codigo
                </Button>
              </div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">Codigo</Label><Input name="code" required placeholder="BEB001" defaultValue={scannedCode} key={scannedCode} data-testid="input-product-code" /></div>
              <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" required placeholder="Coca-Cola 350ml" data-testid="input-product-name" /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1"><Label className="text-xs">Preco Venda (R$)</Label><Input name="price" type="number" step="0.01" required data-testid="input-product-price" /></div>
              <div className="space-y-1"><Label className="text-xs">Preco Custo (R$)</Label><Input name="costPrice" type="number" step="0.01" defaultValue="0" data-testid="input-product-cost" /></div>
              <div className="space-y-1"><Label className="text-xs">Estoque Inicial</Label><Input name="stockQty" type="number" step="0.001" defaultValue="0" data-testid="input-product-stock" /></div>
              <div className="space-y-1"><Label className="text-xs">Estoque Min</Label><Input name="minStock" type="number" step="0.001" defaultValue="0" data-testid="input-product-minstock" /></div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Unidade</Label>
                <Select name="unit" defaultValue="UN">
                  <SelectTrigger data-testid="select-product-unit"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UN">Unidade (UN)</SelectItem>
                    <SelectItem value="KG">Quilograma (KG)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select name="category" defaultValue="OTHER">
                  <SelectTrigger data-testid="select-product-category"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Fornecedor</Label>
                <Select name="supplierId">
                  <SelectTrigger data-testid="select-product-supplier"><SelectValue placeholder="Nenhum" /></SelectTrigger>
                  <SelectContent>
                    {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <input type="hidden" name="categoryId" value="" />
            <DialogFooter><Button type="submit" className="w-full" data-testid="button-save-product">Criar Produto</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader><DialogTitle>Editar Produto</DialogTitle></DialogHeader>
          {editingProduct && (
            <form onSubmit={handleEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">Codigo</Label><Input name="code" defaultValue={editingProduct.code} required data-testid="input-edit-code" /></div>
                <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" defaultValue={editingProduct.name} required data-testid="input-edit-name" /></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1"><Label className="text-xs">Preco Venda (R$)</Label><Input name="price" type="number" step="0.01" defaultValue={editingProduct.price} required data-testid="input-edit-price" /></div>
                <div className="space-y-1"><Label className="text-xs">Preco Custo (R$)</Label><Input name="costPrice" type="number" step="0.01" defaultValue={editingProduct.costPrice || "0"} data-testid="input-edit-cost" /></div>
                <div className="space-y-1"><Label className="text-xs">Estoque Min</Label><Input name="minStock" type="number" step="0.001" defaultValue={editingProduct.minStock || "0"} data-testid="input-edit-minstock" /></div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Unidade</Label>
                  <Select name="unit" defaultValue={editingProduct.unit}>
                    <SelectTrigger data-testid="select-edit-unit"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UN">Unidade (UN)</SelectItem>
                      <SelectItem value="KG">Quilograma (KG)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tipo</Label>
                  <Select name="category" defaultValue={editingProduct.category}>
                    <SelectTrigger data-testid="select-edit-category"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Fornecedor</Label>
                  <Select name="supplierId" defaultValue={editingProduct.supplierId || undefined}>
                    <SelectTrigger data-testid="select-edit-supplier"><SelectValue placeholder="Nenhum" /></SelectTrigger>
                    <SelectContent>
                      {suppliers.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button type="submit" className="w-full" data-testid="button-update-product">Atualizar Produto</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isMovOpen} onOpenChange={(open) => { setIsMovOpen(open); if (!open) setShowMovScanner(false); }}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader><DialogTitle>Registrar Movimentacao</DialogTitle></DialogHeader>
          <form onSubmit={handleMov} className="space-y-4">
            {showMovScanner && (
              <BarcodeScanner
                onDetected={(code) => {
                  const found = products.find(p => p.active && p.code.toLowerCase() === code.toLowerCase());
                  if (found) {
                    setSelectedProdId(found.id);
                    toast({ title: "Produto encontrado: " + found.name });
                  } else {
                    toast({ title: "Produto nao encontrado", description: "Codigo: " + code, variant: "destructive" });
                  }
                  setShowMovScanner(false);
                }}
                onClose={() => setShowMovScanner(false)}
              />
            )}
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <Label className="text-xs">Produto</Label>
                {!showMovScanner && (
                  <Button type="button" variant="outline" size="sm" onClick={() => setShowMovScanner(true)} data-testid="button-scan-barcode-movement">
                    <Camera className="w-3.5 h-3.5 mr-1" /> Escanear
                  </Button>
                )}
              </div>
              <Select name="productId" required value={selectedProdId} onValueChange={setSelectedProdId}>
                <SelectTrigger data-testid="select-movement-product"><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {products.filter(p => p.active).map(p => <SelectItem key={p.id} value={p.id}>{p.name} ({p.code})</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select name="type" required defaultValue="IN">
                  <SelectTrigger data-testid="select-movement-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="IN">Entrada</SelectItem>
                    <SelectItem value="OUT">Saida</SelectItem>
                    <SelectItem value="ADJUSTMENT">Ajuste</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Quantidade</Label>
                <Input name="quantity" type="number" step="0.001" required data-testid="input-movement-quantity" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Motivo</Label>
              <Input name="reason" placeholder="Ex: Entrega fornecedor" data-testid="input-movement-reason" />
            </div>
            <DialogFooter><Button type="submit" className="w-full" data-testid="button-submit-movement">Registrar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriesTab({ categories, products }: { categories: Category[]; products: Product[] }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/categories"] });

  const createMut = useMutation({
    mutationFn: api.createCategory,
    onSuccess: () => { invalidate(); setIsAddOpen(false); toast({ title: "Categoria criada" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Category> }) => api.updateCategory(id, data),
    onSuccess: () => { invalidate(); setIsEditOpen(false); setEditing(null); toast({ title: "Categoria atualizada" }); },
  });

  const deleteMut = useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: () => { invalidate(); toast({ title: "Categoria desativada" }); },
  });

  const productCountMap = products.reduce<Record<string, number>>((acc, p) => {
    const key = p.category;
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      name: fd.get("name") as string,
      type: fd.get("type") as any,
      description: fd.get("description") as string || undefined,
      color: fd.get("color") as string || "#6b7280",
      sortOrder: parseInt(fd.get("sortOrder") as string) || 0,
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editing.id,
      data: {
        name: fd.get("name") as string,
        type: fd.get("type") as any,
        description: fd.get("description") as string || undefined,
        color: fd.get("color") as string,
        sortOrder: parseInt(fd.get("sortOrder") as string) || 0,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{categories.length} categorias cadastradas</p>
        <Button size="sm" onClick={() => setIsAddOpen(true)} data-testid="button-add-category">
          <Plus className="w-4 h-4 mr-1" /> Nova Categoria
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.filter(c => c.active).map(cat => (
          <Card key={cat.id} data-testid={`card-category-${cat.id}`}>
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border" style={{ backgroundColor: cat.color || "#6b7280" }} />
                  <div>
                    <p className="font-medium text-sm">{cat.name}</p>
                    <p className="text-xs text-muted-foreground">{categoryLabels[cat.type] || cat.type}</p>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(cat); setIsEditOpen(true); }} data-testid={`button-edit-category-${cat.id}`}>
                    <Edit className="w-3.5 h-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => confirm("Desativar categoria?") && deleteMut.mutate(cat.id)} data-testid={`button-delete-category-${cat.id}`}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
              {cat.description && <p className="text-xs text-muted-foreground mt-2">{cat.description}</p>}
              <div className="mt-2 pt-2 border-t">
                <span className="text-xs text-muted-foreground">{productCountMap[cat.type] || 0} produtos</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader><DialogTitle>Nova Categoria</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" required data-testid="input-category-name" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select name="type" defaultValue="OTHER">
                  <SelectTrigger data-testid="select-category-type"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cor</Label>
                <Input name="color" type="color" defaultValue="#6b7280" className="h-9 p-1" data-testid="input-category-color" />
              </div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Descricao</Label><Input name="description" data-testid="input-category-description" /></div>
            <div className="space-y-1"><Label className="text-xs">Ordem</Label><Input name="sortOrder" type="number" defaultValue="0" data-testid="input-category-order" /></div>
            <DialogFooter><Button type="submit" className="w-full" data-testid="button-save-category">Criar</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader><DialogTitle>Editar Categoria</DialogTitle></DialogHeader>
          {editing && (
            <form onSubmit={handleEdit} className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" defaultValue={editing.name} required data-testid="input-edit-category-name" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Tipo</Label>
                  <Select name="type" defaultValue={editing.type}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Object.entries(categoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Cor</Label>
                  <Input name="color" type="color" defaultValue={editing.color || "#6b7280"} className="h-9 p-1" />
                </div>
              </div>
              <div className="space-y-1"><Label className="text-xs">Descricao</Label><Input name="description" defaultValue={editing.description || ""} /></div>
              <div className="space-y-1"><Label className="text-xs">Ordem</Label><Input name="sortOrder" type="number" defaultValue={editing.sortOrder} /></div>
              <DialogFooter><Button type="submit" className="w-full" data-testid="button-update-category">Atualizar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SuppliersTab({ suppliers, products }: { suppliers: Supplier[]; products: Product[] }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<Supplier | null>(null);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });

  const createMut = useMutation({
    mutationFn: api.createSupplier,
    onSuccess: () => { invalidate(); setIsAddOpen(false); toast({ title: "Fornecedor criado" }); },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Supplier> }) => api.updateSupplier(id, data),
    onSuccess: () => { invalidate(); setIsEditOpen(false); setEditing(null); toast({ title: "Fornecedor atualizado" }); },
  });

  const supplierProductCount = products.reduce<Record<string, number>>((acc, p) => {
    if (p.supplierId) acc[p.supplierId] = (acc[p.supplierId] || 0) + 1;
    return acc;
  }, {});

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      name: fd.get("name") as string,
      phone: fd.get("phone") as string || undefined,
      email: fd.get("email") as string || undefined,
      cnpj: fd.get("cnpj") as string || undefined,
      notes: fd.get("notes") as string || undefined,
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editing.id,
      data: {
        name: fd.get("name") as string,
        phone: fd.get("phone") as string || undefined,
        email: fd.get("email") as string || undefined,
        cnpj: fd.get("cnpj") as string || undefined,
        notes: fd.get("notes") as string || undefined,
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <p className="text-sm text-muted-foreground">{suppliers.filter(s => s.active).length} fornecedores ativos</p>
        <Button size="sm" onClick={() => setIsAddOpen(true)} data-testid="button-add-supplier">
          <Plus className="w-4 h-4 mr-1" /> Novo Fornecedor
        </Button>
      </div>

      <div className="block md:hidden space-y-3">
        {suppliers.filter(s => s.active).map(sup => (
          <Card key={sup.id} data-testid={`card-supplier-${sup.id}`}>
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium text-sm">{sup.name}</p>
                  {sup.cnpj && <p className="text-xs text-muted-foreground font-mono">{sup.cnpj}</p>}
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(sup); setIsEditOpen(true); }} data-testid={`button-edit-supplier-${sup.id}`}>
                  <Edit className="w-3.5 h-3.5" />
                </Button>
              </div>
              <div className="text-xs space-y-0.5 text-muted-foreground">
                {sup.phone && <p>Tel: {sup.phone}</p>}
                {sup.email && <p>Email: {sup.email}</p>}
              </div>
              <div className="pt-1 border-t">
                <span className="text-xs text-muted-foreground">{supplierProductCount[sup.id] || 0} produtos vinculados</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="hidden md:block overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nome</TableHead>
              <TableHead>CNPJ</TableHead>
              <TableHead>Telefone</TableHead>
              <TableHead>Email</TableHead>
              <TableHead className="text-center">Produtos</TableHead>
              <TableHead className="text-right">Acoes</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {suppliers.filter(s => s.active).map(sup => (
              <TableRow key={sup.id} data-testid={`row-supplier-${sup.id}`}>
                <TableCell className="font-medium">{sup.name}</TableCell>
                <TableCell className="font-mono text-xs">{sup.cnpj || "-"}</TableCell>
                <TableCell>{sup.phone || "-"}</TableCell>
                <TableCell>{sup.email || "-"}</TableCell>
                <TableCell className="text-center">{supplierProductCount[sup.id] || 0}</TableCell>
                <TableCell className="text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(sup); setIsEditOpen(true); }} data-testid={`button-edit-supplier-${sup.id}`}>
                    <Edit className="w-4 h-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {suppliers.filter(s => s.active).length === 0 && <p className="text-center py-8 text-sm text-muted-foreground">Nenhum fornecedor cadastrado.</p>}
      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader><DialogTitle>Novo Fornecedor</DialogTitle></DialogHeader>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" required data-testid="input-supplier-name" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label className="text-xs">CNPJ</Label><Input name="cnpj" placeholder="00.000.000/0000-00" data-testid="input-supplier-cnpj" /></div>
              <div className="space-y-1"><Label className="text-xs">Telefone</Label><Input name="phone" placeholder="(00) 00000-0000" data-testid="input-supplier-phone" /></div>
            </div>
            <div className="space-y-1"><Label className="text-xs">Email</Label><Input name="email" type="email" data-testid="input-supplier-email" /></div>
            <div className="space-y-1"><Label className="text-xs">Observacoes</Label><Input name="notes" data-testid="input-supplier-notes" /></div>
            <DialogFooter><Button type="submit" className="w-full" data-testid="button-save-supplier">Criar Fornecedor</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader><DialogTitle>Editar Fornecedor</DialogTitle></DialogHeader>
          {editing && (
            <form onSubmit={handleEdit} className="space-y-3">
              <div className="space-y-1"><Label className="text-xs">Nome</Label><Input name="name" defaultValue={editing.name} required data-testid="input-edit-supplier-name" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1"><Label className="text-xs">CNPJ</Label><Input name="cnpj" defaultValue={editing.cnpj || ""} /></div>
                <div className="space-y-1"><Label className="text-xs">Telefone</Label><Input name="phone" defaultValue={editing.phone || ""} /></div>
              </div>
              <div className="space-y-1"><Label className="text-xs">Email</Label><Input name="email" type="email" defaultValue={editing.email || ""} /></div>
              <div className="space-y-1"><Label className="text-xs">Observacoes</Label><Input name="notes" defaultValue={editing.notes || ""} /></div>
              <DialogFooter><Button type="submit" className="w-full" data-testid="button-update-supplier">Atualizar</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MovementsTab({ products }: { products: Product[] }) {
  const [typeFilter, setTypeFilter] = useState<string>("ALL");
  const [productFilter, setProductFilter] = useState<string>("ALL");

  const { data: movements = [], isLoading } = useQuery({
    queryKey: ["/api/stock-movements"],
    queryFn: () => api.getStockMovements(),
  });

  const productMap = Object.fromEntries(products.map(p => [p.id, p]));

  const filtered = movements.filter(m => {
    if (typeFilter !== "ALL" && m.type !== typeFilter) return false;
    if (productFilter !== "ALL" && m.productId !== productFilter) return false;
    return true;
  });

  const typeColors: Record<string, string> = {
    IN: "bg-green-100 text-green-800",
    OUT: "bg-red-100 text-red-800",
    ADJUSTMENT: "bg-blue-100 text-blue-800",
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger className="w-full sm:w-44" data-testid="select-filter-type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os tipos</SelectItem>
            <SelectItem value="IN">Entrada</SelectItem>
            <SelectItem value="OUT">Saida</SelectItem>
            <SelectItem value="ADJUSTMENT">Ajuste</SelectItem>
          </SelectContent>
        </Select>
        <Select value={productFilter} onValueChange={setProductFilter}>
          <SelectTrigger className="w-full sm:w-56" data-testid="select-filter-product"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">Todos os produtos</SelectItem>
            {products.filter(p => p.active).map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <p className="text-center py-8 text-sm text-muted-foreground">Carregando...</p>
      ) : (
        <>
          <div className="block md:hidden space-y-2">
            {filtered.map(m => {
              const prod = productMap[m.productId];
              return (
                <div key={m.id} className="border rounded-lg p-3 space-y-1" data-testid={`card-movement-${m.id}`}>
                  <div className="flex justify-between items-start">
                    <p className="font-medium text-sm">{prod?.name || m.productId}</p>
                    <Badge className={cn("text-xs", typeColors[m.type])}>{movementTypeLabels[m.type]}</Badge>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Qtd: <span className="font-mono font-medium text-foreground">{parseFloat(m.quantity).toFixed(3)}</span></span>
                    <span>{format(new Date(m.createdAt), "dd/MM/yy HH:mm", { locale: ptBR })}</span>
                  </div>
                  {m.reason && <p className="text-xs text-muted-foreground">{m.reason}</p>}
                </div>
              );
            })}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data/Hora</TableHead>
                  <TableHead>Produto</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                  <TableHead>Motivo</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map(m => {
                  const prod = productMap[m.productId];
                  return (
                    <TableRow key={m.id} data-testid={`row-movement-${m.id}`}>
                      <TableCell className="text-xs">{format(new Date(m.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}</TableCell>
                      <TableCell className="font-medium">{prod?.name || m.productId}</TableCell>
                      <TableCell><Badge className={cn("text-xs", typeColors[m.type])}>{movementTypeLabels[m.type]}</Badge></TableCell>
                      <TableCell className="text-right font-mono">{parseFloat(m.quantity).toFixed(3)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{m.reason || "-"}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
          {filtered.length === 0 && <p className="text-center py-8 text-sm text-muted-foreground">Nenhuma movimentacao encontrada.</p>}
        </>
      )}
    </div>
  );
}

function AiAnalysisCard() {
  const [analysis, setAnalysis] = useState("");
  const [loading, setLoading] = useState(false);

  const runAnalysis = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/inventory/ai-analysis", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" } });
      const data = await res.json();
      setAnalysis(data.analysis || "Sem dados");
    } catch { setAnalysis("Erro ao conectar com o servidor."); }
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-sm flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-purple-500" /> Analise IA do CMV
        </CardTitle>
        <Button size="sm" variant="outline" onClick={runAnalysis} disabled={loading} data-testid="button-ai-analysis">
          {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : <Sparkles className="w-3 h-3 mr-1" />}
          {loading ? "Analisando..." : "Analisar"}
        </Button>
      </CardHeader>
      {analysis && (
        <CardContent>
          <div className="bg-purple-50 rounded-lg p-4 text-sm whitespace-pre-wrap" data-testid="text-ai-analysis">{analysis}</div>
        </CardContent>
      )}
    </Card>
  );
}

function ReportsTab() {
  const today = new Date().toISOString().split("T")[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
  const [startDate, setStartDate] = useState(thirtyDaysAgo);
  const [endDate, setEndDate] = useState(today);

  const { data: report, isLoading } = useQuery<InventoryReport>({
    queryKey: ["/api/inventory/reports", startDate, endDate],
    queryFn: () => api.getInventoryReport(startDate, endDate),
  });

  const totalStockValue = report?.stockPosition.reduce((sum, p) => sum + parseFloat(p.totalValue), 0) || 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2 sm:items-end">
        <div className="space-y-1">
          <Label className="text-xs">Data Inicio</Label>
          <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="w-full sm:w-40" data-testid="input-report-start" />
        </div>
        <div className="space-y-1">
          <Label className="text-xs">Data Fim</Label>
          <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="w-full sm:w-40" data-testid="input-report-end" />
        </div>
      </div>

      {isLoading ? (
        <p className="text-center py-8 text-sm text-muted-foreground">Calculando relatorio...</p>
      ) : report ? (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card>
              <CardContent className="p-4 flex flex-col items-center">
                <DollarSign className="w-5 h-5 text-blue-500 mb-1" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Receita</span>
                <span className="text-lg font-bold" data-testid="text-report-revenue">{formatBRL(report.cmv.totalRevenue)}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center">
                <TrendingDown className="w-5 h-5 text-red-500 mb-1" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">CMV (Custo)</span>
                <span className="text-lg font-bold" data-testid="text-report-cmv">{formatBRL(report.cmv.totalCost)}</span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center">
                <BarChart3 className="w-5 h-5 text-orange-500 mb-1" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">CMV %</span>
                <span className={cn("text-lg font-bold", parseFloat(report.cmv.cmvPercent) > 35 ? "text-red-600" : "text-green-600")} data-testid="text-report-cmv-pct">
                  {report.cmv.cmvPercent}%
                </span>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4 flex flex-col items-center">
                <Package className="w-5 h-5 text-purple-500 mb-1" />
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Valor Estoque</span>
                <span className="text-lg font-bold" data-testid="text-report-stock-value">{formatBRL(totalStockValue)}</span>
              </CardContent>
            </Card>
          </div>

          {report.movementSummary.length > 0 && (
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Resumo de Movimentacoes</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {report.movementSummary.map(ms => (
                    <div key={ms.type} className="flex items-center justify-between border rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        {ms.type === "IN" ? <TrendingUp className="w-4 h-4 text-green-500" /> : ms.type === "OUT" ? <TrendingDown className="w-4 h-4 text-red-500" /> : <ArrowUpDown className="w-4 h-4 text-blue-500" />}
                        <span className="text-sm font-medium">{movementTypeLabels[ms.type]}</span>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-medium text-sm">{parseFloat(ms.totalQty).toFixed(3)}</p>
                        <p className="text-xs text-muted-foreground">{ms.count} registros</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {report.lowStock.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-500" /> Alertas de Estoque Baixo ({report.lowStock.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {report.lowStock.map(item => (
                    <div key={item.productId} className="flex items-center justify-between border rounded-lg p-3 bg-orange-50" data-testid={`alert-low-stock-${item.productId}`}>
                      <div>
                        <p className="font-medium text-sm">{item.productName}</p>
                        <p className="text-xs text-muted-foreground font-mono">{item.code}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-sm"><span className="text-orange-600 font-bold">{parseFloat(item.stockQty).toFixed(3)}</span> / {parseFloat(item.minStock).toFixed(3)} {item.unit}</p>
                        <p className="text-xs text-red-600">Deficit: {parseFloat(item.deficit).toFixed(3)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader className="pb-2"><CardTitle className="text-sm">Posicao de Estoque — Valoracao</CardTitle></CardHeader>
            <CardContent className="p-0 md:p-6 md:pt-0">
              <div className="block md:hidden space-y-2 p-3">
                {report.stockPosition.slice(0, 20).map(sp => (
                  <div key={sp.productId} className="flex justify-between items-center border-b pb-2 last:border-0">
                    <div>
                      <p className="text-sm font-medium">{sp.productName}</p>
                      <p className="text-xs text-muted-foreground">{parseFloat(sp.stockQty).toFixed(3)} {sp.unit} x {formatBRL(sp.costPrice)}</p>
                    </div>
                    <span className="font-mono text-sm font-medium">{formatBRL(sp.totalValue)}</span>
                  </div>
                ))}
              </div>
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Codigo</TableHead>
                      <TableHead>Produto</TableHead>
                      <TableHead className="text-right">Qtd Estoque</TableHead>
                      <TableHead className="text-right">Custo Unit.</TableHead>
                      <TableHead className="text-right">Valor Total</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {report.stockPosition.map(sp => (
                      <TableRow key={sp.productId}>
                        <TableCell className="font-mono text-xs">{sp.code}</TableCell>
                        <TableCell className="font-medium">{sp.productName}</TableCell>
                        <TableCell className="text-right font-mono">{parseFloat(sp.stockQty).toFixed(3)} {sp.unit}</TableCell>
                        <TableCell className="text-right">{formatBRL(sp.costPrice)}</TableCell>
                        <TableCell className="text-right font-medium">{formatBRL(sp.totalValue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className="border-t p-3 flex justify-end">
                <span className="font-bold text-sm">Total: {formatBRL(totalStockValue)}</span>
              </div>
            </CardContent>
          </Card>

          <AiAnalysisCard />
        </>
      ) : null}
    </div>
  );
}

export default function InventoryPage() {
  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["/api/products"],
    queryFn: api.getProducts,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ["/api/categories"],
    queryFn: api.getCategories,
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["/api/suppliers"],
    queryFn: api.getSuppliers,
  });

  const lowStockCount = products.filter(p => p.active && parseFloat(p.stockQty) < parseFloat(p.minStock || "0") && parseFloat(p.minStock || "0") > 0).length;

  return (
    <Layout>
      <div className="p-3 sm:p-4 md:p-6 space-y-4">
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight" data-testid="text-page-title">Gestao de Estoque</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {products.filter(p => p.active).length} produtos ativos
            {lowStockCount > 0 && <span className="text-orange-600 ml-2">({lowStockCount} abaixo do minimo)</span>}
          </p>
        </div>

        {loadingProducts ? (
          <p className="text-center py-10 text-sm text-muted-foreground">Carregando...</p>
        ) : (
          <Tabs defaultValue="produtos" className="w-full">
            <TabsList className="w-full grid grid-cols-5 h-auto">
              <TabsTrigger value="produtos" className="text-xs sm:text-sm py-2" data-testid="tab-produtos">
                <Package className="w-3.5 h-3.5 mr-1 hidden sm:inline" /> Produtos
              </TabsTrigger>
              <TabsTrigger value="categorias" className="text-xs sm:text-sm py-2" data-testid="tab-categorias">
                <Tags className="w-3.5 h-3.5 mr-1 hidden sm:inline" /> Categorias
              </TabsTrigger>
              <TabsTrigger value="fornecedores" className="text-xs sm:text-sm py-2" data-testid="tab-fornecedores">
                <Truck className="w-3.5 h-3.5 mr-1 hidden sm:inline" /> Fornecedores
              </TabsTrigger>
              <TabsTrigger value="movimentacoes" className="text-xs sm:text-sm py-2" data-testid="tab-movimentacoes">
                <ArrowUpDown className="w-3.5 h-3.5 mr-1 hidden sm:inline" /> Mov.
              </TabsTrigger>
              <TabsTrigger value="relatorios" className="text-xs sm:text-sm py-2" data-testid="tab-relatorios">
                <BarChart3 className="w-3.5 h-3.5 mr-1 hidden sm:inline" /> Relatorios
              </TabsTrigger>
            </TabsList>

            <TabsContent value="produtos" className="mt-4">
              <ProductsTab products={products} categories={categories} suppliers={suppliers} />
            </TabsContent>
            <TabsContent value="categorias" className="mt-4">
              <CategoriesTab categories={categories} products={products} />
            </TabsContent>
            <TabsContent value="fornecedores" className="mt-4">
              <SuppliersTab suppliers={suppliers} products={products} />
            </TabsContent>
            <TabsContent value="movimentacoes" className="mt-4">
              <MovementsTab products={products} />
            </TabsContent>
            <TabsContent value="relatorios" className="mt-4">
              <ReportsTab />
            </TabsContent>
          </Tabs>
        )}
      </div>
    </Layout>
  );
}
