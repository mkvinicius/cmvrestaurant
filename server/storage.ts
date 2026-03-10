import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { db } from "./db";
import {
  users, products, orders, orderItems, payments, customers,
  categories, stockMovements, activityLogs, dishes, dailyMenus, syncEvents, suppliers,
  registrationTokens, financialEntries, lunchRevenue, thirteenthSalary, employeeVacations, assetCounts,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type Payment, type InsertPayment,
  type Customer, type InsertCustomer,
  type Category, type InsertCategory,
  type Supplier, type InsertSupplier,
  type StockMovement, type InsertStockMovement,
  type Dish, type InsertDish,
  type DailyMenu, type InsertDailyMenu,
  type ActivityLog,
  type RegistrationToken,
  type FinancialEntry, type InsertFinancialEntry,
  type LunchRevenue, type InsertLunchRevenue,
  type ThirteenthSalary, type InsertThirteenthSalary,
  type EmployeeVacation, type InsertEmployeeVacation,
  type AssetCount, type InsertAssetCount,
} from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsers(): Promise<User[]>;
  updateUser(id: string, data: Partial<InsertUser & { active: boolean }>): Promise<User | undefined>;

  getProducts(): Promise<Product[]>;
  getProduct(id: string): Promise<Product | undefined>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: string, product: Partial<InsertProduct & { active: boolean }>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<void>;

  getOrders(): Promise<Order[]>;
  getOrdersByCustomer(customerId: string): Promise<Order[]>;
  getActiveOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: string, data: Partial<Order>): Promise<Order | undefined>;

  getOrderItems(orderId: string): Promise<OrderItem[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;

  createPayment(payment: InsertPayment): Promise<Payment>;
  getPaymentsByOrder(orderId: string): Promise<Payment[]>;
  getPaymentsByDateRange(start: Date, end: Date): Promise<Payment[]>;

  getCustomers(): Promise<Customer[]>;
  getCustomer(id: string): Promise<Customer | undefined>;
  getCustomerByPhone(phone: string): Promise<Customer | undefined>;
  getCustomerByCpf(cpf: string): Promise<Customer | undefined>;
  getCustomerByStripeId(stripeCustomerId: string): Promise<Customer | undefined>;
  getCustomerBySubscriptionId(subscriptionId: string): Promise<Customer | undefined>;
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined>;

  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, data: Partial<InsertCategory & { active: boolean }>): Promise<Category | undefined>;
  deleteCategory(id: string): Promise<void>;

  getSuppliers(): Promise<Supplier[]>;
  getSupplier(id: string): Promise<Supplier | undefined>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: string, data: Partial<InsertSupplier & { active: boolean }>): Promise<Supplier | undefined>;

  getStockMovements(productId?: string): Promise<StockMovement[]>;
  getStockMovementsByDateRange(start: Date, end: Date, productId?: string): Promise<StockMovement[]>;
  createStockMovement(movement: InsertStockMovement): Promise<StockMovement>;

  createActivityLog(log: { action: string; entity: string; entityId?: string; details?: string; userId?: string }): Promise<ActivityLog>;
  getActivityLogs(limit?: number): Promise<ActivityLog[]>;

  getDishes(): Promise<Dish[]>;
  getDish(id: string): Promise<Dish | undefined>;
  createDish(dish: InsertDish): Promise<Dish>;
  updateDish(id: string, data: Partial<InsertDish>): Promise<Dish | undefined>;
  deleteDish(id: string): Promise<void>;

  getDailyMenus(): Promise<DailyMenu[]>;
  getDailyMenuByDate(date: string): Promise<DailyMenu | undefined>;
  createDailyMenu(menu: InsertDailyMenu): Promise<DailyMenu>;
  updateDailyMenu(id: string, data: Partial<InsertDailyMenu>): Promise<DailyMenu | undefined>;

  getRegistrationTokens(): Promise<RegistrationToken[]>;
  getRegistrationTokenByCode(code: string): Promise<RegistrationToken | undefined>;
  createRegistrationToken(token: { code: string; expiresAt: Date; createdBy: string }): Promise<RegistrationToken>;
  markTokenUsed(id: string, usedBy: string): Promise<void>;
  deleteRegistrationToken(id: string): Promise<void>;

  getFinancialEntries(): Promise<FinancialEntry[]>;
  createFinancialEntry(entry: InsertFinancialEntry): Promise<FinancialEntry>;
  updateFinancialEntry(id: string, data: Partial<InsertFinancialEntry>): Promise<FinancialEntry | undefined>;
  deleteFinancialEntry(id: string): Promise<void>;

  getLunchRevenues(): Promise<LunchRevenue[]>;
  createLunchRevenue(entry: InsertLunchRevenue): Promise<LunchRevenue>;
  updateLunchRevenue(id: string, data: Partial<InsertLunchRevenue>): Promise<LunchRevenue | undefined>;
  deleteLunchRevenue(id: string): Promise<void>;

  getThirteenthSalaries(): Promise<ThirteenthSalary[]>;
  createThirteenthSalary(entry: InsertThirteenthSalary): Promise<ThirteenthSalary>;
  updateThirteenthSalary(id: string, data: Partial<InsertThirteenthSalary>): Promise<ThirteenthSalary | undefined>;
  deleteThirteenthSalary(id: string): Promise<void>;

  getEmployeeVacations(): Promise<EmployeeVacation[]>;
  createEmployeeVacation(entry: InsertEmployeeVacation): Promise<EmployeeVacation>;
  updateEmployeeVacation(id: string, data: Partial<InsertEmployeeVacation>): Promise<EmployeeVacation | undefined>;
  deleteEmployeeVacation(id: string): Promise<void>;

  getAssetCounts(): Promise<AssetCount[]>;
  createAssetCount(entry: InsertAssetCount): Promise<AssetCount>;
  updateAssetCount(id: string, data: Partial<InsertAssetCount>): Promise<AssetCount | undefined>;
  deleteAssetCount(id: string): Promise<void>;

  getDailySalesSummary(date: string): Promise<{ method: string; total: string; count: number }[]>;

  getInventoryReport(startDate: string, endDate: string): Promise<{
    cmv: { totalCost: string; totalRevenue: string; cmvPercent: string };
    stockPosition: { productId: string; productName: string; code: string; stockQty: string; costPrice: string; totalValue: string; minStock: string; unit: string }[];
    lowStock: { productId: string; productName: string; code: string; stockQty: string; minStock: string; deficit: string; unit: string }[];
    movementSummary: { type: string; totalQty: string; count: number }[];
  }>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async updateUser(id: string, data: Partial<InsertUser & { active: boolean }>): Promise<User | undefined> {
    const [updated] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return updated;
  }

  async getProducts(): Promise<Product[]> {
    return db.select().from(products).orderBy(products.category, products.name);
  }

  async getProduct(id: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product;
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [created] = await db.insert(products).values(product).returning();
    return created;
  }

  async updateProduct(id: string, data: Partial<InsertProduct & { active: boolean }>): Promise<Product | undefined> {
    const [updated] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.update(products).set({ active: false }).where(eq(products.id, id));
  }

  async getOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrdersByCustomer(customerId: string): Promise<Order[]> {
    return db.select().from(orders)
      .where(and(eq(orders.customerId, customerId), eq(orders.status, "PAID")))
      .orderBy(desc(orders.createdAt))
      .limit(50);
  }

  async getActiveOrders(): Promise<Order[]> {
    return db.select().from(orders)
      .where(
        and(
          sql`${orders.status} != 'PAID'`,
          sql`${orders.status} != 'CANCELLED'`
        )
      )
      .orderBy(desc(orders.updatedAt));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [created] = await db.insert(orders).values(order).returning();
    return created;
  }

  async updateOrder(id: string, data: Partial<Order>): Promise<Order | undefined> {
    const [updated] = await db.update(orders)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(orders.id, id))
      .returning();
    return updated;
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    const [created] = await db.insert(orderItems).values(item).returning();
    return created;
  }

  async createPayment(payment: InsertPayment): Promise<Payment> {
    const [created] = await db.insert(payments).values(payment).returning();
    return created;
  }

  async getPaymentsByOrder(orderId: string): Promise<Payment[]> {
    return db.select().from(payments).where(eq(payments.orderId, orderId));
  }

  async getPaymentsByDateRange(start: Date, end: Date): Promise<Payment[]> {
    return db.select().from(payments)
      .where(and(gte(payments.createdAt, start), lte(payments.createdAt, end)));
  }

  async getCustomers(): Promise<Customer[]> {
    return db.select().from(customers).orderBy(customers.name);
  }

  async getCustomer(id: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.id, id));
    return customer;
  }

  async getCustomerByPhone(phone: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.phone, phone));
    return customer;
  }

  async getCustomerByCpf(cpf: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.cpf, cpf));
    return customer;
  }

  async getCustomerByStripeId(stripeCustomerId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.stripeCustomerId, stripeCustomerId));
    return customer;
  }

  async getCustomerBySubscriptionId(subscriptionId: string): Promise<Customer | undefined> {
    const [customer] = await db.select().from(customers).where(eq(customers.stripeSubscriptionId, subscriptionId));
    return customer;
  }

  async createCustomer(customer: InsertCustomer): Promise<Customer> {
    const [created] = await db.insert(customers).values(customer).returning();
    return created;
  }

  async updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined> {
    const [updated] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    return updated;
  }

  async getCategories(): Promise<Category[]> {
    return db.select().from(categories).orderBy(categories.sortOrder);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [created] = await db.insert(categories).values(category).returning();
    return created;
  }

  async updateCategory(id: string, data: Partial<InsertCategory & { active: boolean }>): Promise<Category | undefined> {
    const [updated] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return updated;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.update(categories).set({ active: false }).where(eq(categories.id, id));
  }

  async getSuppliers(): Promise<Supplier[]> {
    return db.select().from(suppliers).orderBy(suppliers.name);
  }

  async getSupplier(id: string): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier;
  }

  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const [created] = await db.insert(suppliers).values(supplier).returning();
    return created;
  }

  async updateSupplier(id: string, data: Partial<InsertSupplier & { active: boolean }>): Promise<Supplier | undefined> {
    const [updated] = await db.update(suppliers).set(data).where(eq(suppliers.id, id)).returning();
    return updated;
  }

  async getStockMovements(productId?: string): Promise<StockMovement[]> {
    if (productId) {
      return db.select().from(stockMovements)
        .where(eq(stockMovements.productId, productId))
        .orderBy(desc(stockMovements.createdAt));
    }
    return db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt)).limit(200);
  }

  async getStockMovementsByDateRange(start: Date, end: Date, productId?: string): Promise<StockMovement[]> {
    const conditions = [gte(stockMovements.createdAt, start), lte(stockMovements.createdAt, end)];
    if (productId) conditions.push(eq(stockMovements.productId, productId));
    return db.select().from(stockMovements)
      .where(and(...conditions))
      .orderBy(desc(stockMovements.createdAt));
  }

  async createStockMovement(movement: InsertStockMovement): Promise<StockMovement> {
    const [created] = await db.insert(stockMovements).values(movement).returning();
    const product = await this.getProduct(movement.productId);
    if (product) {
      const currentQty = parseFloat(product.stockQty as string) || 0;
      const movementQty = parseFloat(movement.quantity as string) || 0;
      const newQty = movement.type === 'IN'
        ? currentQty + movementQty
        : movement.type === 'OUT'
          ? currentQty - movementQty
          : movementQty;
      await this.updateProduct(movement.productId, { stockQty: newQty.toString() });
    }
    return created;
  }

  async createActivityLog(log: { action: string; entity: string; entityId?: string; details?: string; userId?: string }): Promise<ActivityLog> {
    const [created] = await db.insert(activityLogs).values(log).returning();
    return created;
  }

  async getActivityLogs(limit = 100): Promise<ActivityLog[]> {
    return db.select().from(activityLogs).orderBy(desc(activityLogs.createdAt)).limit(limit);
  }

  async getDishes(): Promise<Dish[]> {
    return db.select().from(dishes).orderBy(dishes.name);
  }

  async getDish(id: string): Promise<Dish | undefined> {
    const [dish] = await db.select().from(dishes).where(eq(dishes.id, id));
    return dish;
  }

  async createDish(dish: InsertDish): Promise<Dish> {
    const [created] = await db.insert(dishes).values(dish).returning();
    return created;
  }

  async updateDish(id: string, data: Partial<InsertDish>): Promise<Dish | undefined> {
    const [updated] = await db.update(dishes).set(data).where(eq(dishes.id, id)).returning();
    return updated;
  }

  async deleteDish(id: string): Promise<void> {
    await db.update(dishes).set({ active: false }).where(eq(dishes.id, id));
  }

  async getDailyMenus(): Promise<DailyMenu[]> {
    return db.select().from(dailyMenus).orderBy(desc(dailyMenus.date));
  }

  async getDailyMenuByDate(date: string): Promise<DailyMenu | undefined> {
    const [menu] = await db.select().from(dailyMenus).where(eq(dailyMenus.date, date));
    return menu;
  }

  async createDailyMenu(menu: InsertDailyMenu): Promise<DailyMenu> {
    const [created] = await db.insert(dailyMenus).values(menu).returning();
    return created;
  }

  async updateDailyMenu(id: string, data: Partial<InsertDailyMenu>): Promise<DailyMenu | undefined> {
    const [updated] = await db.update(dailyMenus).set(data).where(eq(dailyMenus.id, id)).returning();
    return updated;
  }

  async getDailySalesSummary(date: string): Promise<{ method: string; total: string; count: number }[]> {
    const startOfDay = new Date(date + "T00:00:00");
    const endOfDay = new Date(date + "T23:59:59");
    const result = await db.select({
      method: payments.method,
      total: sql<string>`COALESCE(SUM(${payments.amount}::numeric), 0)::text`,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(payments)
    .where(and(gte(payments.createdAt, startOfDay), lte(payments.createdAt, endOfDay)))
    .groupBy(payments.method);
    return result;
  }

  async getInventoryReport(startDate: string, endDate: string) {
    const start = new Date(startDate + "T00:00:00");
    const end = new Date(endDate + "T23:59:59");

    const [cmvResult] = await db.select({
      totalCost: sql<string>`COALESCE(SUM(
        CASE WHEN ${stockMovements.type} = 'OUT' THEN ${stockMovements.quantity}::numeric * COALESCE(${products.costPrice}::numeric, 0) ELSE 0 END
      ), 0)::text`,
    })
    .from(stockMovements)
    .innerJoin(products, eq(stockMovements.productId, products.id))
    .where(and(gte(stockMovements.createdAt, start), lte(stockMovements.createdAt, end)));

    const [revenueResult] = await db.select({
      totalRevenue: sql<string>`COALESCE(SUM(${payments.amount}::numeric), 0)::text`,
    })
    .from(payments)
    .where(and(gte(payments.createdAt, start), lte(payments.createdAt, end)));

    const totalCost = parseFloat(cmvResult?.totalCost || "0");
    const totalRevenue = parseFloat(revenueResult?.totalRevenue || "0");
    const cmvPercent = totalRevenue > 0 ? ((totalCost / totalRevenue) * 100).toFixed(1) : "0";

    const allProducts = await this.getProducts();
    const stockPosition = allProducts
      .filter(p => p.active)
      .map(p => ({
        productId: p.id,
        productName: p.name,
        code: p.code,
        stockQty: p.stockQty as string,
        costPrice: (p.costPrice || "0") as string,
        totalValue: (parseFloat(p.stockQty as string) * parseFloat((p.costPrice || "0") as string)).toFixed(2),
        minStock: p.minStock as string,
        unit: p.unit,
      }));

    const lowStock = allProducts
      .filter(p => p.active && parseFloat(p.stockQty as string) < parseFloat(p.minStock as string) && parseFloat(p.minStock as string) > 0)
      .map(p => ({
        productId: p.id,
        productName: p.name,
        code: p.code,
        stockQty: p.stockQty as string,
        minStock: p.minStock as string,
        deficit: (parseFloat(p.minStock as string) - parseFloat(p.stockQty as string)).toFixed(3),
        unit: p.unit,
      }));

    const movementSummary = await db.select({
      type: stockMovements.type,
      totalQty: sql<string>`COALESCE(SUM(${stockMovements.quantity}::numeric), 0)::text`,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(stockMovements)
    .where(and(gte(stockMovements.createdAt, start), lte(stockMovements.createdAt, end)))
    .groupBy(stockMovements.type);

    return {
      cmv: { totalCost: totalCost.toFixed(2), totalRevenue: totalRevenue.toFixed(2), cmvPercent },
      stockPosition,
      lowStock,
      movementSummary,
    };
  }

  async getRegistrationTokens(): Promise<RegistrationToken[]> {
    return db.select().from(registrationTokens).orderBy(desc(registrationTokens.createdAt));
  }

  async getRegistrationTokenByCode(code: string): Promise<RegistrationToken | undefined> {
    const [token] = await db.select().from(registrationTokens).where(eq(registrationTokens.code, code));
    return token;
  }

  async createRegistrationToken(token: { code: string; expiresAt: Date; createdBy: string }): Promise<RegistrationToken> {
    const [created] = await db.insert(registrationTokens).values(token).returning();
    return created;
  }

  async markTokenUsed(id: string, usedBy: string): Promise<void> {
    await db.update(registrationTokens).set({ used: true, usedBy }).where(eq(registrationTokens.id, id));
  }

  async deleteRegistrationToken(id: string): Promise<void> {
    await db.delete(registrationTokens).where(eq(registrationTokens.id, id));
  }

  async getFinancialEntries(): Promise<FinancialEntry[]> {
    return db.select().from(financialEntries).orderBy(desc(financialEntries.createdAt));
  }
  async createFinancialEntry(entry: InsertFinancialEntry): Promise<FinancialEntry> {
    const [created] = await db.insert(financialEntries).values(entry).returning();
    return created;
  }
  async updateFinancialEntry(id: string, data: Partial<InsertFinancialEntry>): Promise<FinancialEntry | undefined> {
    const [updated] = await db.update(financialEntries).set(data).where(eq(financialEntries.id, id)).returning();
    return updated;
  }
  async deleteFinancialEntry(id: string): Promise<void> {
    await db.delete(financialEntries).where(eq(financialEntries.id, id));
  }

  async getLunchRevenues(): Promise<LunchRevenue[]> {
    return db.select().from(lunchRevenue).orderBy(desc(lunchRevenue.date));
  }
  async createLunchRevenue(entry: InsertLunchRevenue): Promise<LunchRevenue> {
    const [created] = await db.insert(lunchRevenue).values(entry).returning();
    return created;
  }
  async updateLunchRevenue(id: string, data: Partial<InsertLunchRevenue>): Promise<LunchRevenue | undefined> {
    const [updated] = await db.update(lunchRevenue).set(data).where(eq(lunchRevenue.id, id)).returning();
    return updated;
  }
  async deleteLunchRevenue(id: string): Promise<void> {
    await db.delete(lunchRevenue).where(eq(lunchRevenue.id, id));
  }

  async getThirteenthSalaries(): Promise<ThirteenthSalary[]> {
    return db.select().from(thirteenthSalary).orderBy(thirteenthSalary.employeeName);
  }
  async createThirteenthSalary(entry: InsertThirteenthSalary): Promise<ThirteenthSalary> {
    const [created] = await db.insert(thirteenthSalary).values(entry).returning();
    return created;
  }
  async updateThirteenthSalary(id: string, data: Partial<InsertThirteenthSalary>): Promise<ThirteenthSalary | undefined> {
    const [updated] = await db.update(thirteenthSalary).set(data).where(eq(thirteenthSalary.id, id)).returning();
    return updated;
  }
  async deleteThirteenthSalary(id: string): Promise<void> {
    await db.delete(thirteenthSalary).where(eq(thirteenthSalary.id, id));
  }

  async getEmployeeVacations(): Promise<EmployeeVacation[]> {
    return db.select().from(employeeVacations).orderBy(employeeVacations.employeeName);
  }
  async createEmployeeVacation(entry: InsertEmployeeVacation): Promise<EmployeeVacation> {
    const [created] = await db.insert(employeeVacations).values(entry).returning();
    return created;
  }
  async updateEmployeeVacation(id: string, data: Partial<InsertEmployeeVacation>): Promise<EmployeeVacation | undefined> {
    const [updated] = await db.update(employeeVacations).set(data).where(eq(employeeVacations.id, id)).returning();
    return updated;
  }
  async deleteEmployeeVacation(id: string): Promise<void> {
    await db.delete(employeeVacations).where(eq(employeeVacations.id, id));
  }

  async getAssetCounts(): Promise<AssetCount[]> {
    return db.select().from(assetCounts).orderBy(desc(assetCounts.date));
  }
  async createAssetCount(entry: InsertAssetCount): Promise<AssetCount> {
    const [created] = await db.insert(assetCounts).values(entry).returning();
    return created;
  }
  async updateAssetCount(id: string, data: Partial<InsertAssetCount>): Promise<AssetCount | undefined> {
    const [updated] = await db.update(assetCounts).set(data).where(eq(assetCounts.id, id)).returning();
    return updated;
  }
  async deleteAssetCount(id: string): Promise<void> {
    await db.delete(assetCounts).where(eq(assetCounts.id, id));
  }
}

export const storage = new DatabaseStorage();
