import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import { UserPlus, Search, CheckCircle2, AlertTriangle, ArrowLeft, Loader2, KeyRound, Eye, EyeOff, Upload } from "lucide-react";

function formatCpf(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export default function PortalPage() {
  const { toast } = useToast();
  const [mode, setMode] = useState<"menu" | "register" | "lookup" | "success">("menu");
  const [loading, setLoading] = useState(false);
  const [successName, setSuccessName] = useState("");

  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [idDocument, setIdDocument] = useState<File | null>(null);
  const [proofOfResidence, setProofOfResidence] = useState<File | null>(null);

  const [lookupPhone, setLookupPhone] = useState("");
  const [lookupCpf, setLookupCpf] = useState("");
  const [lookupResult, setLookupResult] = useState<any>(null);
  const [lookupError, setLookupError] = useState("");

  const resetForm = () => {
    setToken("");
    setName("");
    setCpf("");
    setPhone("");
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setIdDocument(null);
    setProofOfResidence(null);
    setLookupPhone("");
    setLookupCpf("");
    setLookupResult(null);
    setLookupError("");
  };

  const handleRegister = async () => {
    if (!token.trim()) {
      toast({ variant: "destructive", title: "Informe a contra-senha fornecida pelo restaurante" });
      return;
    }
    if (!name.trim() || name.trim().length < 2) {
      toast({ variant: "destructive", title: "Nome e obrigatorio (minimo 2 caracteres)" });
      return;
    }
    if (!password || password.length < 4) {
      toast({ variant: "destructive", title: "Senha e obrigatoria (minimo 4 caracteres)" });
      return;
    }
    const cleanPhone = phone.replace(/\D/g, "");
    const cleanCpf = cpf.replace(/\D/g, "");
    if (!cleanPhone && !cleanCpf) {
      toast({ variant: "destructive", title: "Informe pelo menos celular ou CPF" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/portal/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: token.trim().toUpperCase(),
          name: name.trim(),
          phone: cleanPhone || undefined,
          cpf: cleanCpf || undefined,
          email: email.trim() || undefined,
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.alreadyRegistered) {
          toast({ variant: "destructive", title: "Cadastro ja existe", description: data.message });
        } else {
          toast({ variant: "destructive", title: data.message });
        }
        return;
      }

      if ((idDocument || proofOfResidence) && data.customer?.id) {
        try {
          const formData = new FormData();
          if (idDocument) formData.append("idDocument", idDocument);
          if (proofOfResidence) formData.append("proofOfResidence", proofOfResidence);
          await fetch("/api/portal/upload", {
            method: "POST",
            credentials: "include",
            body: formData,
          });
        } catch {}
      }

      setSuccessName(data.customer.name);
      setMode("success");
    } catch {
      toast({ variant: "destructive", title: "Erro de conexao. Tente novamente." });
    } finally {
      setLoading(false);
    }
  };

  const handleLookup = async () => {
    const cleanPhone = lookupPhone.replace(/\D/g, "");
    const cleanCpf = lookupCpf.replace(/\D/g, "");
    if (!cleanPhone && !cleanCpf) {
      toast({ variant: "destructive", title: "Informe celular ou CPF para consultar" });
      return;
    }

    setLoading(true);
    setLookupResult(null);
    setLookupError("");
    try {
      const res = await fetch("/api/portal/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: cleanPhone || undefined, cpf: cleanCpf || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLookupError(data.message);
        return;
      }
      setLookupResult(data);
    } catch {
      setLookupError("Erro de conexao. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-primary/5 to-background flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-portal-title">RestaurantOS</h1>
          <p className="text-sm text-muted-foreground">Portal do Cliente</p>
        </div>

        {mode === "menu" && (
          <div className="space-y-3">
            <Card className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all" onClick={() => { resetForm(); setMode("register"); }} data-testid="card-register">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <UserPlus className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold">Novo Cadastro</h3>
                  <p className="text-sm text-muted-foreground">Cadastre-se com a contra-senha fornecida pelo restaurante</p>
                </div>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:border-primary/50 hover:shadow-md transition-all" onClick={() => { resetForm(); setMode("lookup"); }} data-testid="card-lookup">
              <CardContent className="p-5 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-500/10 flex items-center justify-center shrink-0">
                  <Search className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold">Consultar Cadastro</h3>
                  <p className="text-sm text-muted-foreground">Verifique se ja esta cadastrado</p>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {mode === "register" && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Novo Cadastro</CardTitle>
              <CardDescription>Insira a contra-senha fornecida pelo restaurante e preencha seus dados.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  Contra-Senha *
                </Label>
                <Input
                  placeholder="Ex: ABC123"
                  value={token}
                  onChange={e => setToken(e.target.value.toUpperCase())}
                  className="font-mono text-center text-lg tracking-widest uppercase"
                  maxLength={6}
                  data-testid="input-portal-token"
                />
                <p className="text-[10px] text-muted-foreground">Solicite ao funcionario do restaurante</p>
              </div>

              <div className="border-t pt-4 space-y-4">
                <div className="space-y-2">
                  <Label>Nome Completo *</Label>
                  <Input placeholder="Seu nome" value={name} onChange={e => setName(e.target.value)} data-testid="input-portal-name" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Celular *</Label>
                    <Input placeholder="(00) 00000-0000" value={phone} onChange={e => setPhone(formatPhone(e.target.value))} data-testid="input-portal-phone" />
                  </div>
                  <div className="space-y-2">
                    <Label>CPF *</Label>
                    <Input placeholder="000.000.000-00" value={cpf} onChange={e => setCpf(formatCpf(e.target.value))} data-testid="input-portal-cpf" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>E-mail</Label>
                    <Input placeholder="seu@email.com" type="email" value={email} onChange={e => setEmail(e.target.value)} data-testid="input-portal-email" />
                  </div>
                  <div className="space-y-2">
                    <Label>Senha *</Label>
                    <div className="relative">
                      <Input
                        type={showPassword ? "text" : "password"}
                        placeholder="Min. 4 caracteres"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        minLength={4}
                        required
                        data-testid="input-portal-password"
                      />
                      <Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0 h-full w-8" onClick={() => setShowPassword(!showPassword)} data-testid="button-toggle-password">
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="border-t pt-4 space-y-3">
                  <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" /> Documentos (opcional)
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">Documento de Identidade</Label>
                      <Input
                        type="file"
                        accept="image/*,.pdf"
                        className="text-xs"
                        onChange={e => setIdDocument(e.target.files?.[0] || null)}
                        data-testid="input-portal-id-document"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Comprovante de Residencia</Label>
                      <Input
                        type="file"
                        accept="image/*,.pdf"
                        className="text-xs"
                        onChange={e => setProofOfResidence(e.target.files?.[0] || null)}
                        data-testid="input-portal-proof-residence"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setMode("menu")} data-testid="button-portal-back">
                  <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
                </Button>
                <Button className="flex-1" onClick={handleRegister} disabled={loading} data-testid="button-portal-register">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <UserPlus className="w-4 h-4 mr-1" />}
                  Cadastrar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "lookup" && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Consultar Cadastro</CardTitle>
              <CardDescription>Informe celular ou CPF para buscar</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Celular</Label>
                <Input placeholder="(00) 00000-0000" value={lookupPhone} onChange={e => setLookupPhone(formatPhone(e.target.value))} data-testid="input-portal-lookup-phone" />
              </div>
              <div className="space-y-2">
                <Label>CPF</Label>
                <Input placeholder="000.000.000-00" value={lookupCpf} onChange={e => setLookupCpf(formatCpf(e.target.value))} data-testid="input-portal-lookup-cpf" />
              </div>

              {lookupResult && (
                <div className="rounded-lg border bg-green-50 dark:bg-green-950/20 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-green-700 dark:text-green-400 font-medium">
                    <CheckCircle2 className="w-5 h-5" />
                    Cadastro encontrado!
                  </div>
                  <div className="text-sm space-y-1 pl-7">
                    <p><span className="text-muted-foreground">Nome:</span> {lookupResult.name}</p>
                    {lookupResult.phone && <p><span className="text-muted-foreground">Celular:</span> {lookupResult.phone}</p>}
                    {lookupResult.cpf && <p><span className="text-muted-foreground">CPF:</span> {lookupResult.cpf}</p>}
                  </div>
                </div>
              )}

              {lookupError && (
                <div className="rounded-lg border bg-amber-50 dark:bg-amber-950/20 p-4">
                  <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-medium">
                    <AlertTriangle className="w-5 h-5" />
                    {lookupError}
                  </div>
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <Button variant="outline" className="flex-1" onClick={() => setMode("menu")} data-testid="button-portal-lookup-back">
                  <ArrowLeft className="w-4 h-4 mr-1" /> Voltar
                </Button>
                <Button className="flex-1" onClick={handleLookup} disabled={loading} data-testid="button-portal-lookup-search">
                  {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Search className="w-4 h-4 mr-1" />}
                  Consultar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {mode === "success" && (
          <Card className="text-center">
            <CardContent className="p-6 space-y-4">
              <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-950/30 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8 text-green-600" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-bold">Cadastro Realizado!</h3>
                <p className="text-muted-foreground text-sm">Bem-vindo(a), <strong>{successName}</strong>!</p>
                <p className="text-muted-foreground text-xs">Seu cadastro foi registrado com sucesso.</p>
              </div>
              <Button variant="outline" onClick={() => { resetForm(); setMode("menu"); }} data-testid="button-portal-back-menu">
                Voltar ao Inicio
              </Button>
            </CardContent>
          </Card>
        )}

        <p className="text-center text-[10px] text-muted-foreground">
          Powered by RestaurantOS
        </p>
      </div>
      <Toaster />
    </div>
  );
}
