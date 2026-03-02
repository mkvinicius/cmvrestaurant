import { useState, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  QrCode, LogOut, ShoppingBag, CreditCard, Upload, User,
  FileCheck, Loader2, Phone, Eye, EyeOff, CheckCircle2, AlertCircle
} from "lucide-react";
import QRCode from "qrcode";

interface CustomerProfile {
  id: string;
  name: string;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  qrCode: string | null;
  idDocumentUrl: string | null;
  proofOfResidenceUrl: string | null;
  hasCompletedProfile: boolean;
  active: boolean;
  createdAt: string;
}

interface OrderItem {
  id: string;
  name: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
}

interface Order {
  id: string;
  customerName: string | null;
  total: string;
  status: string;
  createdAt: string;
  items: OrderItem[];
}

async function fetchCustomer(url: string): Promise<Response> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body.message || res.statusText);
  }
  return res;
}

function formatBRL(v: string | number): string {
  return `R$ ${parseFloat(String(v || "0")).toFixed(2).replace(".", ",")}`;
}

function LoginScreen({ onLogin }: { onLogin: () => void }) {
  const { toast } = useToast();
  const [tab, setTab] = useState<"login" | "register">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [loginData, setLoginData] = useState({ cpf: "", phone: "", password: "" });
  const [regData, setRegData] = useState({ name: "", cpf: "", phone: "", email: "", password: "", token: "" });
  const [loginLoading, setLoginLoading] = useState(false);
  const [regLoading, setRegLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginLoading(true);
    try {
      await apiRequest("POST", "/api/portal/login", {
        cpf: loginData.cpf.replace(/\D/g, "") || undefined,
        phone: loginData.phone.replace(/\D/g, "") || undefined,
        password: loginData.password,
      });
      onLogin();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    } finally {
      setLoginLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegLoading(true);
    try {
      await apiRequest("POST", "/api/portal/register", {
        name: regData.name,
        cpf: regData.cpf.replace(/\D/g, "") || undefined,
        phone: regData.phone.replace(/\D/g, "") || undefined,
        email: regData.email || undefined,
        password: regData.password,
        token: regData.token,
      });
      toast({ title: "Cadastro realizado!" });
      onLogin();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    } finally {
      setRegLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-orange-700">RestaurantOS</h1>
          <p className="text-sm text-muted-foreground mt-1">Portal do Cliente</p>
        </div>

        <Card>
          <CardContent className="p-0">
            <Tabs value={tab} onValueChange={v => setTab(v as any)}>
              <TabsList className="w-full grid grid-cols-2 rounded-none rounded-t-lg">
                <TabsTrigger value="login" data-testid="tab-customer-login">Entrar</TabsTrigger>
                <TabsTrigger value="register" data-testid="tab-customer-register">Cadastrar</TabsTrigger>
              </TabsList>

              <TabsContent value="login" className="p-4 space-y-4">
                <form onSubmit={handleLogin} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">CPF</Label>
                    <Input
                      placeholder="000.000.000-00"
                      value={loginData.cpf}
                      onChange={e => setLoginData(d => ({ ...d, cpf: e.target.value }))}
                      data-testid="input-customer-login-cpf"
                    />
                  </div>
                  <div className="text-center text-xs text-muted-foreground">ou</div>
                  <div className="space-y-1">
                    <Label className="text-xs">Celular</Label>
                    <Input
                      placeholder="(00) 00000-0000"
                      value={loginData.phone}
                      onChange={e => setLoginData(d => ({ ...d, phone: e.target.value }))}
                      data-testid="input-customer-login-phone"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Senha</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        value={loginData.password}
                        onChange={e => setLoginData(d => ({ ...d, password: e.target.value }))}
                        required
                        data-testid="input-customer-login-password"
                      />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-0 h-full w-8" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </Button>
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={loginLoading} data-testid="button-customer-login">
                    {loginLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Entrar
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register" className="p-4 space-y-4">
                <form onSubmit={handleRegister} className="space-y-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Contra-Senha (Token) *</Label>
                    <Input
                      placeholder="ABC123"
                      value={regData.token}
                      onChange={e => setRegData(d => ({ ...d, token: e.target.value.toUpperCase() }))}
                      className="font-mono text-center tracking-widest text-lg"
                      maxLength={6}
                      required
                      data-testid="input-customer-reg-token"
                    />
                    <p className="text-[10px] text-muted-foreground">Solicite ao atendente</p>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Nome Completo *</Label>
                    <Input value={regData.name} onChange={e => setRegData(d => ({ ...d, name: e.target.value }))} required data-testid="input-customer-reg-name" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">CPF *</Label>
                      <Input placeholder="000.000.000-00" value={regData.cpf} onChange={e => setRegData(d => ({ ...d, cpf: e.target.value }))} required data-testid="input-customer-reg-cpf" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Celular *</Label>
                      <Input placeholder="(00) 00000-0000" value={regData.phone} onChange={e => setRegData(d => ({ ...d, phone: e.target.value }))} required data-testid="input-customer-reg-phone" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Email</Label>
                      <Input type="email" value={regData.email} onChange={e => setRegData(d => ({ ...d, email: e.target.value }))} data-testid="input-customer-reg-email" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Senha *</Label>
                      <Input type="password" value={regData.password} onChange={e => setRegData(d => ({ ...d, password: e.target.value }))} required minLength={4} data-testid="input-customer-reg-password" />
                    </div>
                  </div>
                  <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700" disabled={regLoading} data-testid="button-customer-register">
                    {regLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Cadastrar
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function QRCodeDisplay({ customerId }: { customerId: string }) {
  const [qrDataUrl, setQrDataUrl] = useState("");

  useEffect(() => {
    QRCode.toDataURL(customerId, {
      width: 250,
      margin: 2,
      color: { dark: "#1a1a1a", light: "#ffffff" },
    }).then(setQrDataUrl);
  }, [customerId]);

  if (!qrDataUrl) return <Loader2 className="w-6 h-6 animate-spin mx-auto" />;

  return (
    <div className="flex flex-col items-center space-y-2">
      <img src={qrDataUrl} alt="QR Code" className="w-48 h-48 rounded-lg border shadow-sm" data-testid="img-customer-qrcode" />
      <p className="text-xs text-muted-foreground font-mono">{customerId.slice(0, 8)}...</p>
    </div>
  );
}

function ProfileSection({ profile, onRefresh }: { profile: CustomerProfile; onRefresh: () => void }) {
  const { toast } = useToast();
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (field: "idDocument" | "proofOfResidence", file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append(field, file);
      const res = await fetch("/api/portal/upload", {
        method: "POST",
        credentials: "include",
        body: formData,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Erro no upload");
      }
      toast({ title: "Documento enviado!" });
      onRefresh();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    } finally {
      setUploading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <User className="w-4 h-4" /> Meu Perfil
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-muted-foreground text-xs">Nome</span><p className="font-medium">{profile.name}</p></div>
          <div><span className="text-muted-foreground text-xs">CPF</span><p className="font-mono text-sm">{profile.cpf || "-"}</p></div>
          <div><span className="text-muted-foreground text-xs">Celular</span><p className="font-mono text-sm">{profile.phone || "-"}</p></div>
          <div><span className="text-muted-foreground text-xs">Email</span><p className="text-sm">{profile.email || "-"}</p></div>
        </div>

        <div className="border-t pt-3 space-y-2">
          <p className="text-xs font-medium">Documentos</p>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                {profile.idDocumentUrl ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : <AlertCircle className="w-3 h-3 text-muted-foreground" />}
                Documento de Identidade
              </Label>
              {!profile.idDocumentUrl ? (
                <label className="block">
                  <Input
                    type="file"
                    accept="image/*,.pdf"
                    className="text-xs cursor-pointer"
                    onChange={e => e.target.files?.[0] && handleUpload("idDocument", e.target.files[0])}
                    disabled={uploading}
                    data-testid="input-upload-id"
                  />
                </label>
              ) : (
                <Badge variant="outline" className="text-xs text-green-600">Enviado</Badge>
              )}
            </div>
            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1">
                {profile.proofOfResidenceUrl ? <CheckCircle2 className="w-3 h-3 text-green-500" /> : <AlertCircle className="w-3 h-3 text-muted-foreground" />}
                Comprovante de Residencia
              </Label>
              {!profile.proofOfResidenceUrl ? (
                <label className="block">
                  <Input
                    type="file"
                    accept="image/*,.pdf"
                    className="text-xs cursor-pointer"
                    onChange={e => e.target.files?.[0] && handleUpload("proofOfResidence", e.target.files[0])}
                    disabled={uploading}
                    data-testid="input-upload-proof"
                  />
                </label>
              ) : (
                <Badge variant="outline" className="text-xs text-green-600">Enviado</Badge>
              )}
            </div>
          </div>
          {profile.hasCompletedProfile && (
            <Badge className="bg-green-100 text-green-700 text-xs">Perfil Completo</Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function OrderHistory() {
  const { data: orders = [], isLoading } = useQuery<Order[]>({
    queryKey: ["/api/portal/orders"],
    queryFn: async () => { const res = await fetchCustomer("/api/portal/orders"); return res.json(); },
  });

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin" /></div>;

  if (orders.length === 0) {
    return (
      <Card>
        <CardContent className="p-6 text-center">
          <ShoppingBag className="w-10 h-10 mx-auto text-muted-foreground/30 mb-2" />
          <p className="text-sm text-muted-foreground">Nenhum pedido encontrado</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {orders.map(order => (
        <Card key={order.id} data-testid={`card-order-${order.id}`}>
          <CardContent className="p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-xs text-muted-foreground">
                  {format(new Date(order.createdAt), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                </p>
                <p className="font-mono text-xs">#{order.id.slice(0, 8)}</p>
              </div>
              <span className="text-lg font-bold text-orange-700">{formatBRL(order.total)}</span>
            </div>
            {order.items && order.items.length > 0 && (
              <div className="border-t pt-2 space-y-1">
                {order.items.map(item => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span>{item.name} x{parseFloat(item.quantity).toFixed(item.quantity.includes(".") ? 3 : 0)}</span>
                    <span className="text-muted-foreground">{formatBRL(item.subtotal)}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function RecurringPayments() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const { data: subscription, isLoading, refetch } = useQuery<{
    stripeSubscriptionId: string | null;
    subscriptionStatus: string | null;
    stripeCustomerId: string | null;
  }>({
    queryKey: ["/api/portal/subscription"],
    queryFn: async () => { const res = await fetchCustomer("/api/portal/subscription"); return res.json(); },
  });

  const handleSubscribe = async (priceId: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/subscription/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceId }),
      });
      const data = await res.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({ variant: "destructive", title: "Erro", description: data.message || "Erro ao criar sessao" });
      }
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    }
    setLoading(false);
  };

  const handleCancel = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/portal/subscription/cancel", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      toast({ title: data.message || "Assinatura cancelada" });
      refetch();
    } catch (err: any) {
      toast({ variant: "destructive", title: "Erro", description: err.message });
    }
    setLoading(false);
  };

  const isActive = subscription?.subscriptionStatus === "active";

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <CreditCard className="w-4 h-4" /> Pagamentos Recorrentes
        </CardTitle>
        <CardDescription className="text-xs">Gerencie suas assinaturas e planos de refeicao</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex justify-center py-4"><Loader2 className="w-5 h-5 animate-spin" /></div>
        ) : isActive ? (
          <div className="space-y-3">
            <div className="bg-green-50 rounded-lg p-4 border border-green-100">
              <div className="flex items-center gap-2 mb-1">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="font-medium text-sm text-green-700">Assinatura Ativa</span>
              </div>
              <p className="text-xs text-green-600">Seu plano de refeicao esta ativo.</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full text-red-600 hover:text-red-700"
              onClick={handleCancel}
              disabled={loading}
              data-testid="button-cancel-subscription"
            >
              {loading ? <Loader2 className="w-3 h-3 animate-spin mr-1" /> : null}
              Cancelar Assinatura
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="border rounded-lg p-4 space-y-2">
              <h4 className="font-medium text-sm">Plano Mensal de Refeicoes</h4>
              <p className="text-xs text-muted-foreground">Almoco completo por dia, todos os dias do mes.</p>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-orange-700">R$ 599</span>
                <span className="text-xs text-muted-foreground">/mes</span>
              </div>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>- Buffet livre no almoco</li>
                <li>- 1 bebida inclusa</li>
                <li>- Desconto de 10% no jantar</li>
              </ul>
              <Button
                className="w-full bg-orange-600 hover:bg-orange-700 mt-2"
                onClick={() => handleSubscribe("price_monthly_meal_plan")}
                disabled={loading}
                data-testid="button-subscribe-monthly"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <CreditCard className="w-4 h-4 mr-1" />}
                Assinar Plano
              </Button>
            </div>
            {subscription?.subscriptionStatus === "canceled" && (
              <p className="text-xs text-center text-muted-foreground">Sua assinatura anterior foi cancelada.</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function CustomerDashboard({ onLogout }: { onLogout: () => void }) {
  const queryClient = useQueryClient();

  const { data: profile, isLoading, refetch } = useQuery<CustomerProfile>({
    queryKey: ["/api/portal/me"],
    queryFn: async () => { const res = await fetchCustomer("/api/portal/me"); return res.json(); },
  });

  const handleLogout = async () => {
    await apiRequest("POST", "/api/portal/logout", {});
    queryClient.clear();
    onLogout();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!profile) {
    onLogout();
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-amber-50">
      <header className="bg-white border-b shadow-sm sticky top-0 z-10">
        <div className="max-w-lg mx-auto px-4 py-3 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-orange-700">RestaurantOS</h1>
            <p className="text-xs text-muted-foreground">Ola, {profile.name.split(" ")[0]}!</p>
          </div>
          <Button variant="ghost" size="sm" onClick={handleLogout} data-testid="button-customer-logout">
            <LogOut className="w-4 h-4 mr-1" /> Sair
          </Button>
        </div>
      </header>

      <main className="max-w-lg mx-auto p-4 space-y-4 pb-20">
        <Card className="bg-white/80 backdrop-blur">
          <CardContent className="p-6">
            <QRCodeDisplay customerId={profile.id} />
            <p className="text-center text-xs text-muted-foreground mt-3">
              Apresente este QR Code no caixa
            </p>
          </CardContent>
        </Card>

        <Tabs defaultValue="historico" className="w-full">
          <TabsList className="w-full grid grid-cols-3">
            <TabsTrigger value="historico" className="text-xs" data-testid="tab-customer-orders">
              <ShoppingBag className="w-3.5 h-3.5 mr-1" /> Historico
            </TabsTrigger>
            <TabsTrigger value="perfil" className="text-xs" data-testid="tab-customer-profile">
              <User className="w-3.5 h-3.5 mr-1" /> Perfil
            </TabsTrigger>
            <TabsTrigger value="pagamentos" className="text-xs" data-testid="tab-customer-payments">
              <CreditCard className="w-3.5 h-3.5 mr-1" /> Planos
            </TabsTrigger>
          </TabsList>

          <TabsContent value="historico" className="mt-3">
            <OrderHistory />
          </TabsContent>

          <TabsContent value="perfil" className="mt-3">
            <ProfileSection profile={profile} onRefresh={() => refetch()} />
          </TabsContent>

          <TabsContent value="pagamentos" className="mt-3">
            <RecurringPayments />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

export default function CustomerApp() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null);

  useEffect(() => {
    fetch("/api/portal/me", { credentials: "include" })
      .then(res => setIsLoggedIn(res.ok))
      .catch(() => setIsLoggedIn(false));
  }, []);

  if (isLoggedIn === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-50">
        <Loader2 className="w-8 h-8 animate-spin text-orange-600" />
      </div>
    );
  }

  if (!isLoggedIn) {
    return <LoginScreen onLogin={() => setIsLoggedIn(true)} />;
  }

  return <CustomerDashboard onLogout={() => setIsLoggedIn(false)} />;
}
