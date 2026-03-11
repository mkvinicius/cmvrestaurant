import { useState, useMemo } from "react";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2 } from "lucide-react";
import type {
  FinancialEntry, LunchRevenue, ThirteenthSalary,
} from "@shared/schema";
import { formatBRL } from "@/lib/utils";

function getBusinessDaysInMonth(year: number, month: number): number {
  let count = 0;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let d = 1; d <= daysInMonth; d++) {
    const day = new Date(year, month, d).getDay();
    if (day !== 0 && day !== 6) count++;
  }
  return count;
}

function LancamentosTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<FinancialEntry | null>(null);
  const [form, setForm] = useState({ description: "", value: "", date: new Date().toISOString().split("T")[0], paymentMethod: "Dinheiro" });

  const { data: entries = [] } = useQuery<FinancialEntry[]>({
    queryKey: ["/api/financial-entries"],
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/financial-entries"] });

  const createMut = useMutation({
    mutationFn: async (data: any) => { const res = await apiRequest("POST", "/api/financial-entries", data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); toast({ title: "Lançamento criado" }); },
    onError: (err: any) => { toast({ title: "Erro ao criar lançamento", description: err.message, variant: "destructive" }); },
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => { const res = await apiRequest("PATCH", `/api/financial-entries/${id}`, data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); setEditing(null); toast({ title: "Lançamento atualizado" }); },
    onError: (err: any) => { toast({ title: "Erro ao atualizar", description: err.message, variant: "destructive" }); },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/financial-entries/${id}`); },
    onSuccess: () => { invalidate(); toast({ title: "Lançamento removido" }); },
    onError: (err: any) => { toast({ title: "Erro ao remover", description: err.message, variant: "destructive" }); },
  });

  const total = useMemo(() => entries.reduce((sum, e) => sum + parseFloat(String(e.value || "0")), 0), [entries]);

  const openCreate = () => {
    setEditing(null);
    setForm({ description: "", value: "", date: new Date().toISOString().split("T")[0], paymentMethod: "Dinheiro" });
    setIsOpen(true);
  };

  const openEdit = (entry: FinancialEntry) => {
    setEditing(entry);
    setForm({ description: entry.description, value: String(entry.value), date: entry.date, paymentMethod: entry.paymentMethod });
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.description || !form.value) {
      toast({ variant: "destructive", title: "Preencha todos os campos obrigatórios" });
      return;
    }
    if (editing) {
      updateMut.mutate({ id: editing.id, data: form });
    } else {
      createMut.mutate(form);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold" data-testid="text-lancamentos-title">Lançamentos Financeiros</h2>
        <Button size="sm" onClick={openCreate} data-testid="button-add-entry">
          <Plus className="w-4 h-4 mr-1" /> Novo Lançamento
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Descrição</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Método</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {entries.map(entry => (
                  <TableRow key={entry.id} data-testid={`row-entry-${entry.id}`}>
                    <TableCell className="font-medium" data-testid={`text-entry-desc-${entry.id}`}>{entry.description}</TableCell>
                    <TableCell className="text-right" data-testid={`text-entry-value-${entry.id}`}>{formatBRL(entry.value)}</TableCell>
                    <TableCell data-testid={`text-entry-date-${entry.id}`}>{entry.date}</TableCell>
                    <TableCell>
                      <Badge variant="outline" data-testid={`badge-entry-method-${entry.id}`}>{entry.paymentMethod}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(entry)} data-testid={`button-edit-entry-${entry.id}`}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir este lançamento?") && deleteMut.mutate(entry.id)} data-testid={`button-delete-entry-${entry.id}`}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
                {entries.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum lançamento encontrado.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <div className="border-t p-3 flex justify-end">
            <span className="font-semibold" data-testid="text-entries-total">Total: {formatBRL(total)}</span>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Lançamento" : "Novo Lançamento"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Descrição</Label>
              <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Descrição do lançamento" data-testid="input-entry-description" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Valor (R$)</Label>
                <Input type="number" step="0.01" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder="0,00" data-testid="input-entry-value" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data</Label>
                <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} data-testid="input-entry-date" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Método de Pagamento</Label>
              <Select value={form.paymentMethod} onValueChange={v => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger data-testid="select-entry-method"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Dinheiro">Dinheiro</SelectItem>
                  <SelectItem value="Crédito Bancário">Crédito Bancário</SelectItem>
                  <SelectItem value="SICOOB">SICOOB</SelectItem>
                  <SelectItem value="ITAÚ">ITAÚ</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} data-testid="button-save-entry">
              {editing ? "Atualizar" : "Criar"} Lançamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ReceitaAlmocoTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<LunchRevenue | null>(null);
  const [form, setForm] = useState({ date: new Date().toISOString().split("T")[0], lunchCount: "", totalValue: "", totalKg: "", marmitaCount: "" });

  const { data: revenues = [] } = useQuery<LunchRevenue[]>({
    queryKey: ["/api/lunch-revenue"],
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/lunch-revenue"] });

  const createMut = useMutation({
    mutationFn: async (data: any) => { const res = await apiRequest("POST", "/api/lunch-revenue", data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); toast({ title: "Receita registrada" }); },
    onError: (err: any) => { toast({ title: "Erro ao registrar receita", description: err.message, variant: "destructive" }); },
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => { const res = await apiRequest("PATCH", `/api/lunch-revenue/${id}`, data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); setEditing(null); toast({ title: "Receita atualizada" }); },
    onError: (err: any) => { toast({ title: "Erro ao atualizar receita", description: err.message, variant: "destructive" }); },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/lunch-revenue/${id}`); },
    onSuccess: () => { invalidate(); toast({ title: "Receita removida" }); },
    onError: (err: any) => { toast({ title: "Erro ao remover receita", description: err.message, variant: "destructive" }); },
  });

  const now = new Date();
  const businessDays = getBusinessDaysInMonth(now.getFullYear(), now.getMonth());
  const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const monthRevenues = revenues.filter(r => r.date.startsWith(currentMonthStr));
  const daysWithData = monthRevenues.length;
  const monthTotal = monthRevenues.reduce((sum, r) => sum + parseFloat(String(r.totalValue || "0")), 0);
  const mediaDiaria = daysWithData > 0 ? monthTotal / daysWithData : 0;

  const openCreate = () => {
    setEditing(null);
    setForm({ date: new Date().toISOString().split("T")[0], lunchCount: "", totalValue: "", totalKg: "", marmitaCount: "" });
    setIsOpen(true);
  };

  const openEdit = (rev: LunchRevenue) => {
    setEditing(rev);
    setForm({
      date: rev.date,
      lunchCount: String(rev.lunchCount),
      totalValue: String(rev.totalValue),
      totalKg: String(rev.totalKg || ""),
      marmitaCount: String(rev.marmitaCount || ""),
    });
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.lunchCount || !form.totalValue) {
      toast({ variant: "destructive", title: "Preencha os campos obrigatórios" });
      return;
    }
    const payload = {
      date: form.date,
      lunchCount: parseInt(form.lunchCount),
      totalValue: form.totalValue,
      totalKg: form.totalKg || null,
      marmitaCount: form.marmitaCount ? parseInt(form.marmitaCount) : null,
    };
    if (editing) {
      updateMut.mutate({ id: editing.id, data: payload });
    } else {
      createMut.mutate(payload);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold" data-testid="text-receita-title">Receita de Almoço</h2>
        <Button size="sm" onClick={openCreate} data-testid="button-add-lunch">
          <Plus className="w-4 h-4 mr-1" /> Novo Registro
        </Button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card>
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs text-muted-foreground">Dias Úteis no Mês</CardTitle></CardHeader>
          <CardContent className="p-3 pt-0"><p className="text-2xl font-bold" data-testid="text-business-days">{businessDays}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs text-muted-foreground">Dias com Dados</CardTitle></CardHeader>
          <CardContent className="p-3 pt-0"><p className="text-2xl font-bold" data-testid="text-days-with-data">{daysWithData}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs text-muted-foreground">Total do Mês</CardTitle></CardHeader>
          <CardContent className="p-3 pt-0"><p className="text-2xl font-bold" data-testid="text-month-total">{formatBRL(monthTotal)}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="p-3 pb-1"><CardTitle className="text-xs text-muted-foreground">Média Diária de Receita</CardTitle></CardHeader>
          <CardContent className="p-3 pt-0"><p className="text-2xl font-bold" data-testid="text-daily-avg">{formatBRL(mediaDiaria)}</p></CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Data</TableHead>
                  <TableHead className="text-right">Qtd Almoços</TableHead>
                  <TableHead className="text-right">Valor Total</TableHead>
                  <TableHead className="text-right">Ticket Médio</TableHead>
                  <TableHead className="text-right">Kg Total</TableHead>
                  <TableHead className="text-right">Kg/Pessoa</TableHead>
                  <TableHead className="text-right">Marmitas</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {revenues.map(rev => {
                  const lc = rev.lunchCount || 1;
                  const tv = parseFloat(String(rev.totalValue || "0"));
                  const tk = parseFloat(String(rev.totalKg || "0"));
                  const ticket = tv / lc;
                  const kgPerson = lc > 0 ? tk / lc : 0;
                  return (
                    <TableRow key={rev.id} data-testid={`row-lunch-${rev.id}`}>
                      <TableCell data-testid={`text-lunch-date-${rev.id}`}>{rev.date}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-count-${rev.id}`}>{rev.lunchCount}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-total-${rev.id}`}>{formatBRL(rev.totalValue)}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-ticket-${rev.id}`}>{formatBRL(ticket)}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-kg-${rev.id}`}>{tk.toFixed(3)}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-kgperson-${rev.id}`}>{kgPerson.toFixed(3)}</TableCell>
                      <TableCell className="text-right" data-testid={`text-lunch-marmita-${rev.id}`}>{rev.marmitaCount ?? "-"}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(rev)} data-testid={`button-edit-lunch-${rev.id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir este registro?") && deleteMut.mutate(rev.id)} data-testid={`button-delete-lunch-${rev.id}`}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {revenues.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">Nenhum registro encontrado.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Registro" : "Novo Registro de Almoço"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <Input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} data-testid="input-lunch-date" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Qtd Almoços</Label>
                <Input type="number" value={form.lunchCount} onChange={e => setForm({ ...form, lunchCount: e.target.value })} placeholder="0" data-testid="input-lunch-count" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Valor Total (R$)</Label>
                <Input type="number" step="0.01" value={form.totalValue} onChange={e => setForm({ ...form, totalValue: e.target.value })} placeholder="0,00" data-testid="input-lunch-total" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Kg Total</Label>
                <Input type="number" step="0.001" value={form.totalKg} onChange={e => setForm({ ...form, totalKg: e.target.value })} placeholder="0,000" data-testid="input-lunch-kg" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Qtd Marmitas</Label>
                <Input type="number" value={form.marmitaCount} onChange={e => setForm({ ...form, marmitaCount: e.target.value })} placeholder="0" data-testid="input-lunch-marmita" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} data-testid="button-save-lunch">
              {editing ? "Atualizar" : "Registrar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DecimoTerceiroTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [editing, setEditing] = useState<ThirteenthSalary | null>(null);
  const [form, setForm] = useState({ employeeName: "", totalValue: "", amountPaid: "0" });

  const { data: salaries = [] } = useQuery<ThirteenthSalary[]>({
    queryKey: ["/api/thirteenth-salary"],
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["/api/thirteenth-salary"] });

  const createMut = useMutation({
    mutationFn: async (data: any) => { const res = await apiRequest("POST", "/api/thirteenth-salary", data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); toast({ title: "Registro criado" }); },
    onError: (err: any) => { toast({ title: "Erro ao criar registro", description: err.message, variant: "destructive" }); },
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: any }) => { const res = await apiRequest("PATCH", `/api/thirteenth-salary/${id}`, data); return res.json(); },
    onSuccess: () => { invalidate(); setIsOpen(false); setEditing(null); toast({ title: "Registro atualizado" }); },
    onError: (err: any) => { toast({ title: "Erro ao atualizar registro", description: err.message, variant: "destructive" }); },
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => { await apiRequest("DELETE", `/api/thirteenth-salary/${id}`); },
    onSuccess: () => { invalidate(); toast({ title: "Registro removido" }); },
    onError: (err: any) => { toast({ title: "Erro ao remover registro", description: err.message, variant: "destructive" }); },
  });

  const openCreate = () => {
    setEditing(null);
    setForm({ employeeName: "", totalValue: "", amountPaid: "0" });
    setIsOpen(true);
  };

  const openEdit = (sal: ThirteenthSalary) => {
    setEditing(sal);
    setForm({ employeeName: sal.employeeName, totalValue: String(sal.totalValue), amountPaid: String(sal.amountPaid) });
    setIsOpen(true);
  };

  const handleSave = () => {
    if (!form.employeeName || !form.totalValue) {
      toast({ variant: "destructive", title: "Preencha todos os campos obrigatórios" });
      return;
    }
    if (editing) {
      updateMut.mutate({ id: editing.id, data: form });
    } else {
      createMut.mutate(form);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-semibold" data-testid="text-decimo-title">Décimo Terceiro</h2>
        <Button size="sm" onClick={openCreate} data-testid="button-add-thirteenth">
          <Plus className="w-4 h-4 mr-1" /> Novo Registro
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome Funcionário</TableHead>
                  <TableHead className="text-right">Valor Total (R$)</TableHead>
                  <TableHead className="text-right">Valor Pago (R$)</TableHead>
                  <TableHead className="text-right">Saldo (R$)</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {salaries.map(sal => {
                  const total = parseFloat(String(sal.totalValue || "0"));
                  const paid = parseFloat(String(sal.amountPaid || "0"));
                  const balance = total - paid;
                  return (
                    <TableRow key={sal.id} data-testid={`row-thirteenth-${sal.id}`}>
                      <TableCell className="font-medium" data-testid={`text-thirteenth-name-${sal.id}`}>{sal.employeeName}</TableCell>
                      <TableCell className="text-right" data-testid={`text-thirteenth-total-${sal.id}`}>{formatBRL(sal.totalValue)}</TableCell>
                      <TableCell className="text-right" data-testid={`text-thirteenth-paid-${sal.id}`}>{formatBRL(sal.amountPaid)}</TableCell>
                      <TableCell className={`text-right font-semibold ${balance > 0 ? "text-red-600" : "text-green-600"}`} data-testid={`text-thirteenth-balance-${sal.id}`}>
                        {formatBRL(balance)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(sal)} data-testid={`button-edit-thirteenth-${sal.id}`}>
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => confirm("Excluir este registro?") && deleteMut.mutate(sal.id)} data-testid={`button-delete-thirteenth-${sal.id}`}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {salaries.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">Nenhum registro encontrado.</TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Registro" : "Novo Registro de 13º"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label className="text-xs">Nome Funcionário</Label>
              <Input value={form.employeeName} onChange={e => setForm({ ...form, employeeName: e.target.value })} placeholder="Nome completo" data-testid="input-thirteenth-name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Valor Total (R$)</Label>
                <Input type="number" step="0.01" value={form.totalValue} onChange={e => setForm({ ...form, totalValue: e.target.value })} placeholder="0,00" data-testid="input-thirteenth-total" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Valor Pago (R$)</Label>
                <Input type="number" step="0.01" value={form.amountPaid} onChange={e => setForm({ ...form, amountPaid: e.target.value })} placeholder="0,00" data-testid="input-thirteenth-paid" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button className="w-full" onClick={handleSave} disabled={createMut.isPending || updateMut.isPending} data-testid="button-save-thirteenth">
              {editing ? "Atualizar" : "Criar"} Registro
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function Financeiro() {
  return (
    <Layout>
      <div className="p-3 md:p-6 h-full flex flex-col">
        <div className="flex justify-between items-center mb-3 md:mb-6">
          <h1 className="text-xl md:text-3xl font-bold tracking-tight" data-testid="text-page-title">Financeiro</h1>
        </div>

        <Tabs defaultValue="lancamentos" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full sm:w-[500px] grid-cols-3 mb-3 md:mb-6">
            <TabsTrigger value="lancamentos" className="text-sm md:text-base" data-testid="tab-lancamentos">Lançamentos</TabsTrigger>
            <TabsTrigger value="receita" className="text-sm md:text-base" data-testid="tab-receita">Receita de Almoço</TabsTrigger>
            <TabsTrigger value="decimo" className="text-sm md:text-base" data-testid="tab-decimo">Décimo Terceiro</TabsTrigger>
          </TabsList>

          <TabsContent value="lancamentos" className="flex-1 overflow-auto m-0">
            <LancamentosTab />
          </TabsContent>

          <TabsContent value="receita" className="flex-1 overflow-auto m-0">
            <ReceitaAlmocoTab />
          </TabsContent>

          <TabsContent value="decimo" className="flex-1 overflow-auto m-0">
            <DecimoTerceiroTab />
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
