import { useState } from "react";
import { Layout } from "@/components/layout";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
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
import { Plus, Edit, Trash2, Loader2 } from "lucide-react";

interface EmployeeVacation {
  id: string;
  employeeName: string;
  hireDate: string;
  startDate: string;
  endDate: string;
  soldValue: string | null;
  createdAt: string;
}

function formatBRL(v: string | number | null | undefined): string {
  return `R$ ${parseFloat(String(v || "0")).toFixed(2).replace(".", ",")}`;
}

export default function RHPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editing, setEditing] = useState<EmployeeVacation | null>(null);

  const { data: vacations = [], isLoading } = useQuery<EmployeeVacation[]>({
    queryKey: ["/api/employee-vacations"],
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/employee-vacations"] });

  const createMut = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/employee-vacations", data);
      return res.json();
    },
    onSuccess: () => { invalidate(); setIsAddOpen(false); toast({ title: "Férias registradas com sucesso" }); },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => {
      const res = await apiRequest("PATCH", `/api/employee-vacations/${id}`, data);
      return res.json();
    },
    onSuccess: () => { invalidate(); setIsEditOpen(false); setEditing(null); toast({ title: "Férias atualizadas" }); },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/employee-vacations/${id}`);
    },
    onSuccess: () => { invalidate(); toast({ title: "Registro removido" }); },
    onError: (e: Error) => toast({ title: "Erro", description: e.message, variant: "destructive" }),
  });

  const handleAdd = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    createMut.mutate({
      employeeName: fd.get("employeeName") as string,
      hireDate: fd.get("hireDate") as string,
      startDate: fd.get("startDate") as string,
      endDate: fd.get("endDate") as string,
      soldValue: fd.get("soldValue") as string || null,
    });
  };

  const handleEdit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editing) return;
    const fd = new FormData(e.currentTarget);
    updateMut.mutate({
      id: editing.id,
      data: {
        employeeName: fd.get("employeeName") as string,
        hireDate: fd.get("hireDate") as string,
        startDate: fd.get("startDate") as string,
        endDate: fd.get("endDate") as string,
        soldValue: fd.get("soldValue") as string || null,
      },
    });
  };

  return (
    <Layout>
      <div className="p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold" data-testid="text-rh-title">RH</h1>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="text-lg" data-testid="text-ferias-title">Férias</CardTitle>
            <Button size="sm" onClick={() => setIsAddOpen(true)} data-testid="button-add-vacation">
              <Plus className="w-4 h-4 mr-1" /> Nova Férias
            </Button>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin" />
              </div>
            ) : (
              <>
                <div className="block md:hidden space-y-3">
                  {vacations.map((v) => (
                    <div key={v.id} className="border rounded-lg p-3 space-y-2" data-testid={`card-vacation-${v.id}`}>
                      <div className="flex justify-between items-start">
                        <p className="font-medium text-sm" data-testid={`text-employee-name-${v.id}`}>{v.employeeName}</p>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => { setEditing(v); setIsEditOpen(true); }} data-testid={`button-edit-vacation-${v.id}`}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => confirm("Excluir este registro?") && deleteMut.mutate(v.id)} data-testid={`button-delete-vacation-${v.id}`}>
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-xs">
                        <div><span className="text-muted-foreground">Contratação:</span> {v.hireDate}</div>
                        <div><span className="text-muted-foreground">Início:</span> {v.startDate}</div>
                        <div><span className="text-muted-foreground">Fim:</span> {v.endDate}</div>
                        <div><span className="text-muted-foreground">Valor Vendido:</span> {v.soldValue ? formatBRL(v.soldValue) : "-"}</div>
                      </div>
                    </div>
                  ))}
                  {vacations.length === 0 && (
                    <p className="text-center py-8 text-sm text-muted-foreground" data-testid="text-no-vacations">Nenhuma férias registrada.</p>
                  )}
                </div>

                <div className="hidden md:block overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nome Funcionário</TableHead>
                        <TableHead>Data Contratação</TableHead>
                        <TableHead>Início Férias</TableHead>
                        <TableHead>Fim Férias</TableHead>
                        <TableHead className="text-right">Valor Vendido (R$)</TableHead>
                        <TableHead className="text-right">Ações</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {vacations.map((v) => (
                        <TableRow key={v.id} data-testid={`row-vacation-${v.id}`}>
                          <TableCell className="font-medium" data-testid={`text-employee-name-${v.id}`}>{v.employeeName}</TableCell>
                          <TableCell>{v.hireDate}</TableCell>
                          <TableCell>{v.startDate}</TableCell>
                          <TableCell>{v.endDate}</TableCell>
                          <TableCell className="text-right">{v.soldValue ? formatBRL(v.soldValue) : "-"}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { setEditing(v); setIsEditOpen(true); }} data-testid={`button-edit-vacation-${v.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir este registro?") && deleteMut.mutate(v.id)} data-testid={`button-delete-vacation-${v.id}`}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {vacations.length === 0 && (
                    <p className="text-center py-8 text-sm text-muted-foreground" data-testid="text-no-vacations">Nenhuma férias registrada.</p>
                  )}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-lg">
            <DialogHeader><DialogTitle>Registrar Férias</DialogTitle></DialogHeader>
            <form onSubmit={handleAdd} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Nome Funcionário</Label>
                <Input name="employeeName" required placeholder="Nome completo" data-testid="input-vacation-employee" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Data Contratação</Label>
                  <Input name="hireDate" type="date" required data-testid="input-vacation-hire-date" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Início Férias</Label>
                  <Input name="startDate" type="date" required data-testid="input-vacation-start-date" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Fim Férias</Label>
                  <Input name="endDate" type="date" required data-testid="input-vacation-end-date" />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Valor Vendido (R$)</Label>
                  <Input name="soldValue" type="number" step="0.01" placeholder="0,00" data-testid="input-vacation-sold-value" />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" className="w-full" disabled={createMut.isPending} data-testid="button-save-vacation">
                  {createMut.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                  Registrar Férias
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <Dialog open={isEditOpen} onOpenChange={(open) => { setIsEditOpen(open); if (!open) setEditing(null); }}>
          <DialogContent className="max-w-[95vw] sm:max-w-lg">
            <DialogHeader><DialogTitle>Editar Férias</DialogTitle></DialogHeader>
            {editing && (
              <form onSubmit={handleEdit} className="space-y-4">
                <div className="space-y-1">
                  <Label className="text-xs">Nome Funcionário</Label>
                  <Input name="employeeName" required defaultValue={editing.employeeName} data-testid="input-edit-vacation-employee" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Data Contratação</Label>
                    <Input name="hireDate" type="date" required defaultValue={editing.hireDate} data-testid="input-edit-vacation-hire-date" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Início Férias</Label>
                    <Input name="startDate" type="date" required defaultValue={editing.startDate} data-testid="input-edit-vacation-start-date" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Fim Férias</Label>
                    <Input name="endDate" type="date" required defaultValue={editing.endDate} data-testid="input-edit-vacation-end-date" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Valor Vendido (R$)</Label>
                    <Input name="soldValue" type="number" step="0.01" defaultValue={editing.soldValue || ""} data-testid="input-edit-vacation-sold-value" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="submit" className="w-full" disabled={updateMut.isPending} data-testid="button-update-vacation">
                    {updateMut.isPending && <Loader2 className="w-4 h-4 mr-1 animate-spin" />}
                    Atualizar Férias
                  </Button>
                </DialogFooter>
              </form>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
