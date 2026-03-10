import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, numeric, timestamp, boolean, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const roleEnum = pgEnum("role", ["admin", "staff"]);
export const unitEnum = pgEnum("unit_type", ["KG", "UN"]);
export const categoryEnum = pgEnum("category_type", ["BUFFET", "DRINK", "DESSERT", "OTHER"]);
export const orderStatusEnum = pgEnum("order_status", ["OPEN", "READY_TO_PAY", "PIX_PENDING", "PAID", "CANCELLED"]);
export const paymentMethodEnum = pgEnum("payment_method", ["CASH", "CREDIT", "PIX"]);
export const stockMovementTypeEnum = pgEnum("stock_movement_type", ["IN", "OUT", "ADJUSTMENT"]);

export const ALL_MODULES = ["cashier", "scale", "inventory", "kitchen", "customers", "closing", "financeiro", "rh", "patrimonio"] as const;
export type AppModule = typeof ALL_MODULES[number];

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull().default(""),
  role: roleEnum("role").notNull().default("staff"),
  allowedModules: text("allowed_modules").array().notNull().default(sql`'{}'::text[]`),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: categoryEnum("type").notNull().default("OTHER"),
  description: text("description"),
  color: text("color").default("#6b7280"),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const suppliers = pgTable("suppliers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phone: text("phone"),
  email: text("email"),
  cnpj: text("cnpj"),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const products = pgTable("products", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  costPrice: numeric("cost_price", { precision: 10, scale: 2 }).default("0"),
  unit: unitEnum("unit").notNull().default("UN"),
  category: categoryEnum("category").notNull().default("OTHER"),
  categoryId: varchar("category_id"),
  supplierId: varchar("supplier_id"),
  active: boolean("active").notNull().default(true),
  stockQty: numeric("stock_qty", { precision: 10, scale: 3 }).notNull().default("0"),
  minStock: numeric("min_stock", { precision: 10, scale: 3 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orders = pgTable("orders", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerName: text("customer_name"),
  customerPhone: text("customer_phone"),
  customerId: varchar("customer_id"),
  status: orderStatusEnum("status").notNull().default("OPEN"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull().default("0"),
  stationId: text("station_id").notNull().default("cashier"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull(),
  productId: varchar("product_id").notNull(),
  name: text("name").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull(),
  method: paymentMethodEnum("method").notNull(),
  amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
  amountReceived: numeric("amount_received", { precision: 10, scale: 2 }),
  change: numeric("change", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const customers = pgTable("customers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  cpf: text("cpf").unique(),
  phone: text("phone").unique(),
  email: text("email"),
  password: text("password"),
  qrCode: text("qr_code").unique(),
  idDocumentUrl: text("id_document_url"),
  proofOfResidenceUrl: text("proof_of_residence_url"),
  hasCompletedProfile: boolean("has_completed_profile").notNull().default(false),
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const stockMovements = pgTable("stock_movements", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  productId: varchar("product_id").notNull(),
  type: stockMovementTypeEnum("type").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 3 }).notNull(),
  unitCost: numeric("unit_cost", { precision: 10, scale: 2 }),
  reason: text("reason"),
  userId: varchar("user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activityLogs = pgTable("activity_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: varchar("entity_id"),
  details: text("details"),
  userId: varchar("user_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const dishes = pgTable("dishes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const dailyMenus = pgTable("daily_menus", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  dishIds: text("dish_ids").array().notNull().default(sql`'{}'::text[]`),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const registrationTokens = pgTable("registration_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  used: boolean("used").notNull().default(false),
  usedBy: varchar("used_by"),
  createdBy: varchar("created_by").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  customerId: varchar("customer_id"),
  endpoint: text("endpoint").notNull(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const syncEvents = pgTable("sync_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  type: text("type").notNull(),
  payload: text("payload").notNull(),
  status: text("status").notNull().default("PENDING"),
  stationId: text("station_id"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  displayName: true,
  role: true,
  allowedModules: true,
});

export const insertProductSchema = createInsertSchema(products).pick({
  code: true,
  name: true,
  price: true,
  costPrice: true,
  unit: true,
  category: true,
  categoryId: true,
  supplierId: true,
  stockQty: true,
  minStock: true,
});

export const insertOrderSchema = createInsertSchema(orders).pick({
  customerName: true,
  customerPhone: true,
  customerId: true,
  stationId: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).pick({
  orderId: true,
  productId: true,
  name: true,
  quantity: true,
  unitPrice: true,
  subtotal: true,
});

export const insertPaymentSchema = createInsertSchema(payments).pick({
  orderId: true,
  method: true,
  amount: true,
  amountReceived: true,
  change: true,
});

export const insertCustomerSchema = createInsertSchema(customers).pick({
  name: true,
  cpf: true,
  phone: true,
  email: true,
  password: true,
  idDocumentUrl: true,
  proofOfResidenceUrl: true,
});

export const insertCategorySchema = createInsertSchema(categories).pick({
  name: true,
  type: true,
  description: true,
  color: true,
  sortOrder: true,
});

export const insertSupplierSchema = createInsertSchema(suppliers).pick({
  name: true,
  phone: true,
  email: true,
  cnpj: true,
  notes: true,
});

export const insertStockMovementSchema = createInsertSchema(stockMovements).pick({
  productId: true,
  type: true,
  quantity: true,
  unitCost: true,
  reason: true,
  userId: true,
});

export const insertDishSchema = createInsertSchema(dishes).pick({
  name: true,
  description: true,
  category: true,
});

export const insertDailyMenuSchema = createInsertSchema(dailyMenus).pick({
  date: true,
  dishIds: true,
  notes: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof products.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Category = typeof categories.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type Supplier = typeof suppliers.$inferSelect;
export type InsertStockMovement = z.infer<typeof insertStockMovementSchema>;
export type StockMovement = typeof stockMovements.$inferSelect;
export type InsertDish = z.infer<typeof insertDishSchema>;
export type Dish = typeof dishes.$inferSelect;
export type InsertDailyMenu = z.infer<typeof insertDailyMenuSchema>;
export type DailyMenu = typeof dailyMenus.$inferSelect;
export type ActivityLog = typeof activityLogs.$inferSelect;
export type RegistrationToken = typeof registrationTokens.$inferSelect;

export const financialEntries = pgTable("financial_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  description: text("description").notNull(),
  value: numeric("value", { precision: 10, scale: 2 }).notNull(),
  date: text("date").notNull(),
  paymentMethod: text("payment_method").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const lunchRevenue = pgTable("lunch_revenue", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull().unique(),
  lunchCount: integer("lunch_count").notNull(),
  totalValue: numeric("total_value", { precision: 10, scale: 2 }).notNull(),
  totalKg: numeric("total_kg", { precision: 10, scale: 3 }),
  marmitaCount: integer("marmita_count"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const thirteenthSalary = pgTable("thirteenth_salary", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeName: text("employee_name").notNull(),
  totalValue: numeric("total_value", { precision: 10, scale: 2 }).notNull(),
  amountPaid: numeric("amount_paid", { precision: 10, scale: 2 }).notNull().default("0"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const employeeVacations = pgTable("employee_vacations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  employeeName: text("employee_name").notNull(),
  hireDate: text("hire_date").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  soldValue: numeric("sold_value", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const assetCounts = pgTable("asset_counts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  itemName: text("item_name").notNull(),
  quantity: integer("quantity").notNull(),
  responsiblePerson: text("responsible_person").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertFinancialEntrySchema = createInsertSchema(financialEntries).omit({ id: true, createdAt: true });
export const insertLunchRevenueSchema = createInsertSchema(lunchRevenue).omit({ id: true, createdAt: true });
export const insertThirteenthSalarySchema = createInsertSchema(thirteenthSalary).omit({ id: true, createdAt: true });
export const insertEmployeeVacationSchema = createInsertSchema(employeeVacations).omit({ id: true, createdAt: true });
export const insertAssetCountSchema = createInsertSchema(assetCounts).omit({ id: true, createdAt: true });

export type InsertFinancialEntry = z.infer<typeof insertFinancialEntrySchema>;
export type FinancialEntry = typeof financialEntries.$inferSelect;
export type InsertLunchRevenue = z.infer<typeof insertLunchRevenueSchema>;
export type LunchRevenue = typeof lunchRevenue.$inferSelect;
export type InsertThirteenthSalary = z.infer<typeof insertThirteenthSalarySchema>;
export type ThirteenthSalary = typeof thirteenthSalary.$inferSelect;
export type InsertEmployeeVacation = z.infer<typeof insertEmployeeVacationSchema>;
export type EmployeeVacation = typeof employeeVacations.$inferSelect;
export type InsertAssetCount = z.infer<typeof insertAssetCountSchema>;
export type AssetCount = typeof assetCounts.$inferSelect;

export * from "./models/chat";
