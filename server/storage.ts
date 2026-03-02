import { eq, desc, and, gte, lte, sql } from "drizzle-orm";
import { db } from "./db";
import {
  users, products, orders, orderItems, payments, customers,
  categories, stockMovements, activityLogs, dishes, dailyMenus, syncEvents,
  type User, type InsertUser,
  type Product, type InsertProduct,
  type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem,
  type Payment, type InsertPayment,
  type Customer, type InsertCustomer,
  type Category, type InsertCategory,
  type StockMovement, type InsertStockMovement,
  type Dish, type InsertDish,
  type DailyMenu, type InsertDailyMenu,
  type ActivityLog,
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
  updateProduct(id: string, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: string): Promise<void>;

  getOrders(): Promise<Order[]>;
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
  createCustomer(customer: InsertCustomer): Promise<Customer>;
  updateCustomer(id: string, data: Partial<InsertCustomer>): Promise<Customer | undefined>;

  getCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;

  getStockMovements(productId?: string): Promise<StockMovement[]>;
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

  getDailySalesSummary(date: string): Promise<{ method: string; total: string; count: number }[]>;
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

  async updateProduct(id: string, data: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updated] = await db.update(products).set(data).where(eq(products.id, id)).returning();
    return updated;
  }

  async deleteProduct(id: string): Promise<void> {
    await db.update(products).set({ active: false }).where(eq(products.id, id));
  }

  async getOrders(): Promise<Order[]> {
    return db.select().from(orders).orderBy(desc(orders.createdAt));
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

  async getStockMovements(productId?: string): Promise<StockMovement[]> {
    if (productId) {
      return db.select().from(stockMovements)
        .where(eq(stockMovements.productId, productId))
        .orderBy(desc(stockMovements.createdAt));
    }
    return db.select().from(stockMovements).orderBy(desc(stockMovements.createdAt));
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
}

export const storage = new DatabaseStorage();
