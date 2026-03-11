import express from "express";
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { requireAuth, requireAdmin, requireModule, requireCustomerAuth } from "./auth";
import { db } from "./db";
import { sql, eq, gte } from "drizzle-orm";
import multer from "multer";
import path from "path";
import fs from "fs";
import {
  insertProductSchema, insertOrderSchema, insertOrderItemSchema,
  insertPaymentSchema, insertCustomerSchema, insertCategorySchema,
  insertStockMovementSchema, insertDishSchema, insertDailyMenuSchema,
  insertUserSchema, insertSupplierSchema,
  insertFinancialEntrySchema, insertLunchRevenueSchema, insertThirteenthSalarySchema,
  insertEmployeeVacationSchema, insertAssetCountSchema,
  users, products, orders, payments, customers, pushSubscriptions,
} from "@shared/schema";

const uploadsDir = path.resolve("uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname.replace(/\s/g, "_")}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|pdf|webp/;
    cb(null, allowed.test(path.extname(file.originalname).toLowerCase()));
  },
});

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/uploads/:filename", (req, res) => {
    const customerId = req.session?.customerId;
    const userId = req.session?.passport?.user;
    if (!customerId && !userId) {
      return res.status(401).json({ message: "Nao autorizado" });
    }
    const filePath = path.join(uploadsDir, path.basename(req.params.filename));
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ message: "Arquivo nao encontrado" });
    }
    res.sendFile(filePath);
  });

  app.use("/api", (req, res, next) => {
    if (req.path.startsWith("/auth/") || req.path.startsWith("/portal/") || req.path.startsWith("/stripe/webhook")) {
      return next();
    }
    requireAuth(req, res, next);
  });

  app.post("/api/portal/register", async (req, res) => {
    const { name, cpf, phone, email, token: tokenCode } = req.body;

    if (!tokenCode || typeof tokenCode !== "string") {
      return res.status(400).json({ message: "Contra-senha e obrigatoria para cadastro" });
    }
    const regToken = await storage.getRegistrationTokenByCode(tokenCode.trim().toUpperCase());
    if (!regToken) {
      return res.status(403).json({ message: "Contra-senha invalida" });
    }
    if (regToken.used) {
      return res.status(403).json({ message: "Esta contra-senha ja foi utilizada" });
    }
    if (new Date() > new Date(regToken.expiresAt)) {
      return res.status(403).json({ message: "Esta contra-senha expirou. Solicite uma nova." });
    }

    if (!name || typeof name !== "string" || name.trim().length < 2) {
      return res.status(400).json({ message: "Nome e obrigatorio (minimo 2 caracteres)" });
    }
    if (!phone && !cpf) {
      return res.status(400).json({ message: "Informe pelo menos celular ou CPF" });
    }

    const cleanPhone = phone?.replace(/\D/g, "") || null;
    const cleanCpf = cpf?.replace(/\D/g, "") || null;

    if (cleanPhone && (cleanPhone.length < 10 || cleanPhone.length > 11)) {
      return res.status(400).json({ message: "Celular deve ter 10 ou 11 digitos" });
    }
    if (cleanCpf && cleanCpf.length !== 11) {
      return res.status(400).json({ message: "CPF deve ter 11 digitos" });
    }

    if (cleanPhone) {
      const existing = await storage.getCustomerByPhone(cleanPhone);
      if (existing) return res.status(409).json({ message: "Celular ja cadastrado", alreadyRegistered: true, customerName: existing.name });
    }
    if (cleanCpf) {
      const existing = await storage.getCustomerByCpf(cleanCpf);
      if (existing) return res.status(409).json({ message: "CPF ja cadastrado", alreadyRegistered: true, customerName: existing.name });
    }

    const { password: rawPassword } = req.body;
    if (!rawPassword || typeof rawPassword !== "string" || rawPassword.length < 4) {
      return res.status(400).json({ message: "Senha e obrigatoria (minimo 4 caracteres)" });
    }
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const customer = await storage.createCustomer({
      name: name.trim(), phone: cleanPhone, cpf: cleanCpf,
      email: email?.trim() || null, password: hashedPassword,
    });
    await storage.markTokenUsed(regToken.id, customer.id);

    req.session.customerId = customer.id;
    res.status(201).json({ message: "Cadastro realizado com sucesso!", customer: { name: customer.name, id: customer.id } });
  });

  app.post("/api/portal/login", async (req, res) => {
    const { cpf, phone, password } = req.body;
    const cleanPhone = phone?.replace(/\D/g, "") || null;
    const cleanCpf = cpf?.replace(/\D/g, "") || null;

    if (!password) return res.status(400).json({ message: "Senha e obrigatoria" });
    if (!cleanPhone && !cleanCpf) return res.status(400).json({ message: "Informe celular ou CPF" });

    let customer = null;
    if (cleanCpf) customer = await storage.getCustomerByCpf(cleanCpf);
    if (!customer && cleanPhone) customer = await storage.getCustomerByPhone(cleanPhone);

    if (!customer) return res.status(404).json({ message: "Cadastro nao encontrado" });
    if (!customer.password) return res.status(400).json({ message: "Conta sem senha. Registre-se novamente." });
    if (!customer.active) return res.status(403).json({ message: "Conta desativada" });

    const bcrypt = await import("bcryptjs");
    const valid = await bcrypt.compare(password, customer.password);
    if (!valid) return res.status(401).json({ message: "Senha incorreta" });

    req.session.customerId = customer.id;
    const { password: _, ...safe } = customer;
    res.json(safe);
  });

  app.post("/api/portal/logout", (req, res) => {
    req.session.customerId = undefined;
    res.json({ message: "Logout realizado" });
  });

  app.get("/api/portal/me", requireCustomerAuth, async (req, res) => {
    const customer = await storage.getCustomer(req.session.customerId!);
    if (!customer) return res.status(404).json({ message: "Cliente nao encontrado" });
    const { password: _, ...safe } = customer;
    res.json(safe);
  });

  app.get("/api/portal/orders", requireCustomerAuth, async (req, res) => {
    const customerOrders = await storage.getOrdersByCustomer(req.session.customerId!);
    const ordersWithItems = await Promise.all(
      customerOrders.map(async o => {
        const items = await storage.getOrderItems(o.id);
        return { ...o, items };
      })
    );
    res.json(ordersWithItems);
  });

  app.post("/api/portal/upload", requireCustomerAuth, upload.fields([
    { name: "idDocument", maxCount: 1 },
    { name: "proofOfResidence", maxCount: 1 },
  ]), async (req, res) => {
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const customerId = req.session.customerId!;
    const updateData: any = {};

    if (files?.idDocument?.[0]) {
      updateData.idDocumentUrl = `/uploads/${files.idDocument[0].filename}`;
    }
    if (files?.proofOfResidence?.[0]) {
      updateData.proofOfResidenceUrl = `/uploads/${files.proofOfResidence[0].filename}`;
    }

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ message: "Nenhum arquivo enviado" });
    }

    const customer = await storage.getCustomer(customerId);
    const idDocUrl = updateData.idDocumentUrl || customer?.idDocumentUrl;
    const proofUrl = updateData.proofOfResidenceUrl || customer?.proofOfResidenceUrl;
    if (idDocUrl && proofUrl) {
      updateData.hasCompletedProfile = true;
    }

    const updated = await storage.updateCustomer(customerId, updateData);
    const { password: _, ...safe } = updated!;
    res.json(safe);
  });

  app.post("/api/portal/push/subscribe", requireCustomerAuth, async (req, res) => {
    const { endpoint, keys } = req.body;
    if (!endpoint || !keys?.p256dh || !keys?.auth) {
      return res.status(400).json({ message: "Dados de inscricao invalidos" });
    }
    await db.insert(pushSubscriptions).values({
      customerId: req.session.customerId!,
      endpoint,
      p256dh: keys.p256dh,
      auth: keys.auth,
    });
    res.json({ message: "Inscricao realizada" });
  });

  app.post("/api/portal/lookup", async (req, res) => {
    const { phone, cpf } = req.body;
    const cleanPhone = phone?.replace(/\D/g, "") || null;
    const cleanCpf = cpf?.replace(/\D/g, "") || null;

    if (!cleanPhone && !cleanCpf) {
      return res.status(400).json({ message: "Informe celular ou CPF para consultar" });
    }

    let customer = null;
    if (cleanPhone) customer = await storage.getCustomerByPhone(cleanPhone);
    if (!customer && cleanCpf) customer = await storage.getCustomerByCpf(cleanCpf);

    if (!customer) return res.status(404).json({ message: "Cadastro nao encontrado" });
    const maskPhone = customer.phone ? `****${customer.phone.slice(-4)}` : null;
    const maskCpf = customer.cpf ? `***.***. ${customer.cpf.slice(-5)}` : null;
    res.json({ name: customer.name, phone: maskPhone, cpf: maskCpf, registeredSince: customer.createdAt });
  });

  app.get("/api/products", async (_req, res) => {
    const prods = await storage.getProducts();
    res.json(prods);
  });

  app.post("/api/products", requireModule("inventory"), async (req, res) => {
    const parsed = insertProductSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    const product = await storage.createProduct(parsed.data);
    await storage.createActivityLog({ action: "CREATE", entity: "product", entityId: product.id, details: product.name });
    res.status(201).json(product);
  });

  app.patch("/api/products/:id", requireModule("inventory"), async (req, res) => {
    const product = await storage.updateProduct(req.params.id, req.body);
    if (!product) return res.status(404).json({ message: "Produto não encontrado" });
    await storage.createActivityLog({ action: "UPDATE", entity: "product", entityId: product.id, details: product.name });
    res.json(product);
  });

  app.delete("/api/products/:id", requireModule("inventory"), async (req, res) => {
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

    const phone = parsed.data.phone?.replace(/\D/g, "") || null;
    const cpf = parsed.data.cpf?.replace(/\D/g, "") || null;

    if (phone) {
      const existing = await storage.getCustomerByPhone(phone);
      if (existing) return res.status(409).json({ message: `Celular ja cadastrado para: ${existing.name}`, existingCustomer: existing });
    }
    if (cpf) {
      const existing = await storage.getCustomerByCpf(cpf);
      if (existing) return res.status(409).json({ message: `CPF ja cadastrado para: ${existing.name}`, existingCustomer: existing });
    }

    const customer = await storage.createCustomer({ ...parsed.data, phone, cpf });
    res.status(201).json(customer);
  });

  app.patch("/api/customers/:id", requireModule("customers"), async (req, res) => {
    const { name, phone, email, cpf, active } = req.body;
    const updateData: any = {};
    if (name !== undefined) updateData.name = name;
    if (email !== undefined) updateData.email = email;
    if (active !== undefined) updateData.active = !!active;

    const cleanPhone = phone !== undefined ? (phone?.replace(/\D/g, "") || null) : undefined;
    const cleanCpf = cpf !== undefined ? (cpf?.replace(/\D/g, "") || null) : undefined;

    if (cleanPhone !== undefined) {
      if (cleanPhone && (cleanPhone.length < 10 || cleanPhone.length > 11)) {
        return res.status(400).json({ message: "Celular deve ter 10 ou 11 digitos" });
      }
      if (cleanPhone) {
        const existing = await storage.getCustomerByPhone(cleanPhone);
        if (existing && existing.id !== req.params.id) return res.status(409).json({ message: `Celular ja cadastrado para: ${existing.name}` });
      }
      updateData.phone = cleanPhone;
    }
    if (cleanCpf !== undefined) {
      if (cleanCpf && cleanCpf.length !== 11) {
        return res.status(400).json({ message: "CPF deve ter 11 digitos" });
      }
      if (cleanCpf) {
        const existing = await storage.getCustomerByCpf(cleanCpf);
        if (existing && existing.id !== req.params.id) return res.status(409).json({ message: `CPF ja cadastrado para: ${existing.name}` });
      }
      updateData.cpf = cleanCpf;
    }

    const customer = await storage.updateCustomer(req.params.id, updateData);
    if (!customer) return res.status(404).json({ message: "Cliente nao encontrado" });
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

  app.get("/api/registration-tokens", requireAdmin, async (_req, res) => {
    const tokens = await storage.getRegistrationTokens();
    res.json(tokens);
  });

  app.post("/api/registration-tokens", requireAdmin, async (req, res) => {
    const { expiresInMinutes } = req.body;
    const minutes = parseInt(expiresInMinutes) || 60;
    if (minutes < 5 || minutes > 43200) {
      return res.status(400).json({ message: "Tempo de expiracao deve ser entre 5 minutos e 30 dias" });
    }

    const crypto = await import("crypto");
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const randomBytes = crypto.randomBytes(6);
    let code = "";
    for (let i = 0; i < 6; i++) code += chars[randomBytes[i] % chars.length];

    const expiresAt = new Date(Date.now() + minutes * 60 * 1000);
    const token = await storage.createRegistrationToken({ code, expiresAt, createdBy: (req.user as any)?.id });

    await storage.createActivityLog({
      action: "CREATE_TOKEN",
      entity: "registration_token",
      entityId: token.id,
      details: `Gerou contra-senha ${code} (expira em ${minutes} min)`,
      userId: (req.user as any)?.id,
    });

    res.status(201).json(token);
  });

  app.delete("/api/registration-tokens/:id", requireAdmin, async (req, res) => {
    await storage.deleteRegistrationToken(req.params.id);
    await storage.createActivityLog({
      action: "DELETE_TOKEN",
      entity: "registration_token",
      entityId: req.params.id,
      details: "Removeu contra-senha",
      userId: (req.user as any)?.id,
    });
    res.status(204).send();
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

  app.get("/api/kitchen/buffet-price", requireModule("kitchen"), (_req, res) => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const isPremiumDay = [3, 5, 6].includes(dayOfWeek);
    const dayNames = ["Domingo", "Segunda", "Terca", "Quarta", "Quinta", "Sexta", "Sabado"];
    res.json({
      pricePerKg: isPremiumDay ? "59.90" : "57.90",
      dayOfWeek: dayNames[dayOfWeek],
      isPremiumDay,
    });
  });

  app.post("/api/kitchen/ai-suggestions", requireModule("kitchen"), async (req, res) => {
    try {
      const allProducts = await storage.getProducts();
      const availableIngredients = allProducts
        .filter(p => p.active && parseFloat(p.stockQty as string) > 0)
        .map(p => `${p.name} (${parseFloat(p.stockQty as string).toFixed(1)} ${p.unit})`)
        .join(", ");

      const targetDate = req.body.date ? new Date(req.body.date) : new Date();
      const dayOfWeek = targetDate.getDay();
      const isPremiumDay = [3, 5, 6].includes(dayOfWeek);
      const pricePerKg = isPremiumDay ? "59.90" : "57.90";
      const dayNames = ["Domingo", "Segunda-feira", "Terca-feira", "Quarta-feira", "Quinta-feira", "Sexta-feira", "Sabado"];
      const dayName = dayNames[dayOfWeek];

      if (!availableIngredients) {
        return res.json({ suggestions: "Nenhum ingrediente em estoque para sugerir pratos.", pricePerKg, dayOfWeek: dayName, isPremiumDay });
      }

      const allMenus = await storage.getDailyMenus();
      const recentMenus = allMenus.slice(0, 7);
      const allDishes = await storage.getDishes();
      const recentDishNames: string[] = [];
      for (const menu of recentMenus) {
        for (const dishId of (menu.dishIds || [])) {
          const dish = allDishes.find(d => d.id === dishId);
          if (dish) recentDishNames.push(dish.name);
        }
      }
      const recentDishesStr = recentDishNames.length > 0
        ? `Pratos servidos nos ultimos 7 dias (EVITAR repeticao): ${recentDishNames.join(", ")}.`
        : "";

      const premiumInstruction = isPremiumDay
        ? `Hoje e ${dayName}, um dia PREMIUM (preco R$ ${pricePerKg}/kg). Sugira pratos mais elaborados e com ingredientes mais nobres/caros para justificar o preco maior.`
        : `Hoje e ${dayName}, dia normal (preco R$ ${pricePerKg}/kg). Sugira pratos com bom custo-beneficio.`;

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY || "",
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || undefined,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Voce e um chef consultor de restaurante brasileiro self-service (buffet por quilo). Responda em portugues do Brasil. Formate a resposta com secoes claras usando titulos em negrito.`
          },
          {
            role: "user",
            content: `${premiumInstruction}

${recentDishesStr}

Ingredientes disponiveis no estoque: ${availableIngredients}

Sugira o cardapio do dia organizado em 3 secoes:

**CARDAPIO PRINCIPAL** (3-5 pratos principais do buffet)
Para cada prato: nome, descricao curta, ingredientes usados.

**CARDAPIO BALANCEADO** (2-3 opcoes low-carb e high-protein para publico fitness/Monjaro/Ozempic)
Para cada opcao: nome, descricao, macros aproximados (proteina, carbs, gordura).

**SOBREMESA/ACOMPANHAMENTO** (1-2 sugestoes)
Sugestoes rapidas de sobremesa ou acompanhamento.`
          },
        ],
        max_completion_tokens: 800,
      });

      res.json({
        suggestions: completion.choices[0]?.message?.content || "Sem sugestoes",
        pricePerKg,
        dayOfWeek: dayName,
        isPremiumDay,
      });
    } catch (err: any) {
      res.json({ suggestions: `Erro ao gerar sugestoes: ${err.message}. Verifique a configuracao da API.` });
    }
  });

  app.post("/api/inventory/ai-analysis", requireModule("inventory"), async (req, res) => {
    try {
      const today = new Date().toISOString().split("T")[0];
      const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000).toISOString().split("T")[0];
      const report = await storage.getInventoryReport(thirtyDaysAgo, today);

      const dataContext = `CMV: ${report.cmv.cmvPercent}% (Custo: R$${report.cmv.totalCost}, Receita: R$${report.cmv.totalRevenue}). ` +
        `Produtos com estoque baixo: ${report.lowStock.map(l => `${l.productName} (${l.stockQty}/${l.minStock})`).join(", ") || "nenhum"}. ` +
        `Posicao de estoque: ${report.stockPosition.slice(0, 10).map(s => `${s.productName}: ${s.stockQty} ${s.unit} (R$${s.totalValue})`).join(", ")}.`;

      const OpenAI = (await import("openai")).default;
      const openai = new OpenAI({
        apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY || "",
        baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || undefined,
      });

      const completion = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          { role: "system", content: "Voce e um consultor financeiro de restaurante brasileiro. Analise dados de CMV e inventario. Responda em portugues do Brasil com insights acionaveis." },
          { role: "user", content: `Analise estes dados de inventario e CMV do restaurante e forneca insights:\n${dataContext}` },
        ],
        max_completion_tokens: 600,
      });

      res.json({ analysis: completion.choices[0]?.message?.content || "Sem analise disponivel" });
    } catch (err: any) {
      res.json({ analysis: `Erro na analise: ${err.message}` });
    }
  });

  app.post("/api/admin/instagram/simulate", requireAdmin, async (_req, res) => {
    try {
      const webpush = await import("web-push");
      const vapidPublic = process.env.VAPID_PUBLIC_KEY;
      const vapidPrivate = process.env.VAPID_PRIVATE_KEY;

      if (!vapidPublic || !vapidPrivate) {
        return res.json({
          message: "Post simulado! Notificacoes nao enviadas (VAPID keys nao configuradas).",
          simulated: true,
          subscriberCount: 0,
        });
      }

      webpush.setVapidDetails("mailto:admin@restaurantos.com", vapidPublic, vapidPrivate);

      const subs = await db.select().from(pushSubscriptions);
      let sent = 0;
      for (const sub of subs) {
        try {
          await webpush.sendNotification(
            { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
            JSON.stringify({ title: "Novo Cardapio!", body: "Cardapio postado! Confira o cardapio de hoje.", icon: "/icon-192.png" })
          );
          sent++;
        } catch { /* subscription expired */ }
      }

      res.json({ message: `Post simulado! ${sent} notificacoes enviadas.`, simulated: true, subscriberCount: sent });
    } catch (err: any) {
      res.json({ message: `Simulacao concluida com erros: ${err.message}`, simulated: true });
    }
  });

  app.get("/api/portal/vapid-key", (_req, res) => {
    res.json({ key: process.env.VAPID_PUBLIC_KEY || "" });
  });

  app.get("/api/financial-entries", requireModule("financeiro"), async (_req, res) => {
    res.json(await storage.getFinancialEntries());
  });
  app.post("/api/financial-entries", requireModule("financeiro"), async (req, res) => {
    const parsed = insertFinancialEntrySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    res.json(await storage.createFinancialEntry(parsed.data));
  });
  app.patch("/api/financial-entries/:id", requireModule("financeiro"), async (req, res) => {
    const updated = await storage.updateFinancialEntry(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Lancamento nao encontrado" });
    res.json(updated);
  });
  app.delete("/api/financial-entries/:id", requireModule("financeiro"), async (req, res) => {
    await storage.deleteFinancialEntry(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/lunch-revenue", requireModule("financeiro"), async (_req, res) => {
    res.json(await storage.getLunchRevenues());
  });
  app.post("/api/lunch-revenue", requireModule("financeiro"), async (req, res) => {
    const parsed = insertLunchRevenueSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    res.json(await storage.createLunchRevenue(parsed.data));
  });
  app.patch("/api/lunch-revenue/:id", requireModule("financeiro"), async (req, res) => {
    const updated = await storage.updateLunchRevenue(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Registro nao encontrado" });
    res.json(updated);
  });
  app.delete("/api/lunch-revenue/:id", requireModule("financeiro"), async (req, res) => {
    await storage.deleteLunchRevenue(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/thirteenth-salary", requireModule("financeiro"), async (_req, res) => {
    res.json(await storage.getThirteenthSalaries());
  });
  app.post("/api/thirteenth-salary", requireModule("financeiro"), async (req, res) => {
    const parsed = insertThirteenthSalarySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    res.json(await storage.createThirteenthSalary(parsed.data));
  });
  app.patch("/api/thirteenth-salary/:id", requireModule("financeiro"), async (req, res) => {
    const updated = await storage.updateThirteenthSalary(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Registro nao encontrado" });
    res.json(updated);
  });
  app.delete("/api/thirteenth-salary/:id", requireModule("financeiro"), async (req, res) => {
    await storage.deleteThirteenthSalary(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/employee-vacations", requireModule("rh"), async (_req, res) => {
    res.json(await storage.getEmployeeVacations());
  });
  app.post("/api/employee-vacations", requireModule("rh"), async (req, res) => {
    const parsed = insertEmployeeVacationSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    res.json(await storage.createEmployeeVacation(parsed.data));
  });
  app.patch("/api/employee-vacations/:id", requireModule("rh"), async (req, res) => {
    const updated = await storage.updateEmployeeVacation(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Registro nao encontrado" });
    res.json(updated);
  });
  app.delete("/api/employee-vacations/:id", requireModule("rh"), async (req, res) => {
    await storage.deleteEmployeeVacation(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/asset-counts", requireModule("patrimonio"), async (_req, res) => {
    res.json(await storage.getAssetCounts());
  });
  app.post("/api/asset-counts", requireModule("patrimonio"), async (req, res) => {
    const parsed = insertAssetCountSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: parsed.error.message });
    res.json(await storage.createAssetCount(parsed.data));
  });
  app.patch("/api/asset-counts/:id", requireModule("patrimonio"), async (req, res) => {
    const updated = await storage.updateAssetCount(req.params.id, req.body);
    if (!updated) return res.status(404).json({ message: "Registro nao encontrado" });
    res.json(updated);
  });
  app.delete("/api/asset-counts/:id", requireModule("patrimonio"), async (req, res) => {
    await storage.deleteAssetCount(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/portal/subscription", requireCustomerAuth, async (req, res) => {
    const customer = await storage.getCustomer(req.session.customerId!);
    if (!customer) return res.status(404).json({ message: "Cliente nao encontrado" });
    res.json({
      stripeSubscriptionId: customer.stripeSubscriptionId || null,
      subscriptionStatus: customer.subscriptionStatus || null,
      stripeCustomerId: customer.stripeCustomerId || null,
    });
  });

  app.post("/api/portal/subscription/checkout", requireCustomerAuth, async (req, res) => {
    try {
      const Stripe = (await import("stripe")).default;
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeKey) return res.status(503).json({ message: "Stripe nao configurado" });
      const stripe = new Stripe(stripeKey);

      const customer = await storage.getCustomer(req.session.customerId!);
      if (!customer) return res.status(404).json({ message: "Cliente nao encontrado" });

      let stripeCustomerId = customer.stripeCustomerId;
      if (!stripeCustomerId) {
        const stripeCustomer = await stripe.customers.create({
          name: customer.name,
          email: customer.email || undefined,
          metadata: { restaurantos_id: customer.id },
        });
        stripeCustomerId = stripeCustomer.id;
        await storage.updateCustomer(customer.id, { stripeCustomerId } as any);
      }

      const { priceId } = req.body;
      if (!priceId) return res.status(400).json({ message: "priceId obrigatorio" });

      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        mode: "subscription",
        payment_method_types: ["card"],
        line_items: [{ price: priceId, quantity: 1 }],
        success_url: `${req.protocol}://${req.get("host")}/app?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.protocol}://${req.get("host")}/app`,
      });

      res.json({ url: session.url });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/portal/subscription/cancel", requireCustomerAuth, async (req, res) => {
    try {
      const Stripe = (await import("stripe")).default;
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeKey) return res.status(503).json({ message: "Stripe nao configurado" });
      const stripe = new Stripe(stripeKey);

      const customer = await storage.getCustomer(req.session.customerId!);
      if (!customer?.stripeSubscriptionId) return res.status(400).json({ message: "Nenhuma assinatura ativa" });

      await stripe.subscriptions.cancel(customer.stripeSubscriptionId);
      await storage.updateCustomer(customer.id, { stripeSubscriptionId: null, subscriptionStatus: "canceled" } as any);
      res.json({ message: "Assinatura cancelada" });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  });

  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), async (req, res) => {
    try {
      const Stripe = (await import("stripe")).default;
      const stripeKey = process.env.STRIPE_SECRET_KEY;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!stripeKey) return res.status(503).send("Stripe not configured");
      const stripe = new Stripe(stripeKey);

      let event: any;
      if (webhookSecret) {
        const sig = req.headers["stripe-signature"] as string;
        event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);
      } else {
        try {
          event = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
        } catch {
          return res.status(400).json({ message: "Payload JSON inválido" });
        }
      }

      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object;
          if (session.subscription && session.customer) {
            const match = await storage.getCustomerByStripeId(session.customer);
            if (match) {
              await storage.updateCustomer(match.id, {
                stripeSubscriptionId: session.subscription,
                subscriptionStatus: "active",
              } as any);
            }
          }
          break;
        }
        case "invoice.paid": {
          const invoice = event.data.object;
          if (invoice.subscription) {
            const match = await storage.getCustomerBySubscriptionId(invoice.subscription);
            if (match) {
              await storage.updateCustomer(match.id, { subscriptionStatus: "active" } as any);
            }
          }
          break;
        }
        case "customer.subscription.deleted": {
          const sub = event.data.object;
          const match = await storage.getCustomerBySubscriptionId(sub.id);
          if (match) {
            await storage.updateCustomer(match.id, {
              stripeSubscriptionId: null,
              subscriptionStatus: "canceled",
            } as any);
          }
          break;
        }
      }
      res.json({ received: true });
    } catch (err: any) {
      res.status(400).json({ message: err.message });
    }
  });

  return httpServer;
}
