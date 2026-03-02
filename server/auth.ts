import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import pg from "pg";
import bcrypt from "bcryptjs";
import type { Express, RequestHandler, Request } from "express";
import { storage } from "./storage";
import type { User } from "@shared/schema";

declare global {
  namespace Express {
    interface User {
      id: string;
      username: string;
      displayName: string;
      role: "admin" | "staff" | "customer";
      allowedModules: string[];
      active: boolean;
      customerId?: string;
    }
  }
}

declare module "express-session" {
  interface SessionData {
    customerId?: string;
  }
}

export function setupAuth(app: Express): void {
  const PgSession = connectPgSimple(session);
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

  const sessionMiddleware = session({
    store: new PgSession({
      pool: pool as any,
      tableName: "user_sessions",
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET || "restaurantos-secret-" + (process.env.REPL_ID || "dev"),
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 24 * 60 * 60 * 1000,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  });

  app.use(sessionMiddleware);
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) {
          return done(null, false, { message: "Usuário não encontrado" });
        }
        if (!user.active) {
          return done(null, false, { message: "Usuário desativado" });
        }
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) {
          return done(null, false, { message: "Senha incorreta" });
        }
        return done(null, {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          role: user.role,
          allowedModules: user.allowedModules || [],
          active: user.active,
        });
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: Express.User, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: string, done) => {
    try {
      const user = await storage.getUser(id);
      if (!user) return done(null, false);
      done(null, {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        role: user.role,
        allowedModules: user.allowedModules || [],
        active: user.active,
      });
    } catch (err) {
      done(err);
    }
  });

  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: Express.User | false, info: any) => {
      if (err) return next(err);
      if (!user) {
        return res.status(401).json({ message: info?.message || "Credenciais inválidas" });
      }
      req.logIn(user, (err) => {
        if (err) return next(err);
        return res.json(user);
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) return res.status(500).json({ message: "Erro ao sair" });
      req.session.destroy(() => {
        res.clearCookie("connect.sid");
        res.json({ message: "Logout realizado" });
      });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Não autenticado" });
    }
    res.json(req.user);
  });
}

export const requireAuth: RequestHandler = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Autenticação necessária" });
  }
  next();
};

export const requireCustomerAuth: RequestHandler = (req, res, next) => {
  if (!req.session?.customerId) {
    return res.status(401).json({ message: "Login de cliente necessario" });
  }
  next();
};

export const requireAdmin: RequestHandler = (req, res, next) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Autenticação necessária" });
  }
  if ((req.user as Express.User).role !== "admin") {
    return res.status(403).json({ message: "Acesso restrito a administradores" });
  }
  next();
};

export function requireModule(moduleName: string): RequestHandler {
  return (req, res, next) => {
    if (!req.isAuthenticated()) {
      return res.status(401).json({ message: "Autenticação necessária" });
    }
    const user = req.user as Express.User;
    if (user.role === "admin") return next();
    const modules = user.allowedModules || [];
    if (modules.length === 0 || !modules.includes(moduleName)) {
      return res.status(403).json({ message: "Você não tem permissão para acessar este módulo" });
    }
    next();
  };
}

export async function seedInitialData(): Promise<void> {
  const existingUser = await storage.getUserByUsername("admin");
  if (!existingUser) {
    const hashedPassword = await bcrypt.hash("admin123", 10);
    await storage.createUser({
      username: "admin",
      password: hashedPassword,
      displayName: "Administrador",
      role: "admin",
    });
    console.log("Usuário admin criado: admin / admin123");
  }

  const existingProducts = await storage.getProducts();
  if (existingProducts.length === 0) {
    const seedProducts = [
      { code: "101", name: "Buffet (Dia de Semana)", price: "69.90", unit: "KG" as const, category: "BUFFET" as const },
      { code: "102", name: "Buffet (Fim de Semana)", price: "89.90", unit: "KG" as const, category: "BUFFET" as const },
      { code: "201", name: "Coca-Cola 350ml", price: "6.00", unit: "UN" as const, category: "DRINK" as const },
      { code: "202", name: "Suco de Laranja", price: "8.50", unit: "UN" as const, category: "DRINK" as const },
      { code: "301", name: "Fatia de Pudim", price: "12.00", unit: "UN" as const, category: "DESSERT" as const },
    ];
    for (const p of seedProducts) {
      await storage.createProduct(p);
    }
    console.log(`${seedProducts.length} produtos iniciais criados`);
  }
}
