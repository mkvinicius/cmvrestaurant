import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { api, type Dish, type DailyMenu } from "@/lib/api";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Edit2, Trash2, Calendar, Utensils, Save, Search, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

function DailyPriceBadge() {
  const { data: price } = useQuery<{ pricePerKg: string; dayOfWeek: string; isPremiumDay: boolean }>({
    queryKey: ["/api/kitchen/buffet-price"],
    queryFn: async () => { const res = await fetch("/api/kitchen/buffet-price", { credentials: "include" }); return res.json(); },
  });

  if (!price) return null;

  return (
    <div className={`flex items-center gap-3 mb-3 p-3 rounded-lg border ${price.isPremiumDay ? "bg-amber-50 border-amber-200" : "bg-blue-50 border-blue-200"}`} data-testid="card-buffet-price">
      <Badge variant={price.isPremiumDay ? "default" : "secondary"} className={`text-sm px-3 py-1 ${price.isPremiumDay ? "bg-amber-500 hover:bg-amber-600" : "bg-blue-500 hover:bg-blue-600 text-white"}`}>
        R$ {price.pricePerKg}/kg
      </Badge>
      <span className={`text-sm font-medium ${price.isPremiumDay ? "text-amber-700" : "text-blue-700"}`}>
        {price.dayOfWeek} — {price.isPremiumDay ? "Dia Premium" : "Dia Normal"}
      </span>
    </div>
  );
}

function AiSuggestionsPanel() {
  const [suggestions, setSuggestions] = useState("");
  const [loading, setLoading] = useState(false);
  const [priceInfo, setPriceInfo] = useState<{ pricePerKg: string; dayOfWeek: string; isPremiumDay: boolean } | null>(null);

  const { data: buffetPrice } = useQuery<{ pricePerKg: string; dayOfWeek: string; isPremiumDay: boolean }>({
    queryKey: ["/api/kitchen/buffet-price"],
    queryFn: async () => { const res = await fetch("/api/kitchen/buffet-price", { credentials: "include" }); return res.json(); },
  });

  const generate = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/kitchen/ai-suggestions", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
      const data = await res.json();
      setSuggestions(data.suggestions || "Sem sugestoes");
      if (data.pricePerKg) setPriceInfo({ pricePerKg: data.pricePerKg, dayOfWeek: data.dayOfWeek, isPremiumDay: data.isPremiumDay });
    } catch { setSuggestions("Erro ao conectar com o servidor."); }
    setLoading(false);
  };

  const price = priceInfo || buffetPrice;

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between p-3 md:p-6">
        <div>
          <CardTitle className="text-base md:text-lg flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-purple-500" /> Sugestoes de Cardapio
          </CardTitle>
          <CardDescription className="text-xs md:text-sm">
            A IA sugere pratos com base nos ingredientes em estoque.
          </CardDescription>
          {price && (
            <div className="flex items-center gap-2 mt-2">
              <Badge variant={price.isPremiumDay ? "default" : "secondary"} className={price.isPremiumDay ? "bg-amber-500 hover:bg-amber-600" : ""} data-testid="badge-buffet-price">
                R$ {price.pricePerKg}/kg
              </Badge>
              <span className="text-xs text-muted-foreground" data-testid="text-day-of-week">
                {price.dayOfWeek} {price.isPremiumDay ? "(Dia Premium)" : ""}
              </span>
            </div>
          )}
        </div>
        <Button onClick={generate} disabled={loading} size="sm" data-testid="button-ai-suggestions">
          {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Sparkles className="w-4 h-4 mr-1" />}
          {loading ? "Gerando..." : "Gerar Sugestoes"}
        </Button>
      </CardHeader>
      <CardContent className="flex-1 overflow-auto p-3 md:p-6 md:pt-0">
        {suggestions ? (
          <div className="bg-purple-50 rounded-lg p-4 text-sm whitespace-pre-wrap leading-relaxed" data-testid="text-ai-suggestions">{suggestions}</div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <Sparkles className="w-10 h-10 text-muted-foreground/20 mb-3" />
            <p className="text-sm text-muted-foreground">Clique em "Gerar Sugestoes" para receber recomendacoes de pratos com base no estoque atual.</p>
            {price && (
              <p className="text-xs text-muted-foreground mt-2">
                Preco do buffet hoje ({price.dayOfWeek}): <strong>R$ {price.pricePerKg}/kg</strong>
                {price.isPremiumDay && " - Dia Premium com pratos mais elaborados"}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Kitchen() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dishSearch, setDishSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  
  const [isDishDialogOpen, setIsDishDialogOpen] = useState(false);
  const [editingDish, setEditingDish] = useState<Dish | null>(null);
  const [dishFormData, setDishFormData] = useState({
    name: "",
    description: "",
    category: "",
  });

  const { data: dishes = [], isLoading: isLoadingDishes } = useQuery({
    queryKey: ["/api/dishes"],
    queryFn: api.getDishes,
  });

  const { data: dailyMenus = [], isLoading: isLoadingMenus } = useQuery({
    queryKey: ["/api/daily-menus"],
    queryFn: api.getDailyMenus,
  });

  const createDishMutation = useMutation({
    mutationFn: api.createDish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dishes"] });
      setIsDishDialogOpen(false);
      toast({ title: "Prato criado com sucesso" });
    },
  });

  const updateDishMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Dish> }) => api.updateDish(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dishes"] });
      setIsDishDialogOpen(false);
      toast({ title: "Prato atualizado com sucesso" });
    },
  });

  const deleteDishMutation = useMutation({
    mutationFn: api.deleteDish,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/dishes"] });
      toast({ title: "Prato removido com sucesso" });
    },
  });

  const createMenuMutation = useMutation({
    mutationFn: api.createDailyMenu,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-menus"] });
      toast({ title: "Cardápio salvo com sucesso" });
    },
  });

  const updateMenuMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<DailyMenu> }) => api.updateDailyMenu(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/daily-menus"] });
      toast({ title: "Cardápio atualizado com sucesso" });
    },
  });

  const filteredDishes = useMemo(() => {
    return dishes.filter(d => 
      d.name.toLowerCase().includes(dishSearch.toLowerCase()) ||
      d.category?.toLowerCase().includes(dishSearch.toLowerCase())
    );
  }, [dishes, dishSearch]);

  const currentMenu = useMemo(() => {
    return dailyMenus.find(m => m.date.split("T")[0] === selectedDate);
  }, [dailyMenus, selectedDate]);

  const [selectedDishIds, setSelectedDishIds] = useState<string[]>([]);

  useMemo(() => {
    if (currentMenu) {
      setSelectedDishIds(currentMenu.dishIds);
    } else {
      setSelectedDishIds([]);
    }
  }, [currentMenu]);

  const handleOpenCreateDish = () => {
    setEditingDish(null);
    setDishFormData({ name: "", description: "", category: "" });
    setIsDishDialogOpen(true);
  };

  const handleOpenEditDish = (dish: Dish) => {
    setEditingDish(dish);
    setDishFormData({
      name: dish.name,
      description: dish.description || "",
      category: dish.category || "",
    });
    setIsDishDialogOpen(true);
  };

  const handleSaveDish = () => {
    if (!dishFormData.name) {
      toast({ variant: "destructive", title: "Nome é obrigatório" });
      return;
    }

    if (editingDish) {
      updateDishMutation.mutate({ id: editingDish.id, data: dishFormData });
    } else {
      createDishMutation.mutate(dishFormData);
    }
  };

  const handleSaveMenu = () => {
    if (currentMenu) {
      updateMenuMutation.mutate({ 
        id: currentMenu.id, 
        data: { dishIds: selectedDishIds } 
      });
    } else {
      createMenuMutation.mutate({ 
        date: selectedDate, 
        dishIds: selectedDishIds 
      });
    }
  };

  const toggleDishSelection = (dishId: string) => {
    setSelectedDishIds(prev => 
      prev.includes(dishId) 
        ? prev.filter(id => id !== dishId) 
        : [...prev, dishId]
    );
  };

  return (
    <Layout>
      <div className="p-3 md:p-6 h-full flex flex-col">
        <div className="flex justify-between items-center mb-3 md:mb-6">
          <h1 className="text-xl md:text-3xl font-bold tracking-tight" data-testid="text-page-title">Cozinha & Cardápio</h1>
        </div>

        <Tabs defaultValue="dishes" className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid w-full sm:w-[500px] grid-cols-3 mb-3 md:mb-6">
            <TabsTrigger value="dishes" className="text-sm md:text-base" data-testid="tab-dishes">Pratos</TabsTrigger>
            <TabsTrigger value="daily-menu" className="text-sm md:text-base" data-testid="tab-daily-menu">Cardápio do Dia</TabsTrigger>
            <TabsTrigger value="ai" className="text-sm md:text-base" data-testid="tab-ai-suggestions">
              <Sparkles className="w-3.5 h-3.5 mr-1" /> Sugestões IA
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dishes" className="flex-1 flex flex-col overflow-hidden m-0">
            <Card className="flex-1 flex flex-col overflow-hidden">
              <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-3 sm:space-y-0 p-3 md:p-6">
                <div>
                  <CardTitle className="text-base md:text-lg">Cadastro de Pratos</CardTitle>
                  <CardDescription className="text-xs md:text-sm">Gerencie todos os pratos disponíveis no sistema.</CardDescription>
                </div>
                <div className="flex items-center gap-2 md:gap-4 w-full sm:w-auto">
                  <div className="relative flex-1 sm:w-64 sm:flex-none">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar pratos..."
                      className="pl-9"
                      value={dishSearch}
                      onChange={(e) => setDishSearch(e.target.value)}
                      data-testid="input-search-dishes"
                    />
                  </div>
                  <Button size="sm" className="md:size-default text-sm md:text-base" onClick={handleOpenCreateDish} data-testid="button-add-dish">
                    <Plus className="w-4 h-4 mr-1 md:mr-2" />
                    <span className="hidden sm:inline">Adicionar Prato</span>
                    <span className="sm:hidden">Novo</span>
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-hidden p-0">
                <ScrollArea className="h-full">
                  <div className="p-3 md:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
                      {filteredDishes.map((dish) => (
                        <div key={dish.id} className="p-3 md:p-4 border rounded-lg bg-card hover:border-primary/50 transition-colors" data-testid={`card-dish-${dish.id}`}>
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <h3 className="font-bold text-sm md:text-lg">{dish.name}</h3>
                              {dish.category && (
                                <Badge variant="secondary" className="mt-1 text-xs" data-testid={`badge-category-${dish.id}`}>
                                  {dish.category}
                                </Badge>
                              )}
                            </div>
                            <div className="flex gap-1 md:gap-2">
                              <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8" onClick={() => handleOpenEditDish(dish)} data-testid={`button-edit-dish-${dish.id}`}>
                                <Edit2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                              </Button>
                              <Button variant="ghost" size="icon" className="h-7 w-7 md:h-8 md:w-8 text-destructive" onClick={() => deleteDishMutation.mutate(dish.id)} data-testid={`button-delete-dish-${dish.id}`}>
                                <Trash2 className="h-3.5 w-3.5 md:h-4 md:w-4" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-xs md:text-sm text-muted-foreground line-clamp-2">
                            {dish.description || "Sem descrição."}
                          </p>
                        </div>
                      ))}
                      {filteredDishes.length === 0 && (
                        <div className="col-span-full text-center py-10 md:py-20 text-muted-foreground text-sm md:text-base">
                          Nenhum prato encontrado.
                        </div>
                      )}
                    </div>
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="daily-menu" className="flex-1 flex flex-col overflow-hidden m-0">
            <DailyPriceBadge />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 flex-1 overflow-hidden">
              <Card className="flex flex-col">
                <CardHeader className="p-3 md:p-6">
                  <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                    <Calendar className="w-4 h-4 md:w-5 md:h-5 text-primary" />
                    Selecionar Data
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-3 md:p-6 pt-0 md:pt-0">
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="mb-3 md:mb-6"
                    data-testid="input-menu-date"
                  />
                  <div className="space-y-3 md:space-y-4">
                    <div className="p-3 md:p-4 bg-muted/50 rounded-lg border border-dashed">
                      <p className="text-xs md:text-sm font-medium text-center">
                        {currentMenu ? "Cardápio definido para esta data." : "Nenhum cardápio definido para esta data."}
                      </p>
                    </div>
                    <Button 
                      className="w-full h-10 md:h-12 text-sm md:text-lg" 
                      onClick={handleSaveMenu}
                      disabled={createMenuMutation.isPending || updateMenuMutation.isPending}
                      data-testid="button-save-menu"
                    >
                      <Save className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                      Salvar Cardápio
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="md:col-span-2 flex flex-col overflow-hidden">
                <CardHeader className="p-3 md:p-6">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2 text-base md:text-lg">
                        <Utensils className="w-4 h-4 md:w-5 md:h-5 text-primary" />
                        Seleção de Pratos
                      </CardTitle>
                      <CardDescription className="text-xs md:text-sm">Selecione os pratos para incluir no cardápio de {selectedDate}.</CardDescription>
                    </div>
                    <Badge variant="outline" className="text-sm md:text-lg px-2 md:px-3 py-0.5 md:py-1">
                      {selectedDishIds.length} {selectedDishIds.length === 1 ? "selecionado" : "selecionados"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-hidden p-0">
                  <ScrollArea className="h-full">
                    <div className="p-3 md:p-6">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3">
                        {dishes.map((dish) => (
                          <div
                            key={dish.id}
                            className={`flex items-center space-x-2 md:space-x-3 p-2 md:p-3 rounded-lg border transition-all cursor-pointer ${
                              selectedDishIds.includes(dish.id)
                                ? "bg-primary/10 border-primary shadow-sm"
                                : "hover:bg-muted"
                            }`}
                            onClick={() => toggleDishSelection(dish.id)}
                            data-testid={`checkbox-dish-${dish.id}`}
                          >
                            <Checkbox
                              checked={selectedDishIds.includes(dish.id)}
                              onCheckedChange={() => toggleDishSelection(dish.id)}
                              data-testid={`checkbox-input-${dish.id}`}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs md:text-sm font-medium leading-none truncate">{dish.name}</p>
                              {dish.category && (
                                <p className="text-xs text-muted-foreground mt-1">{dish.category}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="flex-1 overflow-auto m-0">
            <AiSuggestionsPanel />
          </TabsContent>
        </Tabs>

        <Dialog open={isDishDialogOpen} onOpenChange={setIsDishDialogOpen}>
          <DialogContent className="max-w-[95vw] sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="text-base md:text-lg">{editingDish ? "Editar Prato" : "Novo Prato"}</DialogTitle>
              <DialogDescription className="text-xs md:text-sm">
                Preencha os dados do prato.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 md:space-y-4 py-3 md:py-4">
              <div className="space-y-1.5 md:space-y-2">
                <label className="text-xs md:text-sm font-medium">Nome</label>
                <Input
                  value={dishFormData.name}
                  onChange={(e) => setDishFormData({ ...dishFormData, name: e.target.value })}
                  placeholder="Ex: Frango Grelhado"
                  data-testid="input-dish-name"
                />
              </div>
              <div className="space-y-1.5 md:space-y-2">
                <label className="text-xs md:text-sm font-medium">Categoria</label>
                <Input
                  value={dishFormData.category}
                  onChange={(e) => setDishFormData({ ...dishFormData, category: e.target.value })}
                  placeholder="Ex: Prato Principal, Salada, Massa"
                  data-testid="input-dish-category"
                />
              </div>
              <div className="space-y-1.5 md:space-y-2">
                <label className="text-xs md:text-sm font-medium">Descrição</label>
                <Input
                  value={dishFormData.description}
                  onChange={(e) => setDishFormData({ ...dishFormData, description: e.target.value })}
                  placeholder="Breve descrição do prato"
                  data-testid="input-dish-description"
                />
              </div>
            </div>
            <DialogFooter className="flex-col sm:flex-row gap-2 sm:gap-0">
              <Button variant="outline" size="sm" className="md:size-default text-sm md:text-base" onClick={() => setIsDishDialogOpen(false)} data-testid="button-cancel-dish">Cancelar</Button>
              <Button size="sm" className="md:size-default text-sm md:text-base" onClick={handleSaveDish} data-testid="button-save-dish">Salvar Prato</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </Layout>
  );
}
