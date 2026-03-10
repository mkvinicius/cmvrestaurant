import { useState } from "react";
import { Layout } from "@/components/layout";
import { useAuth } from "@/hooks/use-auth";
import { api, type AdminUser, type ActivityLog, type AdminStats, type RegistrationToken } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  Shield, Users, Activity, BarChart3, Plus, Edit2, UserPlus,
  UserCheck, UserX, Lock, Eye, Package, ShoppingCart,
  DollarSign, TrendingUp, Clock, Search, Loader2, Monitor, Scale, ChefHat,
  KeyRound, Copy, Trash2, CheckCircle2, XCircle, Timer, Instagram, Send, Bell,
  UserCog, ClipboardList
} from "lucide-react";
import { cn } from "@/lib/utils";

const MODULE_OPTIONS = [
  { value: "cashier", label: "Caixa", icon: Monitor },
  { value: "scale", label: "Balanca", icon: Scale },
  { value: "inventory", label: "Estoque", icon: Package },
  { value: "kitchen", label: "Cozinha", icon: ChefHat },
  { value: "customers", label: "Clientes", icon: Users },
  { value: "closing", label: "Fechamento", icon: BarChart3 },
  { value: "financeiro", label: "Financeiro", icon: DollarSign },
  { value: "rh", label: "RH", icon: UserCog },
  { value: "patrimonio", label: "Patrimonio", icon: ClipboardList },
] as const;

export default function AdminPage() {
  const { user: currentUser } = useAuth();

  if (currentUser?.role !== "admin") {
    return (
      <Layout>
        <div className="flex-1 flex items-center justify-center p-8">
          <Card className="max-w-md w-full text-center">
            <CardContent className="p-8">
              <Shield className="w-12 h-12 mx-auto text-destructive mb-4" />
              <h2 className="text-xl font-bold mb-2">Acesso Restrito</h2>
              <p className="text-muted-foreground">Somente administradores podem acessar este painel.</p>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="flex-1 overflow-y-auto p-3 md:p-6">
        <div className="max-w-6xl mx-auto space-y-4 md:space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2" data-testid="text-admin-title">
                <Shield className="w-6 h-6 md:w-7 md:h-7 text-primary" />
                Painel Administrativo
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Gerencie usuários, monitore atividades e controle o sistema
              </p>
            </div>
          </div>

          <StatsOverview />

          <Tabs defaultValue="users" className="space-y-4">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="users" className="flex-1 sm:flex-none gap-1.5">
                <Users className="w-4 h-4" />
                <span className="hidden sm:inline">Usuarios</span>
                <span className="sm:hidden">Users</span>
              </TabsTrigger>
              <TabsTrigger value="tokens" className="flex-1 sm:flex-none gap-1.5">
                <KeyRound className="w-4 h-4" />
                <span className="hidden sm:inline">Contra-Senhas</span>
                <span className="sm:hidden">Tokens</span>
              </TabsTrigger>
              <TabsTrigger value="logs" className="flex-1 sm:flex-none gap-1.5">
                <Activity className="w-4 h-4" />
                Logs
              </TabsTrigger>
              <TabsTrigger value="instagram" className="flex-1 sm:flex-none gap-1.5" data-testid="tab-admin-instagram">
                <Instagram className="w-4 h-4" />
                <span className="hidden sm:inline">Instagram</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="users">
              <UsersTab />
            </TabsContent>

            <TabsContent value="tokens">
              <TokensTab />
            </TabsContent>

            <TabsContent value="instagram">
              <InstagramTab />
            </TabsContent>

            <TabsContent value="logs">
              <LogsTab />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </Layout>
  );
}

function StatsOverview() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
    queryFn: api.getAdminStats,
    refetchInterval: 30000,
  });

  if (isLoading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-3 md:p-4">
              <div className="h-4 bg-muted rounded w-16 mb-2" />
              <div className="h-7 bg-muted rounded w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const items = [
    { label: "Usuários", value: stats?.users || 0, icon: Users, color: "text-blue-600" },
    { label: "Produtos", value: stats?.products || 0, icon: Package, color: "text-green-600" },
    { label: "Pedidos Total", value: stats?.orders || 0, icon: ShoppingCart, color: "text-purple-600" },
    { label: "Pedidos Hoje", value: stats?.todayOrders || 0, icon: Clock, color: "text-orange-600" },
    { label: "Receita Hoje", value: `R$ ${parseFloat(stats?.todayRevenue || "0").toFixed(2)}`, icon: DollarSign, color: "text-emerald-600", isRevenue: true },
    { label: "Clientes", value: stats?.customers || 0, icon: UserCheck, color: "text-indigo-600" },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {items.map((item) => (
        <Card key={item.label}>
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-1.5 mb-1">
              <item.icon className={cn("w-3.5 h-3.5", item.color)} />
              <span className="text-[11px] md:text-xs text-muted-foreground font-medium">{item.label}</span>
            </div>
            <div className={cn("text-lg md:text-xl font-bold font-mono", item.isRevenue && "text-sm md:text-lg")} data-testid={`stat-${item.label.toLowerCase().replace(/\s/g, '-')}`}>
              {item.value}
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function UsersTab() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user: currentUser } = useAuth();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [formData, setFormData] = useState({ username: "", password: "", displayName: "", role: "staff" as "admin" | "staff", allowedModules: [] as string[] });

  const { data: usersList = [], isLoading } = useQuery<AdminUser[]>({
    queryKey: ["/api/users"],
    queryFn: api.getUsers,
  });

  const createMutation = useMutation({
    mutationFn: api.createUser,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      setIsCreateOpen(false);
      resetForm();
      toast({ title: "Usuário criado com sucesso" });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Erro", description: err.message.includes("409") ? "Usuário já existe" : err.message });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: any }) => api.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setEditingUser(null);
      resetForm();
      toast({ title: "Usuário atualizado" });
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    },
  });

  const resetForm = () => {
    setFormData({ username: "", password: "", displayName: "", role: "staff", allowedModules: [] });
  };

  const toggleModule = (mod: string) => {
    setFormData(prev => ({
      ...prev,
      allowedModules: prev.allowedModules.includes(mod)
        ? prev.allowedModules.filter(m => m !== mod)
        : [...prev.allowedModules, mod],
    }));
  };

  const selectAllModules = () => {
    setFormData(prev => ({
      ...prev,
      allowedModules: prev.allowedModules.length === MODULE_OPTIONS.length
        ? []
        : MODULE_OPTIONS.map(m => m.value),
    }));
  };

  const handleCreate = () => {
    if (!formData.username || !formData.password || !formData.displayName) {
      toast({ variant: "destructive", title: "Preencha todos os campos obrigatórios" });
      return;
    }
    createMutation.mutate(formData);
  };

  const handleUpdate = () => {
    if (!editingUser) return;
    const updateData: any = {};
    if (formData.displayName) updateData.displayName = formData.displayName;
    if (formData.role) updateData.role = formData.role;
    if (formData.password) updateData.password = formData.password;
    updateData.allowedModules = formData.allowedModules;
    updateMutation.mutate({ id: editingUser.id, data: updateData });
  };

  const handleToggleActive = (user: AdminUser) => {
    if (user.id === currentUser?.id) {
      toast({ variant: "destructive", title: "Não é possível desativar seu próprio usuário" });
      return;
    }
    updateMutation.mutate({ id: user.id, data: { active: !user.active } });
  };

  const openEdit = (user: AdminUser) => {
    setEditingUser(user);
    setFormData({ username: user.username, password: "", displayName: user.displayName, role: user.role, allowedModules: user.allowedModules || [] });
  };

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <CardTitle className="text-base md:text-lg">Gerenciar Usuários</CardTitle>
            <CardDescription className="text-xs md:text-sm">Crie, edite e controle o acesso dos usuários ao sistema</CardDescription>
          </div>
          <Button
            onClick={() => { resetForm(); setIsCreateOpen(true); }}
            className="w-full sm:w-auto gap-1.5"
            data-testid="button-create-user"
          >
            <UserPlus className="w-4 h-4" />
            Novo Usuário
          </Button>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <table className="w-full text-sm">
                <thead className="border-b text-muted-foreground">
                  <tr>
                    <th className="text-left font-medium pb-3 pl-2">Usuário</th>
                    <th className="text-left font-medium pb-3">Nome</th>
                    <th className="text-center font-medium pb-3">Perfil</th>
                    <th className="text-left font-medium pb-3">Modulos</th>
                    <th className="text-center font-medium pb-3">Status</th>
                    <th className="text-left font-medium pb-3">Criado em</th>
                    <th className="text-right font-medium pb-3 pr-2">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {usersList.map((u) => (
                    <tr key={u.id} className="group" data-testid={`row-user-${u.id}`}>
                      <td className="py-3 pl-2">
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold",
                            u.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                          )}>
                            {u.username.slice(0, 2).toUpperCase()}
                          </div>
                          <span className="font-mono font-medium">{u.username}</span>
                        </div>
                      </td>
                      <td className="py-3">{u.displayName}</td>
                      <td className="py-3 text-center">
                        <Badge variant={u.role === "admin" ? "default" : "secondary"} className="text-[10px]">
                          {u.role === "admin" ? "Admin" : "Equipe"}
                        </Badge>
                      </td>
                      <td className="py-3">
                        {u.role === "admin" ? (
                          <span className="text-[10px] text-muted-foreground italic">Todos</span>
                        ) : (u.allowedModules && u.allowedModules.length > 0) ? (
                          <div className="flex flex-wrap gap-1">
                            {u.allowedModules.map(m => (
                              <Badge key={m} variant="outline" className="text-[9px] px-1 py-0">
                                {MODULE_OPTIONS.find(o => o.value === m)?.label || m}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">Nenhum</span>
                        )}
                      </td>
                      <td className="py-3 text-center">
                        <Badge variant={u.active ? "outline" : "destructive"} className="text-[10px]">
                          {u.active ? "Ativo" : "Inativo"}
                        </Badge>
                      </td>
                      <td className="py-3 text-xs text-muted-foreground">
                        {format(new Date(u.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </td>
                      <td className="py-3 pr-2 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(u)} data-testid={`button-edit-user-${u.id}`}>
                            <Edit2 className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className={cn("h-8 w-8", !u.active && "text-green-600")}
                            onClick={() => handleToggleActive(u)}
                            disabled={u.id === currentUser?.id}
                            data-testid={`button-toggle-user-${u.id}`}
                          >
                            {u.active ? <UserX className="w-3.5 h-3.5 text-destructive" /> : <UserCheck className="w-3.5 h-3.5" />}
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="md:hidden space-y-3">
              {usersList.map((u) => (
                <div key={u.id} className="border rounded-lg p-3 space-y-2" data-testid={`card-user-${u.id}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={cn(
                        "w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold",
                        u.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                      )}>
                        {u.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-mono font-medium text-sm">{u.username}</div>
                        <div className="text-xs text-muted-foreground">{u.displayName}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <Badge variant={u.role === "admin" ? "default" : "secondary"} className="text-[10px]">
                        {u.role === "admin" ? "Admin" : "Equipe"}
                      </Badge>
                      <Badge variant={u.active ? "outline" : "destructive"} className="text-[10px]">
                        {u.active ? "Ativo" : "Inativo"}
                      </Badge>
                    </div>
                  </div>
                  {u.role !== "admin" && (
                    <div className="flex flex-wrap gap-1">
                      {(u.allowedModules && u.allowedModules.length > 0) ? u.allowedModules.map(m => (
                        <Badge key={m} variant="outline" className="text-[9px] px-1 py-0">
                          {MODULE_OPTIONS.find(o => o.value === m)?.label || m}
                        </Badge>
                      )) : (
                        <span className="text-[10px] text-muted-foreground">Sem modulos</span>
                      )}
                    </div>
                  )}
                  <div className="flex items-center justify-between pt-1 border-t">
                    <span className="text-[11px] text-muted-foreground">
                      {format(new Date(u.createdAt), "dd/MM/yyyy", { locale: ptBR })}
                    </span>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1" onClick={() => openEdit(u)}>
                        <Edit2 className="w-3 h-3" /> Editar
                      </Button>
                      <Button
                        variant={u.active ? "destructive" : "default"}
                        size="sm"
                        className="h-7 text-xs gap-1"
                        onClick={() => handleToggleActive(u)}
                        disabled={u.id === currentUser?.id}
                      >
                        {u.active ? <><UserX className="w-3 h-3" /> Desativar</> : <><UserCheck className="w-3 h-3" /> Ativar</>}
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>

      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Novo Usuário</DialogTitle>
            <DialogDescription>Preencha os dados para criar um novo usuário no sistema</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Usuário *</Label>
              <Input
                placeholder="nome.usuario"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                data-testid="input-new-username"
              />
            </div>
            <div className="space-y-2">
              <Label>Nome Completo *</Label>
              <Input
                placeholder="Nome do funcionário"
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                data-testid="input-new-displayname"
              />
            </div>
            <div className="space-y-2">
              <Label>Senha *</Label>
              <Input
                type="password"
                placeholder="••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                data-testid="input-new-password"
              />
            </div>
            <div className="space-y-2">
              <Label>Perfil</Label>
              <Select value={formData.role} onValueChange={(v: "admin" | "staff") => setFormData({ ...formData, role: v })}>
                <SelectTrigger data-testid="select-new-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="staff">Equipe (Staff)</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formData.role === "staff" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Modulos Permitidos</Label>
                  <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={selectAllModules} data-testid="button-toggle-all-modules-create">
                    {formData.allowedModules.length === MODULE_OPTIONS.length ? "Desmarcar Todos" : "Todos os Modulos"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {MODULE_OPTIONS.map(mod => (
                    <label key={mod.value} className={cn("flex items-center gap-2 border rounded-md p-2 cursor-pointer transition-colors text-sm", formData.allowedModules.includes(mod.value) ? "bg-primary/5 border-primary/30" : "hover:bg-muted/50")} data-testid={`checkbox-module-${mod.value}-create`}>
                      <input type="checkbox" className="accent-primary" checked={formData.allowedModules.includes(mod.value)} onChange={() => toggleModule(mod.value)} />
                      <mod.icon className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{mod.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancelar</Button>
            <Button onClick={handleCreate} disabled={createMutation.isPending} data-testid="button-confirm-create-user">
              {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <UserPlus className="w-4 h-4 mr-2" />}
              Criar Usuário
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
        <DialogContent className="max-w-[95vw] sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Usuário</DialogTitle>
            <DialogDescription>Altere os dados de {editingUser?.username}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Nome Completo</Label>
              <Input
                value={formData.displayName}
                onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                data-testid="input-edit-displayname"
              />
            </div>
            <div className="space-y-2">
              <Label>Nova Senha (deixe vazio para manter)</Label>
              <Input
                type="password"
                placeholder="••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                data-testid="input-edit-password"
              />
            </div>
            <div className="space-y-2">
              <Label>Perfil</Label>
              <Select value={formData.role} onValueChange={(v: "admin" | "staff") => setFormData({ ...formData, role: v })}>
                <SelectTrigger data-testid="select-edit-role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="staff">Equipe (Staff)</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {formData.role === "staff" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Modulos Permitidos</Label>
                  <Button type="button" variant="ghost" size="sm" className="h-6 text-[10px] px-2" onClick={selectAllModules} data-testid="button-toggle-all-modules-edit">
                    {formData.allowedModules.length === MODULE_OPTIONS.length ? "Desmarcar Todos" : "Todos os Modulos"}
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {MODULE_OPTIONS.map(mod => (
                    <label key={mod.value} className={cn("flex items-center gap-2 border rounded-md p-2 cursor-pointer transition-colors text-sm", formData.allowedModules.includes(mod.value) ? "bg-primary/5 border-primary/30" : "hover:bg-muted/50")} data-testid={`checkbox-module-${mod.value}-edit`}>
                      <input type="checkbox" className="accent-primary" checked={formData.allowedModules.includes(mod.value)} onChange={() => toggleModule(mod.value)} />
                      <mod.icon className="w-3.5 h-3.5 text-muted-foreground" />
                      <span>{mod.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button variant="outline" onClick={() => setEditingUser(null)}>Cancelar</Button>
            <Button onClick={handleUpdate} disabled={updateMutation.isPending} data-testid="button-confirm-edit-user">
              {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Edit2 className="w-4 h-4 mr-2" />}
              Salvar Alterações
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function TokensTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [expiresMinutes, setExpiresMinutes] = useState("60");
  const [isGenerating, setIsGenerating] = useState(false);

  const { data: tokens = [], isLoading } = useQuery<RegistrationToken[]>({
    queryKey: ["/api/registration-tokens"],
    queryFn: api.getRegistrationTokens,
    refetchInterval: 15000,
  });

  const { data: usersList = [] } = useQuery<AdminUser[]>({
    queryKey: ["/api/users"],
    queryFn: api.getUsers,
  });

  const usersMap = usersList.reduce((acc, u) => { acc[u.id] = u; return acc; }, {} as Record<string, AdminUser>);

  const createMutation = useMutation({
    mutationFn: (minutes: number) => api.createRegistrationToken(minutes),
    onSuccess: (token) => {
      queryClient.invalidateQueries({ queryKey: ["/api/registration-tokens"] });
      toast({ title: "Contra-senha gerada!", description: `Codigo: ${token.code}` });
      setIsGenerating(false);
    },
    onError: (err: Error) => {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteRegistrationToken(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/registration-tokens"] });
      toast({ title: "Contra-senha removida" });
    },
  });

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Codigo copiado!" });
  };

  const getTokenStatus = (token: RegistrationToken) => {
    if (token.used) return { label: "Utilizada", color: "bg-green-500/10 text-green-700 border-green-500/20", icon: CheckCircle2 };
    if (new Date() > new Date(token.expiresAt)) return { label: "Expirada", color: "bg-red-500/10 text-red-700 border-red-500/20", icon: XCircle };
    return { label: "Ativa", color: "bg-blue-500/10 text-blue-700 border-blue-500/20", icon: Timer };
  };

  const expirationPresets = [
    { label: "15 min", value: "15" },
    { label: "30 min", value: "30" },
    { label: "1 hora", value: "60" },
    { label: "4 horas", value: "240" },
    { label: "24 horas", value: "1440" },
    { label: "7 dias", value: "10080" },
  ];

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-base md:text-lg flex items-center gap-2">
          <KeyRound className="w-5 h-5" />
          Contra-Senhas de Cadastro
        </CardTitle>
        <CardDescription className="text-xs md:text-sm">
          Gere contra-senhas para permitir que clientes se cadastrem no portal. Cada contra-senha so pode ser usada uma vez.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-4 md:p-6 pt-0 space-y-4">
        <div className="border rounded-lg p-4 space-y-3 bg-muted/30">
          <h4 className="text-sm font-medium">Gerar Nova Contra-Senha</h4>
          <div className="flex flex-wrap gap-2">
            {expirationPresets.map(p => (
              <Button
                key={p.value}
                variant={expiresMinutes === p.value ? "default" : "outline"}
                size="sm"
                className="h-7 text-xs"
                onClick={() => setExpiresMinutes(p.value)}
                data-testid={`button-preset-${p.value}`}
              >
                {p.label}
              </Button>
            ))}
          </div>
          <Button
            onClick={() => createMutation.mutate(parseInt(expiresMinutes))}
            disabled={createMutation.isPending}
            className="w-full sm:w-auto gap-2"
            data-testid="button-generate-token"
          >
            {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            Gerar Contra-Senha
          </Button>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : tokens.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <KeyRound className="w-10 h-10 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhuma contra-senha gerada ainda</p>
          </div>
        ) : (
          <div className="space-y-2">
            {tokens.map(token => {
              const status = getTokenStatus(token);
              const StatusIcon = status.icon;
              return (
                <div key={token.id} className="border rounded-lg p-3 flex flex-col sm:flex-row sm:items-center gap-3" data-testid={`token-${token.id}`}>
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="font-mono text-xl font-bold tracking-[0.3em] select-all" data-testid={`text-token-code-${token.id}`}>
                      {token.code}
                    </div>
                    <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => copyCode(token.code)} data-testid={`button-copy-token-${token.id}`}>
                      <Copy className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline" className={cn("text-[10px] gap-1", status.color)}>
                      <StatusIcon className="w-3 h-3" />
                      {status.label}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground">
                      Expira: {format(new Date(token.expiresAt), "dd/MM HH:mm", { locale: ptBR })}
                    </span>
                    {token.used && token.usedBy && (
                      <span className="text-[10px] text-muted-foreground">
                        Usado por: {token.usedBy.slice(0, 8)}...
                      </span>
                    )}
                    <span className="text-[10px] text-muted-foreground">
                      Por: {usersMap[token.createdBy]?.displayName || "Admin"}
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 shrink-0 text-destructive hover:text-destructive"
                    onClick={() => deleteMutation.mutate(token.id)}
                    disabled={deleteMutation.isPending}
                    data-testid={`button-delete-token-${token.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function InstagramTab() {
  const { toast } = useToast();
  const [posting, setPosting] = useState(false);
  const [lastResult, setLastResult] = useState<{ message: string; subscriberCount: number } | null>(null);

  const simulatePost = async () => {
    setPosting(true);
    try {
      const res = await fetch("/api/admin/instagram/simulate", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" } });
      const data = await res.json();
      setLastResult(data);
      toast({ title: "Post Simulado!", description: data.message });
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    }
    setPosting(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Instagram className="w-5 h-5 text-pink-500" /> Simulador de Post Instagram
          </CardTitle>
          <CardDescription className="text-xs">
            Simule a publicacao de um post no Instagram e envie notificacoes push para clientes cadastrados.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-gradient-to-r from-pink-50 to-purple-50 rounded-lg p-4 border border-pink-100">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-gradient-to-br from-pink-500 to-purple-600 rounded-full flex items-center justify-center">
                <Instagram className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-sm">restaurantos_oficial</p>
                <p className="text-xs text-muted-foreground">Restaurante Self-Service</p>
              </div>
            </div>
            <div className="bg-white rounded-lg p-4 border">
              <p className="text-sm mb-2">Cardapio do dia esta pronto! Venha conferir nossos pratos especiais de hoje.</p>
              <p className="text-xs text-blue-500">#cardapiododia #selfservice #buffetporquilo #comidamineira</p>
            </div>
          </div>

          <Button onClick={simulatePost} disabled={posting} className="w-full bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700" data-testid="button-simulate-instagram">
            {posting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
            {posting ? "Publicando..." : "Simular Post + Enviar Notificacoes"}
          </Button>

          {lastResult && (
            <div className="bg-green-50 rounded-lg p-3 border border-green-100">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="font-medium text-sm text-green-700">Resultado</span>
              </div>
              <p className="text-sm text-green-600">{lastResult.message}</p>
              <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                <Bell className="w-3 h-3" /> {lastResult.subscriberCount} notificacoes enviadas
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function LogsTab() {
  const [search, setSearch] = useState("");
  const [filterEntity, setFilterEntity] = useState<string>("all");

  const { data: logs = [], isLoading } = useQuery<ActivityLog[]>({
    queryKey: ["/api/activity-logs", 500],
    queryFn: () => api.getActivityLogs(500),
    refetchInterval: 10000,
  });

  const { data: usersList = [] } = useQuery<AdminUser[]>({
    queryKey: ["/api/users"],
    queryFn: api.getUsers,
  });

  const usersMap = usersList.reduce((acc, u) => { acc[u.id] = u; return acc; }, {} as Record<string, AdminUser>);

  const entities = Array.from(new Set(logs.map(l => l.entity)));

  const filteredLogs = logs.filter(log => {
    const matchSearch = !search || 
      log.action.toLowerCase().includes(search.toLowerCase()) ||
      log.details?.toLowerCase().includes(search.toLowerCase()) ||
      log.entity.toLowerCase().includes(search.toLowerCase());
    const matchEntity = filterEntity === "all" || log.entity === filterEntity;
    return matchSearch && matchEntity;
  });

  const getActionColor = (action: string): string => {
    if (action.includes("CREATE") || action.includes("STOCK_IN")) return "bg-green-500/10 text-green-700 border-green-500/20";
    if (action.includes("DELETE") || action.includes("CANCEL") || action.includes("STOCK_OUT")) return "bg-red-500/10 text-red-700 border-red-500/20";
    if (action.includes("UPDATE") || action.includes("ADJUST")) return "bg-blue-500/10 text-blue-700 border-blue-500/20";
    if (action.includes("PAYMENT")) return "bg-emerald-500/10 text-emerald-700 border-emerald-500/20";
    if (action.includes("LOGIN") || action.includes("USER")) return "bg-purple-500/10 text-purple-700 border-purple-500/20";
    return "bg-muted text-muted-foreground";
  };

  const getEntityLabel = (entity: string): string => {
    const labels: Record<string, string> = {
      product: "Produto",
      order: "Pedido",
      user: "Usuário",
      customer: "Cliente",
      dish: "Prato",
    };
    return labels[entity] || entity;
  };

  return (
    <Card>
      <CardHeader className="p-4 md:p-6">
        <CardTitle className="text-base md:text-lg">Logs de Atividade</CardTitle>
        <CardDescription className="text-xs md:text-sm">Histórico completo de ações realizadas no sistema</CardDescription>
        <div className="flex flex-col sm:flex-row gap-2 mt-3">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar ação, detalhe..."
              className="pl-9"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              data-testid="input-search-logs"
            />
          </div>
          <Select value={filterEntity} onValueChange={setFilterEntity}>
            <SelectTrigger className="w-full sm:w-40" data-testid="select-filter-entity">
              <SelectValue placeholder="Filtrar" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {entities.map(e => (
                <SelectItem key={e} value={e}>{getEntityLabel(e)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="p-3 md:p-6 pt-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-10">
            <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground">
            <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
            <p className="text-sm">Nenhum log encontrado</p>
          </div>
        ) : (
          <ScrollArea className="h-[500px] md:h-[600px]">
            <div className="space-y-2">
              {filteredLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start gap-3 p-2.5 md:p-3 rounded-lg border bg-card hover:bg-muted/30 transition-colors"
                  data-testid={`log-entry-${log.id}`}
                >
                  <div className="shrink-0 mt-0.5">
                    <div className={cn("w-2 h-2 rounded-full mt-1.5", 
                      log.action.includes("CREATE") || log.action.includes("STOCK_IN") ? "bg-green-500" :
                      log.action.includes("DELETE") || log.action.includes("CANCEL") ? "bg-red-500" :
                      log.action.includes("PAYMENT") ? "bg-emerald-500" :
                      log.action.includes("USER") ? "bg-purple-500" :
                      "bg-blue-500"
                    )} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <Badge variant="outline" className={cn("text-[10px] font-semibold px-1.5 py-0", getActionColor(log.action))}>
                        {log.action}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {getEntityLabel(log.entity)}
                      </Badge>
                    </div>
                    {log.details && (
                      <p className="text-xs md:text-sm text-foreground truncate">{log.details}</p>
                    )}
                    <div className="flex items-center gap-2 mt-1 text-[10px] md:text-xs text-muted-foreground">
                      <span>{format(new Date(log.createdAt), "dd/MM HH:mm:ss", { locale: ptBR })}</span>
                      {log.userId && usersMap[log.userId] && (
                        <>
                          <span>•</span>
                          <span className="font-medium">{usersMap[log.userId].displayName}</span>
                        </>
                      )}
                      {log.entityId && (
                        <>
                          <span>•</span>
                          <span className="font-mono text-[10px]">#{log.entityId.slice(0, 8)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
