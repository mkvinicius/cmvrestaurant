import { useState } from "react";
import { Layout } from "@/components/layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, ClipboardList } from "lucide-react";

interface AssetCount {
  id: string;
  date: string;
  itemName: string;
  quantity: number;
  responsiblePerson: string;
  createdAt: string;
}

export default function Patrimonio() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<AssetCount | null>(null);

  const { data: assetCounts = [] } = useQuery<AssetCount[]>({
    queryKey: ["/api/asset-counts"],
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["/api/asset-counts"] });
  };

  const createMut = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/asset-counts", data);
      return res.json();
    },
    onSuccess: () => {
      invalidate();
      setIsAddOpen(false);
      toast({ title: "Contagem registrada com sucesso" });
    },
    onError: (err: any) => {
      toast({ title: "Erro ao registrar contagem", description: err.message, variant: "destructive" });
    },
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/asset-counts/${id}`, data);
      return res.json();
    },
    onSuccess: () => {
      invalidate();
      setIsEditOpen(false);
      setEditing(null);
      toast({ title: "Contagem atualizada" });
    },
    onError: (err: any) => {
      toast({ title: "Erro ao atualizar contagem", description: err.message, variant: "destructive" });
    },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/asset-counts/${id}`);
    },
    onSuccess: () => {
      invalidate();
      toast({ title: "Contagem removida" });
    },
    onError: (err: any) => {
      toast({ title: "Erro ao remover contagem", description: err.message, variant: "destructive" });
    },
  });

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      date: fd.get("date") as string,
      itemName: fd.get("itemName") as string,
      quantity: parseInt(fd.get("quantity") as string) || 0,
      responsiblePerson: fd.get("responsiblePerson") as string,
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editing.id,
      data: {
        date: fd.get("date") as string,
        itemName: fd.get("itemName") as string,
        quantity: parseInt(fd.get("quantity") as string) || 0,
        responsiblePerson: fd.get("responsiblePerson") as string,
      },
    });
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <Layout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-6 h-6" />
            <h1 className="text-2xl font-bold" data-testid="text-patrimonio-title">Patrimônio</h1>
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-lg">Contagem de Itens</CardTitle>
            <Button size="sm" onClick={() => setIsAddOpen(true)} data-testid="button-add-asset-count">
              <Plus className="w-4 h-4 mr-1" /> Nova Contagem
            </Button>
          </CardHeader>
          <CardContent>
            <div className="block md:hidden space-y-3">
              {assetCounts.map((item) => (
                <div key={item.id} className="border rounded-lg p-3 space-y-2" data-testid={`card-asset-count-${item.id}`}>
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-medium text-sm">{item.itemName}</p>
                      <p className="text-xs text-muted-foreground">{item.date}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(item); setIsEditOpen(true); }} data-testid={`button-edit-asset-count-${item.id}`}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => confirm("Excluir esta contagem?") && deleteMut.mutate(item.id)} data-testid={`button-delete-asset-count-${item.id}`}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs pt-1 border-t">
                    <div><span className="text-muted-foreground">Quantidade:</span> <span className="font-medium">{item.quantity}</span></div>
                    <div><span className="text-muted-foreground">Responsável:</span> <span className="font-medium">{item.responsiblePerson}</span></div>
                  </div>
                </div>
              ))}
              {assetCounts.length === 0 && (
                <p className="text-center py-8 text-sm text-muted-foreground" data-testid="text-no-asset-counts">Nenhuma contagem registrada.</p>
              )}
            </div>

            <div className="hidden md:block overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead className="text-right">Quantidade</TableHead>
                    <TableHead>Responsável</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {assetCounts.map((item) => (
                    <TableRow key={item.id} data-testid={`row-asset-count-${item.id}`}>
                      <TableCell>{item.date}</TableCell>
                      <TableCell className="font-medium">{item.itemName}</TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell>{item.responsiblePerson}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(item); setIsEditOpen(true); }} data-testid={`button-edit-asset-count-${item.id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir esta contagem?") && deleteMut.mutate(item.id)} data-testid={`button-delete-asset-count-${item.id}`}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {assetCounts.length === 0 && (
                <p className="text-center py-8 text-sm text-muted-foreground" data-testid="text-no-asset-counts">Nenhuma contagem registrada.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-md">
            <DialogHeader><DialogTitle>Nova Contagem</DialogTitle></DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Data</Label>
                  <Input name="date" type="date" defaultValue={today} required data-testid="input-asset-date" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Item</Label>
                  <Input name="itemName" required placeholder="Ex: Mesa, Cadeira..." data-testid="input-asset-item" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Quantidade</Label>
                  <Input name="quantity" type="number" min="0" required data-testid="input-asset-quantity" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Responsável</Label>
                  <Input name="responsiblePerson" required placeholder="Nome do responsável" data-testid="input-asset-responsible" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full" data-testid="button-save-asset-count">Registrar Contagem</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) setEditing(null); }}>
          <DialogContent className="max-w-[95vw] sm:max-w-md">
            <DialogHeader><DialogTitle>Editar Contagem</DialogTitle></DialogHeader>
            {editing && (
              <form onSubmit={handleEdit} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Data</Label>
                    <Input name="date" type="date" defaultValue={editing.date} required data-testid="input-edit-asset-date" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Item</Label>
                    <Input name="itemName" defaultValue={editing.itemName} required data-testid="input-edit-asset-item" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Quantidade</Label>
                    <Input name="quantity" type="number" min="0" defaultValue={editing.quantity} required data-testid="input-edit-asset-quantity" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Responsável</Label>
                    <Input name="responsiblePerson" defaultValue={editing.responsiblePerson} required data-testid="input-edit-asset-responsible" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full" data-testid="button-update-asset-count">Atualizar Contagem</Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
