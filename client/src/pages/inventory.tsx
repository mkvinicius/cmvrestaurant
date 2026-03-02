import { useState } from "react";
import { Layout } from "@/components/layout";
import { api, type Product, type ActivityLog, type UnitType } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, History, Settings2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const categoryLabels: Record<string, string> = {
  BUFFET: "Buffet",
  DRINK: "Bebida",
  DESSERT: "Sobremesa",
  OTHER: "Outros",
};

export default function InventoryPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isMovementDialogOpen, setIsMovementDialogOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  const { data: products = [], isLoading: isLoadingProducts } = useQuery({
    queryKey: ["/api/products"],
    queryFn: api.getProducts,
  });

  const { data: activityLogs = [] } = useQuery<ActivityLog[]>({
    queryKey: ["/api/activity-logs"],
    queryFn: () => api.getActivityLogs(50),
    enabled: isAdmin,
  });

  const createProductMutation = useMutation({
    mutationFn: api.createProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-logs"] });
      setIsAddDialogOpen(false);
      toast({ title: "Produto criado com sucesso" });
    },
  });

  const updateProductMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Product> }) =>
      api.updateProduct(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-logs"] });
      setIsEditDialogOpen(false);
      setEditingProduct(null);
      toast({ title: "Produto atualizado com sucesso" });
    },
  });

  const deleteProductMutation = useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-logs"] });
      toast({ title: "Produto removido com sucesso" });
    },
  });

  const createMovementMutation = useMutation({
    mutationFn: api.createStockMovement,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/products"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stock-movements"] });
      queryClient.invalidateQueries({ queryKey: ["/api/activity-logs"] });
      setIsMovementDialogOpen(false);
      toast({ title: "Movimentação de estoque registrada" });
    },
  });

  const handleAddProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      code: formData.get("code") as string,
      name: formData.get("name") as string,
      price: formData.get("price") as string,
      unit: formData.get("unit") as UnitType,
      category: formData.get("category") as any,
      stockQty: formData.get("initialStock") as string || "0",
      active: true,
    };
    createProductMutation.mutate(data);
  };

  const handleEditProduct = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;
    const formData = new FormData(e.currentTarget);
    const data = {
      code: formData.get("code") as string,
      name: formData.get("name") as string,
      price: formData.get("price") as string,
      unit: formData.get("unit") as UnitType,
      category: formData.get("category") as any,
      active: formData.get("active") === "on",
    };
    updateProductMutation.mutate({ id: editingProduct.id, data });
  };

  const handleCreateMovement = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      productId: formData.get("productId") as string,
      type: formData.get("type") as "IN" | "OUT" | "ADJUSTMENT",
      quantity: formData.get("quantity") as string,
      reason: formData.get("reason") as string,
    };
    createMovementMutation.mutate(data);
  };

  return (
    <Layout>
      <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight" data-testid="text-page-title">Gestão de Estoque</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Gerencie seus produtos e acompanhe os níveis de estoque.</p>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Dialog open={isMovementDialogOpen} onOpenChange={setIsMovementDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="flex-1 sm:flex-none md:size-default text-xs md:text-sm" data-testid="button-stock-movement">
                  <History className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1 md:mr-2" />
                  <span className="hidden sm:inline">Movimentação</span>
                  <span className="sm:hidden">Mov.</span>
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-sm md:text-base">Registrar Movimentação de Estoque</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateMovement} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="productId" className="text-sm">Produto</Label>
                    <Select name="productId" required defaultValue={selectedProductId}>
                      <SelectTrigger data-testid="select-movement-product">
                        <SelectValue placeholder="Selecione um produto" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name} ({p.code})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="type" className="text-sm">Tipo de Movimentação</Label>
                      <Select name="type" required defaultValue="IN">
                        <SelectTrigger data-testid="select-movement-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IN">Entrada</SelectItem>
                          <SelectItem value="OUT">Saída</SelectItem>
                          <SelectItem value="ADJUSTMENT">Ajuste</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="quantity" className="text-sm">Quantidade</Label>
                      <Input
                        id="quantity"
                        name="quantity"
                        type="number"
                        step="0.001"
                        required
                        placeholder="0,000"
                        data-testid="input-movement-quantity"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="reason" className="text-sm">Motivo / Observação</Label>
                    <Input
                      id="reason"
                      name="reason"
                      placeholder="Ex: Entrega do fornecedor, avaria, etc."
                      data-testid="input-movement-reason"
                    />
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full sm:w-auto text-sm" data-testid="button-submit-movement">Registrar Movimentação</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="flex-1 sm:flex-none md:size-default text-xs md:text-sm" data-testid="button-add-product">
                  <Plus className="w-3.5 h-3.5 md:w-4 md:h-4 mr-1 md:mr-2" />
                  Adicionar Produto
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[95vw] sm:max-w-lg">
                <DialogHeader>
                  <DialogTitle className="text-sm md:text-base">Novo Produto</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleAddProduct} className="space-y-4 py-2 md:py-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="code" className="text-sm">Código do Produto</Label>
                      <Input id="code" name="code" required placeholder="Ex: BEB001" data-testid="input-product-code" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-sm">Nome do Produto</Label>
                      <Input id="name" name="name" required placeholder="Ex: Coca-Cola 350ml" data-testid="input-product-name" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="price" className="text-sm">Preço (R$)</Label>
                      <Input id="price" name="price" type="number" step="0.01" required placeholder="0,00" data-testid="input-product-price" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unit" className="text-sm">Unidade</Label>
                      <Select name="unit" defaultValue="UN">
                        <SelectTrigger data-testid="select-product-unit">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="UN">Unidade (UN)</SelectItem>
                          <SelectItem value="KG">Quilograma (KG)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="initialStock" className="text-sm">Estoque Inicial</Label>
                      <Input id="initialStock" name="initialStock" type="number" step="0.001" defaultValue="0" data-testid="input-product-stock" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="category" className="text-sm">Categoria</Label>
                    <Select name="category" defaultValue="OTHER">
                      <SelectTrigger data-testid="select-product-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="BUFFET">Buffet</SelectItem>
                        <SelectItem value="DRINK">Bebida</SelectItem>
                        <SelectItem value="DESSERT">Sobremesa</SelectItem>
                        <SelectItem value="OTHER">Outros</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <DialogFooter className="pt-4">
                    <Button type="submit" className="w-full text-sm" data-testid="button-save-product">Criar Produto</Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm md:text-base">Produtos</CardTitle>
          </CardHeader>
          <CardContent className="p-0 md:p-6 md:pt-0">
            {isLoadingProducts ? (
              <p className="text-center py-10 text-sm text-muted-foreground">Carregando produtos...</p>
            ) : products.length === 0 ? (
              <p className="text-center py-10 text-sm text-muted-foreground">Nenhum produto encontrado.</p>
            ) : (
              <>
                <div className="block md:hidden space-y-3 px-3 pb-3">
                  {products.map((product) => (
                    <div
                      key={product.id}
                      className="border rounded-lg p-3 space-y-2"
                      data-testid={`row-product-${product.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <p className="font-medium text-sm">{product.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{product.code}</p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditingProduct(product);
                              setIsEditDialogOpen(true);
                            }}
                            data-testid={`button-edit-product-${product.id}`}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => {
                              if (confirm("Tem certeza que deseja excluir este produto?")) {
                                deleteProductMutation.mutate(product.id);
                              }
                            }}
                            data-testid={`button-delete-product-${product.id}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2 items-center">
                        <Badge variant="outline" className="text-xs">{categoryLabels[product.category] || product.category}</Badge>
                        <Badge variant={product.active ? "default" : "secondary"} className="text-xs">
                          {product.active ? "Ativo" : "Inativo"}
                        </Badge>
                        <span className="text-xs text-muted-foreground">{product.unit}</span>
                      </div>
                      <div className="flex justify-between items-center pt-1 border-t">
                        <span className="text-sm font-medium">R$ {parseFloat(product.price).toFixed(2)}</span>
                        <span className="font-mono text-sm font-medium">
                          Estoque: {parseFloat(product.stockQty).toFixed(product.unit === "KG" ? 3 : 0)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Código</TableHead>
                        <TableHead>Nome</TableHead>
                        <TableHead>Categoria</TableHead>
                        <TableHead>Unidade</TableHead>
                        <TableHead className="text-right">Preço</TableHead>
                        <TableHead className="text-right">Estoque</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {products.map((product) => (
                        <TableRow key={product.id} data-testid={`row-product-${product.id}`}>
                          <TableCell className="font-mono text-xs">{product.code}</TableCell>
                          <TableCell className="font-medium">{product.name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{categoryLabels[product.category] || product.category}</Badge>
                          </TableCell>
                          <TableCell>{product.unit}</TableCell>
                          <TableCell className="text-right">R$ {parseFloat(product.price).toFixed(2)}</TableCell>
                          <TableCell className="text-right font-mono">
                            {parseFloat(product.stockQty).toFixed(product.unit === "KG" ? 3 : 0)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={product.active ? "default" : "secondary"}>
                              {product.active ? "Ativo" : "Inativo"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setEditingProduct(product);
                                  setIsEditDialogOpen(true);
                                }}
                                data-testid={`button-edit-product-${product.id}`}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => {
                                  if (confirm("Tem certeza que deseja excluir este produto?")) {
                                    deleteProductMutation.mutate(product.id);
                                  }
                                }}
                                data-testid={`button-delete-product-${product.id}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
          <Card className="flex flex-col">
            <CardHeader className="pb-2 md:pb-4">
              <CardTitle className="flex items-center gap-2 text-sm md:text-base">
                <History className="w-4 h-4 md:w-5 md:h-5" />
                Atividade Recente
              </CardTitle>
            </CardHeader>
            <CardContent className="flex-1">
              <ScrollArea className="h-[250px] md:h-[300px]">
                <div className="space-y-3 md:space-y-4">
                  {activityLogs.length === 0 ? (
                    <p className="text-center text-muted-foreground py-10 text-xs md:text-sm">Nenhuma atividade recente.</p>
                  ) : (
                    activityLogs.map((log) => (
                      <div key={log.id} className="flex gap-2 md:gap-3 text-xs md:text-sm border-b pb-2 md:pb-3 last:border-0" data-testid={`log-item-${log.id}`}>
                        <div className="mt-0.5">
                          <Settings2 className="w-3.5 h-3.5 md:w-4 md:h-4 text-muted-foreground" />
                        </div>
                        <div className="space-y-0.5 md:space-y-1 min-w-0">
                          <p className="font-medium leading-none text-xs md:text-sm">
                            {log.action} <span className="text-muted-foreground">em</span> {log.entity}
                          </p>
                          {log.details && (
                            <p className="text-[10px] md:text-xs text-muted-foreground truncate">{log.details}</p>
                          )}
                          <p className="text-[10px] text-muted-foreground">
                            {format(new Date(log.createdAt), "dd MMM, HH:mm:ss", { locale: ptBR })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2 md:pb-4">
              <CardTitle className="text-sm md:text-base">Verificação Rápida de Estoque</CardTitle>
            </CardHeader>
            <CardContent>
               <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                    <div className="bg-orange-50 border border-orange-200 rounded-lg p-3 md:p-4 flex flex-col items-center justify-center">
                       <span className="text-[10px] md:text-xs text-orange-600 font-medium uppercase tracking-wider mb-1">Estoque Baixo</span>
                       <span className="text-2xl md:text-3xl font-bold text-orange-700">
                          {products.filter(p => parseFloat(p.stockQty) <= parseFloat(p.minStock || "0")).length}
                       </span>
                    </div>
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 md:p-4 flex flex-col items-center justify-center">
                       <span className="text-[10px] md:text-xs text-blue-600 font-medium uppercase tracking-wider mb-1">Total de Produtos</span>
                       <span className="text-2xl md:text-3xl font-bold text-blue-700">{products.length}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-xs md:text-sm">Resumo de Produtos</Label>
                    <div className="text-xs md:text-sm space-y-1">
                       {products.slice(0, 5).map(p => (
                         <div key={p.id} className="flex justify-between items-center py-1">
                            <span className="truncate mr-2">{p.name}</span>
                            <span className={cn(
                              "font-mono font-medium whitespace-nowrap text-xs md:text-sm",
                              parseFloat(p.stockQty) <= parseFloat(p.minStock || "0") ? "text-destructive" : "text-muted-foreground"
                            )}>
                              {parseFloat(p.stockQty).toFixed(p.unit === "KG" ? 3 : 0)} {p.unit}
                            </span>
                         </div>
                       ))}
                       {products.length > 5 && (
                         <p className="text-[10px] md:text-xs text-center text-muted-foreground pt-2">E mais {products.length - 5} produtos...</p>
                       )}
                    </div>
                  </div>
               </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-sm md:text-base">Editar Produto</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <form onSubmit={handleEditProduct} className="space-y-4 py-2 md:py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-code" className="text-sm">Código do Produto</Label>
                  <Input id="edit-code" name="code" defaultValue={editingProduct.code} required data-testid="input-edit-code" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name" className="text-sm">Nome do Produto</Label>
                  <Input id="edit-name" name="name" defaultValue={editingProduct.name} required data-testid="input-edit-name" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-price" className="text-sm">Preço (R$)</Label>
                  <Input id="edit-price" name="price" type="number" step="0.01" defaultValue={editingProduct.price} required data-testid="input-edit-price" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-unit" className="text-sm">Unidade</Label>
                  <Select name="unit" defaultValue={editingProduct.unit}>
                    <SelectTrigger data-testid="select-edit-unit">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="UN">Unidade (UN)</SelectItem>
                      <SelectItem value="KG">Quilograma (KG)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category" className="text-sm">Categoria</Label>
                <Select name="category" defaultValue={editingProduct.category}>
                  <SelectTrigger data-testid="select-edit-category">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="BUFFET">Buffet</SelectItem>
                    <SelectItem value="DRINK">Bebida</SelectItem>
                    <SelectItem value="DESSERT">Sobremesa</SelectItem>
                    <SelectItem value="OTHER">Outros</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="edit-active"
                  name="active"
                  defaultChecked={editingProduct.active}
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                  data-testid="checkbox-edit-active"
                />
                <Label htmlFor="edit-active" className="text-sm">Produto ativo</Label>
              </div>
              <DialogFooter className="pt-4">
                <Button type="submit" className="w-full text-sm" data-testid="button-update-product">Atualizar Produto</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </Layout>
  );
}
