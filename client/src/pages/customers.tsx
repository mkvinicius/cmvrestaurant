import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Layout } from "@/components/layout";
import { api, type Customer } from "@/lib/api";
import { queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, User, Phone, Mail, QrCode, Edit2, Loader2 } from "lucide-react";

export default function CustomersPage() {
  const { toast } = useToast();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const { data: customers, isLoading } = useQuery({
    queryKey: ["/api/customers"],
    queryFn: () => api.getCustomers(),
  });

  const createMutation = useMutation({
    mutationFn: (data: { name: string; phone?: string; email?: string }) => api.createCustomer(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setIsAddOpen(false);
      toast({ title: "Success", description: "Customer created successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  // Since api.ts doesn't have updateCustomer, I'll check if I should add it or if it's missing
  // Looking at api.ts, it has updateProduct and updateOrder but not updateCustomer.
  // Wait, I should probably check if I can add it to api.ts or just use apiRequest directly if needed.
  // Actually, the task says "Use the api helper from client/src/lib/api.ts for all API calls (getCustomers, createCustomer)".
  // It also says "Have edit functionality for each customer". 
  // I might need to add updateCustomer to api.ts.

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Customer> }) => api.updateCustomer(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customers"] });
      setEditingCustomer(null);
      toast({ title: "Success", description: "Customer updated successfully" });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleAddCustomer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      name: formData.get("name") as string,
      phone: (formData.get("phone") as string) || undefined,
      email: (formData.get("email") as string) || undefined,
    });
  };

  const handleUpdateCustomer = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingCustomer) return;
    const formData = new FormData(e.currentTarget);
    updateMutation.mutate({
      id: editingCustomer.id,
      data: {
        name: formData.get("name") as string,
        phone: (formData.get("phone") as string) || undefined,
        email: (formData.get("email") as string) || undefined,
      },
    });
  };

  return (
    <Layout>
      <div className="p-3 md:p-6 h-full flex flex-col gap-4 md:gap-6">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight">Customers</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">Manage your customer database and loyalty programs.</p>
          </div>
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-add-customer" className="gap-2 w-full sm:w-auto">
                <Plus className="w-4 h-4" />
                Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-[95vw] sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleAddCustomer} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name *</Label>
                  <Input id="name" name="name" required data-testid="input-customer-name" placeholder="John Doe" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" name="phone" data-testid="input-customer-phone" placeholder="+1 (555) 000-0000" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" data-testid="input-customer-email" placeholder="john@example.com" />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createMutation.isPending} data-testid="button-submit-customer">
                    {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Customer
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <ScrollArea className="flex-1">
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {customers?.map((customer) => (
                <Card key={customer.id} data-testid={`card-customer-${customer.id}`}>
                  <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-muted-foreground" />
                        <span data-testid={`text-customer-name-${customer.id}`}>{customer.name}</span>
                      </div>
                    </CardTitle>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => setEditingCustomer(customer)}
                      data-testid={`button-edit-customer-${customer.id}`}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </Button>
                  </CardHeader>
                  <CardContent className="p-3 md:p-4 pt-0 space-y-3 md:space-y-4">
                    <div className="space-y-1">
                      {customer.phone && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Phone className="w-3 h-3" />
                          <span data-testid={`text-customer-phone-${customer.id}`}>{customer.phone}</span>
                        </div>
                      )}
                      {customer.email && (
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Mail className="w-3 h-3" />
                          <span data-testid={`text-customer-email-${customer.id}`}>{customer.email}</span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t">
                      <div className="flex flex-col gap-1">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground">QR Code</span>
                        <Badge variant={customer.qrCode ? "default" : "secondary"} className="text-[10px] px-1.5 py-0">
                          {customer.qrCode ? "ACTIVE" : "PENDING"}
                        </Badge>
                      </div>
                      <div 
                        className="w-10 h-10 md:w-12 md:h-12 bg-muted rounded border-2 border-dashed flex items-center justify-center"
                        title={`Customer ID: ${customer.id}`}
                        data-testid={`placeholder-qr-${customer.id}`}
                      >
                        <QrCode className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground/50" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </ScrollArea>

        {/* Edit Dialog */}
        <Dialog open={!!editingCustomer} onOpenChange={(open) => !open && setEditingCustomer(null)}>
          <DialogContent className="max-w-[95vw] sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Customer</DialogTitle>
            </DialogHeader>
            {editingCustomer && (
              <form 
                onSubmit={handleUpdateCustomer} 
                className="space-y-4"
              >
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Name *</Label>
                  <Input 
                    id="edit-name" 
                    name="name" 
                    defaultValue={editingCustomer.name} 
                    required 
                    data-testid="input-edit-customer-name" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input 
                    id="edit-phone" 
                    name="phone" 
                    defaultValue={editingCustomer.phone || ""} 
                    data-testid="input-edit-customer-phone" 
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input 
                    id="edit-email" 
                    name="email" 
                    type="email" 
                    defaultValue={editingCustomer.email || ""} 
                    data-testid="input-edit-customer-email" 
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={updateMutation.isPending} data-testid="button-update-customer">
                    {updateMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Update Customer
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
