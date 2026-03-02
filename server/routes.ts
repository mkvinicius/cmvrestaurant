import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, requireAdmin, requireModule } from "./auth";
import { db } from "./db";
import { sql, gte, eq } from "drizzle-orm";
import {
  insertProductSchema, insertOrderSchema, insertOrderItemSchema,
  insertPaymentSchema, insertCustomerSchema, insertCategorySchema,
  insertStockMovementSchema, insertDishSchema, insertDailyMenuSchema,
  insertUserSchema, insertSupplierSchema,
  users, products, orders, payments, customers,
} from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/")) {
      return next();
    }
    requireAuth(req, res, next);
  });

  app.get("/api/products", async (_req, res) => {
    const prods = await storage.getProducts();
    res.json(prods);
  });

  app.post("/api/products", async (req, res) => {
    const parsed = insertProductSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const product = await storage.createProduct(parsed.data);
    await storage.createActivityLog({ action: "CREATE", entity: "product", entityId: product.id, details: product.name });
    res.status(201).json(product);
  });

  app.patch("/api/products/:id", async (req, res) => {
    const product = await storage.updateProduct(req.params.id, req.body);
    if (!product) return res.status(404).json({ message: "Product not found" });
    await storage.createActivityLog({ action: "UPDATE", entity: "product", entityId: product.id, details: product.name });
    res.json(product);
  });

  app.delete("/api/products/:id", async (req, res) => {
    await storage.deleteProduct(req.params.id);
    await storage.createActivityLog({ action: "DELETE", entity: "product", entityId: req.params.id });
    res.status(204).send();
  });

  app.get("/api/orders", async (_req, res) => {
    const allOrders = await storage.getOrders();
    res.json(allOrders);
  });

  app.get("/api/orders/active", async (_req, res) => {
    const activeOrders = await storage.getActiveOrders();
    const ordersWithItems = await Promise.all(
      activeOrders.map(async (order) => {
        const items = await storage.getOrderItems(order.id);
        return { ...order, items };
      })
    );
    res.json(ordersWithItems);
  });

  app.get("/api/orders/:id", async (req, res) => {
    const order = await storage.getOrder(req.params.id);
    if (!order) return res.status(404).json({ message: "Order not found" });
    const items = await storage.getOrderItems(order.id);
    res.json({ ...order, items });
  });

  app.post("/api/orders", async (req, res) => {
    const parsed = insertOrderSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const order = await storage.createOrder(parsed.data);
    res.status(201).json({ ...order, items: [] });
  });

  app.patch("/api/orders/:id", async (req, res) => {
    const order = await storage.updateOrder(req.params.id, req.body);
    if (!order) return res.status(404).json({ message: "Order not found" });
    const items = await storage.getOrderItems(order.id);
    res.json({ ...order, items });
  });

  app.post("/api/orders/:id/items", async (req, res) => {
    const orderId = req.params.id;
    const order = await storage.getOrder(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    const itemData = { ...req.body, orderId };
    const parsed = insertOrderItemSchema.safeParse(itemData);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });

    const item = await storage.createOrderItem(parsed.data);

    const allItems = await storage.getOrderItems(orderId);
    const newTotal = allItems.reduce((sum, i) => sum + parseFloat(i.subtotal as string), 0);
    const newStatus = allItems.length > 0 && order.status === "OPEN" ? "READY_TO_PAY" : order.status;
    await storage.updateOrder(orderId, { total: newTotal.toFixed(2), status: newStatus } as any);

    res.status(201).json(item);
  });

  app.get("/api/orders/:id/items", async (req, res) => {
    const items = await storage.getOrderItems(req.params.id);
    res.json(items);
  });

  app.post("/api/payments", async (req, res) => {
    const parsed = insertPaymentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });

    const payment = await storage.createPayment(parsed.data);
    const newStatus = parsed.data.method === "PIX" ? "PIX_PENDING" : "PAID";
    await storage.updateOrder(parsed.data.orderId!, { status: newStatus } as any);

    await storage.createActivityLog({
      action: "PAYMENT",
      entity: "order",
      entityId: parsed.data.orderId!,
      details: `${parsed.data.method} - R$ ${parsed.data.amount}`,
    });

    res.status(201).json(payment);
  });

  app.get("/api/payments/daily-summary", requireModule("closing"), async (req, res) => {
    const date = (req.query.date as string) || new Date().toISOString().split("T")[0];
    const summary = await storage.getDailySalesSummary(date);
    res.json(summary);
  });

  app.get("/api/customers", requireModule("customers"), async (_req, res) => {
    const custs = await storage.getCustomers();
    res.json(custs);
  });

  app.post("/api/customers", requireModule("customers"), async (req, res) => {
    const parsed = insertCustomerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const customer = await storage.createCustomer(parsed.data);
    res.status(201).json(customer);
  });

  app.patch("/api/customers/:id", requireModule("customers"), async (req, res) => {
    const customer = await storage.updateCustomer(req.params.id, req.body);
    if (!customer) return res.status(404).json({ message: "Customer not found" });
    res.json(customer);
  });

  app.get("/api/categories", requireModule("inventory"), async (_req, res) => {
    const cats = await storage.getCategories();
    res.json(cats);
  });

  app.post("/api/categories", requireModule("inventory"), async (req, res) => {
    const parsed = insertCategorySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const category = await storage.createCategory(parsed.data);
    res.status(201).json(category);
  });

  app.patch("/api/categories/:id", requireModule("inventory"), async (req, res) => {
    const { name, type, description, color, sortOrder, active } = req.body;
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (type !== undefined) updateData.type = type;
    if (description !== undefined) updateData.description = description;
    if (color !== undefined) updateData.color = color;
    if (sortOrder !== undefined) updateData.sortOrder = parseInt(sortOrder) || 0;
    if (active !== undefined) updateData.active = !!active;
    if (Object.keys(updateData).length === 0) return res.status(400).json({ message: "Nenhum campo para atualizar" });
    const category = await storage.updateCategory(req.params.id, updateData);
    if (!category) return res.status(404).json({ message: "Categoria não encontrada" });
    res.json(category);
  });

  app.delete("/api/categories/:id", requireModule("inventory"), async (req, res) => {
    await storage.deleteCategory(req.params.id);
    await storage.createActivityLog({ action: "DELETE", entity: "category", entityId: req.params.id });
    res.status(204).send();
  });

  app.get("/api/suppliers", requireModule("inventory"), async (_req, res) => {
    const sups = await storage.getSuppliers();
    res.json(sups);
  });

  app.post("/api/suppliers", requireModule("inventory"), async (req, res) => {
    const parsed = insertSupplierSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const supplier = await storage.createSupplier(parsed.data);
    await storage.createActivityLog({ action: "CREATE", entity: "supplier", entityId: supplier.id, details: supplier.name });
    res.status(201).json(supplier);
  });

  app.patch("/api/suppliers/:id", requireModule("inventory"), async (req, res) => {
    const { name, phone, email, cnpj, notes, active } = req.body;
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (phone !== undefined) updateData.phone = phone;
    if (email !== undefined) updateData.email = email;
    if (cnpj !== undefined) updateData.cnpj = cnpj;
    if (notes !== undefined) updateData.notes = notes;
    if (active !== undefined) updateData.active = !!active;
    if (Object.keys(updateData).length === 0) return res.status(400).json({ message: "Nenhum campo para atualizar" });
    const supplier = await storage.updateSupplier(req.params.id, updateData);
    if (!supplier) return res.status(404).json({ message: "Fornecedor não encontrado" });
    res.json(supplier);
  });

  app.delete("/api/suppliers/:id", requireModule("inventory"), async (req, res) => {
    await storage.updateSupplier(req.params.id, { active: false });
    await storage.createActivityLog({ action: "DELETE", entity: "supplier", entityId: req.params.id });
    res.status(204).send();
  });

  app.get("/api/inventory/reports", requireModule("inventory"), async (req, res) => {
    const startDate = (req.query.startDate as string) || new Date().toISOString().split("T")[0];
    const endDate = (req.query.endDate as string) || new Date().toISOString().split("T")[0];
    const report = await storage.getInventoryReport(startDate, endDate);
    res.json(report);
  });

  app.get("/api/stock-movements", requireModule("inventory"), async (req, res) => {
    const productId = req.query.productId as string | undefined;
    const movements = await storage.getStockMovements(productId);
    res.json(movements);
  });

  app.post("/api/stock-movements", requireModule("inventory"), async (req, res) => {
    const parsed = insertStockMovementSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const movement = await storage.createStockMovement(parsed.data);
    await storage.createActivityLog({
      action: `STOCK_${parsed.data.type}`,
      entity: "product",
      entityId: parsed.data.productId!,
      details: `${parsed.data.type} ${parsed.data.quantity} - ${parsed.data.reason || ""}`,
    });
    res.status(201).json(movement);
  });

  app.get("/api/activity-logs", requireAdmin, async (req, res) => {
    const limit = parseInt(req.query.limit as string) || 100;
    const logs = await storage.getActivityLogs(limit);
    res.json(logs);
  });

  app.get("/api/dishes", requireModule("kitchen"), async (_req, res) => {
    const allDishes = await storage.getDishes();
    res.json(allDishes);
  });

  app.post("/api/dishes", requireModule("kitchen"), async (req, res) => {
    const parsed = insertDishSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const dish = await storage.createDish(parsed.data);
    res.status(201).json(dish);
  });

  app.patch("/api/dishes/:id", requireModule("kitchen"), async (req, res) => {
    const dish = await storage.updateDish(req.params.id, req.body);
    if (!dish) return res.status(404).json({ message: "Dish not found" });
    res.json(dish);
  });

  app.delete("/api/dishes/:id", requireModule("kitchen"), async (req, res) => {
    await storage.deleteDish(req.params.id);
    res.status(204).send();
  });

  app.get("/api/daily-menus", requireModule("kitchen"), async (_req, res) => {
    const menus = await storage.getDailyMenus();
    res.json(menus);
  });

  app.get("/api/daily-menus/:date", requireModule("kitchen"), async (req, res) => {
    const menu = await storage.getDailyMenuByDate(req.params.date);
    if (!menu) return res.status(404).json({ message: "No menu for this date" });
    res.json(menu);
  });

  app.post("/api/daily-menus", requireModule("kitchen"), async (req, res) => {
    const parsed = insertDailyMenuSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const menu = await storage.createDailyMenu(parsed.data);
    res.status(201).json(menu);
  });

  app.patch("/api/daily-menus/:id", requireModule("kitchen"), async (req, res) => {
    const menu = await storage.updateDailyMenu(req.params.id, req.body);
    if (!menu) return res.status(404).json({ message: "Menu not found" });
    res.json(menu);
  });

  app.get("/api/users", requireAdmin, async (_req, res) => {
    const allUsers = await storage.getUsers();
    const sanitized = allUsers.map(({ password, ...u }) => u);
    res.json(sanitized);
  });

  app.post("/api/users", requireAdmin, async (req, res) => {
    const parsed = insertUserSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });

    const existing = await storage.getUserByUsername(parsed.data.username);
    if (existing) return res.status(409).json({ message: "Usuário já existe" });

    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(parsed.data.password, 10);
    const user = await storage.createUser({ ...parsed.data, password: hashedPassword });

    await storage.createActivityLog({
      action: "CREATE_USER",
      entity: "user",
      entityId: user.id,
      details: `Criou usuário ${user.username} (${user.role})`,
      userId: (req.user as any)?.id,
    });

    const { password, ...sanitized } = user;
    res.status(201).json(sanitized);
  });

  app.patch("/api/users/:id", requireAdmin, async (req, res) => {
    const { password, displayName, role, active, allowedModules } = req.body;
    const updateData: any = {};

    if (displayName !== undefined) updateData.displayName = displayName;
    if (role !== undefined && (role === "admin" || role === "staff")) updateData.role = role;
    if (active !== undefined) updateData.active = !!active;
    if (allowedModules !== undefined && Array.isArray(allowedModules)) updateData.allowedModules = allowedModules;

    if (password && typeof password === "string" && password.trim()) {
      const bcrypt = await import("bcryptjs");
      updateData.password = await bcrypt.hash(password, 10);
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "Nenhum campo para atualizar" });
    }

    const userId = req.params.id as string;
    if (active === false && userId === (req.user as any)?.id) {
      return res.status(400).json({ message: "Não é possível desativar seu próprio usuário" });
    }

    const user = await storage.updateUser(userId, updateData);
    if (!user) return res.status(404).json({ message: "Usuário não encontrado" });

    await storage.createActivityLog({
      action: "UPDATE_USER",
      entity: "user",
      entityId: user.id,
      details: `Atualizou usuário ${user.username}${active !== undefined ? ` (active: ${active})` : ''}${allowedModules !== undefined ? ` (módulos: ${allowedModules.join(', ') || 'nenhum'})` : ''}`,
      userId: (req.user as any)?.id,
    });

    const { password: _, ...sanitized } = user;
    res.json(sanitized);
  });

  app.get("/api/admin/stats", requireAdmin, async (_req, res) => {
    const [userCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(users);
    const [productCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(products).where(eq(products.active, true));
    const [orderCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(orders);
    const [todayOrders] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(orders)
      .where(gte(orders.createdAt, sql`CURRENT_DATE`));
    const [todayRevenue] = await db.select({ total: sql<string>`COALESCE(SUM(${payments.amount}::numeric), 0)::text` })
      .from(payments)
      .where(gte(payments.createdAt, sql`CURRENT_DATE`));
    const [customerCount] = await db.select({ count: sql<number>`COUNT(*)::int` }).from(customers);

    res.json({
      users: userCount.count,
      products: productCount.count,
      orders: orderCount.count,
      todayOrders: todayOrders.count,
      todayRevenue: todayRevenue.total,
      customers: customerCount.count,
    });
  });

  return httpServer;
}
