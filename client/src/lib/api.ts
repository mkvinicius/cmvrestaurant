import { apiRequest } from "./queryClient";

export type OrderStatus = "OPEN" | "READY_TO_PAY" | "PIX_PENDING" | "PAID" | "CANCELLED";
export type UnitType = "KG" | "UN";
export type PaymentMethod = "CASH" | "CREDIT" | "PIX";

export interface Product {
  id: string;
  code: string;
  name: string;
  price: string;
  costPrice: string | null;
  unit: UnitType;
  category: "BUFFET" | "DRINK" | "DESSERT" | "OTHER";
  categoryId: string | null;
  supplierId: string | null;
  active: boolean;
  stockQty: string;
  minStock: string;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  type: "BUFFET" | "DRINK" | "DESSERT" | "OTHER";
  description: string | null;
  color: string | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  cnpj: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
}

export interface InventoryReport {
  cmv: { totalCost: string; totalRevenue: string; cmvPercent: string };
  stockPosition: { productId: string; productName: string; code: string; stockQty: string; costPrice: string; totalValue: string; minStock: string; unit: string }[];
  lowStock: { productId: string; productName: string; code: string; stockQty: string; minStock: string; deficit: string; unit: string }[];
  movementSummary: { type: string; totalQty: string; count: number }[];
}

export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  name: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
}

export interface Order {
  id: string;
  customerName: string | null;
  customerPhone: string | null;
  customerId: string | null;
  status: OrderStatus;
  total: string;
  stationId: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}

export interface Payment {
  id: string;
  orderId: string;
  method: PaymentMethod;
  amount: string;
  amountReceived: string | null;
  change: string | null;
  createdAt: string;
}

export interface DailySummary {
  method: string;
  total: string;
  count: number;
}

export interface Customer {
  id: string;
  name: string;
  cpf: string | null;
  phone: string | null;
  email: string | null;
  qrCode: string | null;
  active: boolean;
  createdAt: string;
}

export interface Dish {
  id: string;
  name: string;
  description: string | null;
  category: string | null;
  active: boolean;
  createdAt: string;
}

export interface DailyMenu {
  id: string;
  date: string;
  dishIds: string[];
  notes: string | null;
  createdAt: string;
}

export interface StockMovement {
  id: string;
  productId: string;
  type: "IN" | "OUT" | "ADJUSTMENT";
  quantity: string;
  unitCost: string | null;
  reason: string | null;
  userId: string | null;
  createdAt: string;
}

export interface ActivityLog {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  details: string | null;
  userId: string | null;
  createdAt: string;
}

export interface AdminUser {
  id: string;
  username: string;
  displayName: string;
  role: "admin" | "staff";
  allowedModules: string[];
  active: boolean;
  createdAt: string;
}

export interface RegistrationToken {
  id: string;
  code: string;
  expiresAt: string;
  used: boolean;
  usedBy: string | null;
  createdBy: string;
  createdAt: string;
}

export interface AdminStats {
  users: number;
  products: number;
  orders: number;
  todayOrders: number;
  todayRevenue: string;
  customers: number;
}

async function fetchWithAuth(url: string): Promise<Response> {
  const res = await fetch(url, { credentials: "include" });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(body.message || res.statusText);
  }
  return res;
}

export const api = {
  async getProducts(): Promise<Product[]> {
    const res = await fetchWithAuth("/api/products");
    return res.json();
  },

  async createProduct(data: Partial<Product>): Promise<Product> {
    const res = await apiRequest("POST", "/api/products", data);
    return res.json();
  },

  async updateProduct(id: string, data: Partial<Product>): Promise<Product> {
    const res = await apiRequest("PATCH", `/api/products/${id}`, data);
    return res.json();
  },

  async deleteProduct(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/products/${id}`);
  },

  async getActiveOrders(): Promise<Order[]> {
    const res = await fetchWithAuth("/api/orders/active");
    return res.json();
  },

  async getAllOrders(): Promise<Order[]> {
    const res = await fetchWithAuth("/api/orders");
    return res.json();
  },

  async getOrder(id: string): Promise<Order> {
    const res = await fetchWithAuth(`/api/orders/${id}`);
    return res.json();
  },

  async createOrder(data: { customerName?: string; customerPhone?: string; stationId?: string }): Promise<Order> {
    const res = await apiRequest("POST", "/api/orders", data);
    return res.json();
  },

  async updateOrder(id: string, data: Partial<Order>): Promise<Order> {
    const res = await apiRequest("PATCH", `/api/orders/${id}`, data);
    return res.json();
  },

  async addItemToOrder(orderId: string, item: { productId: string; name: string; quantity: string; unitPrice: string; subtotal: string }): Promise<OrderItem> {
    const res = await apiRequest("POST", `/api/orders/${orderId}/items`, item);
    return res.json();
  },

  async processPayment(data: { orderId: string; method: PaymentMethod; amount: string; amountReceived?: string; change?: string }): Promise<Payment> {
    const res = await apiRequest("POST", "/api/payments", data);
    return res.json();
  },

  async getDailySummary(date?: string): Promise<DailySummary[]> {
    const d = date || new Date().toISOString().split("T")[0];
    const res = await fetchWithAuth(`/api/payments/daily-summary?date=${d}`);
    return res.json();
  },

  async getCustomers(): Promise<Customer[]> {
    const res = await fetchWithAuth("/api/customers");
    return res.json();
  },

  async createCustomer(data: { name: string; cpf?: string; phone?: string; email?: string }): Promise<Customer> {
    const res = await apiRequest("POST", "/api/customers", data);
    return res.json();
  },

  async updateCustomer(id: string, data: Partial<Customer>): Promise<Customer> {
    const res = await apiRequest("PATCH", `/api/customers/${id}`, data);
    return res.json();
  },

  async getDishes(): Promise<Dish[]> {
    const res = await fetchWithAuth("/api/dishes");
    return res.json();
  },

  async createDish(data: { name: string; description?: string; category?: string }): Promise<Dish> {
    const res = await apiRequest("POST", "/api/dishes", data);
    return res.json();
  },

  async updateDish(id: string, data: Partial<Dish>): Promise<Dish> {
    const res = await apiRequest("PATCH", `/api/dishes/${id}`, data);
    return res.json();
  },

  async deleteDish(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/dishes/${id}`);
  },

  async getDailyMenus(): Promise<DailyMenu[]> {
    const res = await fetchWithAuth("/api/daily-menus");
    return res.json();
  },

  async createDailyMenu(data: { date: string; dishIds: string[]; notes?: string }): Promise<DailyMenu> {
    const res = await apiRequest("POST", "/api/daily-menus", data);
    return res.json();
  },

  async updateDailyMenu(id: string, data: Partial<DailyMenu>): Promise<DailyMenu> {
    const res = await apiRequest("PATCH", `/api/daily-menus/${id}`, data);
    return res.json();
  },

  async getStockMovements(productId?: string): Promise<StockMovement[]> {
    const url = productId ? `/api/stock-movements?productId=${productId}` : "/api/stock-movements";
    const res = await fetchWithAuth(url);
    return res.json();
  },

  async createStockMovement(data: { productId: string; type: "IN" | "OUT" | "ADJUSTMENT"; quantity: string; reason?: string }): Promise<StockMovement> {
    const res = await apiRequest("POST", "/api/stock-movements", data);
    return res.json();
  },

  async getActivityLogs(limit?: number): Promise<ActivityLog[]> {
    const res = await fetchWithAuth(`/api/activity-logs?limit=${limit || 100}`);
    return res.json();
  },

  async getUsers(): Promise<AdminUser[]> {
    const res = await fetchWithAuth("/api/users");
    return res.json();
  },

  async createUser(data: { username: string; password: string; displayName: string; role: "admin" | "staff"; allowedModules?: string[] }): Promise<AdminUser> {
    const res = await apiRequest("POST", "/api/users", data);
    return res.json();
  },

  async updateUser(id: string, data: Partial<{ username: string; password: string; displayName: string; role: "admin" | "staff"; active: boolean; allowedModules: string[] }>): Promise<AdminUser> {
    const res = await apiRequest("PATCH", `/api/users/${id}`, data);
    return res.json();
  },

  async getAdminStats(): Promise<AdminStats> {
    const res = await fetchWithAuth("/api/admin/stats");
    return res.json();
  },

  async getRegistrationTokens(): Promise<RegistrationToken[]> {
    const res = await fetchWithAuth("/api/registration-tokens");
    return res.json();
  },

  async createRegistrationToken(expiresInMinutes: number): Promise<RegistrationToken> {
    const res = await apiRequest("POST", "/api/registration-tokens", { expiresInMinutes });
    return res.json();
  },

  async deleteRegistrationToken(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/registration-tokens/${id}`);
  },

  async getCategories(): Promise<Category[]> {
    const res = await fetchWithAuth("/api/categories");
    return res.json();
  },

  async createCategory(data: { name: string; type?: string; description?: string; color?: string; sortOrder?: number }): Promise<Category> {
    const res = await apiRequest("POST", "/api/categories", data);
    return res.json();
  },

  async updateCategory(id: string, data: Partial<Category>): Promise<Category> {
    const res = await apiRequest("PATCH", `/api/categories/${id}`, data);
    return res.json();
  },

  async deleteCategory(id: string): Promise<void> {
    await apiRequest("DELETE", `/api/categories/${id}`);
  },

  async getSuppliers(): Promise<Supplier[]> {
    const res = await fetchWithAuth("/api/suppliers");
    return res.json();
  },

  async createSupplier(data: { name: string; phone?: string; email?: string; cnpj?: string; notes?: string }): Promise<Supplier> {
    const res = await apiRequest("POST", "/api/suppliers", data);
    return res.json();
  },

  async updateSupplier(id: string, data: Partial<Supplier>): Promise<Supplier> {
    const res = await apiRequest("PATCH", `/api/suppliers/${id}`, data);
    return res.json();
  },

  async getInventoryReport(startDate: string, endDate: string): Promise<InventoryReport> {
    const res = await fetchWithAuth(`/api/inventory/reports?startDate=${startDate}&endDate=${endDate}`);
    return res.json();
  },
};
