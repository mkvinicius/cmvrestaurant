# RestaurantOS

Full-stack restaurant management system built with React + Express + PostgreSQL.

## Architecture

- **Frontend**: React 19 + Vite + TanStack Query + Tailwind CSS + shadcn/ui
- **Backend**: Express.js (Node.js) with RESTful API
- **Database**: PostgreSQL via Drizzle ORM
- **State**: Zustand for local app state (station ID, online/offline, sync queue)
- **Routing**: wouter (frontend), Express routes (backend)

## Project Structure

```
shared/schema.ts       - Drizzle schema (all tables + types)
server/
  index.ts             - Express server entry point
  auth.ts              - Passport.js auth, session config, seed data
  db.ts                - Database connection (Drizzle + pg Pool)
  storage.ts           - DatabaseStorage class (all CRUD operations)
  routes.ts            - REST API endpoints (/api/*)
client/src/
  lib/
    api.ts             - Frontend API helper + TypeScript types (all fetch use credentials)
    store.ts           - Zustand store (station, online/offline, sync queue)
    queryClient.ts     - TanStack Query client setup
  hooks/
    use-auth.tsx       - AuthProvider context + useAuth hook
  components/
    layout.tsx         - Main layout with nav, online status, sync indicator, admin link
    ui/                - shadcn/ui components
  pages/
    login.tsx          - Login page
    dashboard.tsx      - Terminal selection + module navigation
    cashier.tsx        - POS cashier (order queue, payment with change calc, receipt)
    scale.tsx          - Scale terminal (weight input, keyboard-only, beverage shortcuts)
    inventory.tsx      - Product CRUD, stock movements, activity logs
    kitchen.tsx        - Dish management + daily menu planner
    customers.tsx      - Customer registration + management
    closing.tsx        - Daily sales summary by payment method
    admin.tsx          - Admin panel (stats, user management, activity logs)
    not-found.tsx      - 404 page
```

## Database Tables

users, categories, suppliers, products, orders, order_items, payments, customers,
stock_movements, activity_logs, dishes, daily_menus, sync_events

## Key Features

- **Authentication**: Session-based login with Passport.js + bcryptjs, master user (admin/admin123)
  - All /api/* routes protected (except /api/auth/*)
  - Role-based: admin / staff
  - Session stored in PostgreSQL (user_sessions table, auto-created)
  - Cookie secure flag enabled in production
  - Frontend: AuthProvider context, ProtectedRouter redirects to LoginPage if unauthenticated
- **Module Permissions**: Granular per-user module access control
  - Modules: cashier, scale, inventory, kitchen, customers, closing (defined in ALL_MODULES)
  - `users.allowedModules` TEXT[] column — admin role bypasses checks (has all modules)
  - Backend: `requireModule(name)` middleware on module-specific API routes (inventory, customers, kitchen, closing, suppliers, categories)
  - Frontend: `hasModuleAccess(user, module)` helper used in Layout (nav filtering), App.tsx (ProtectedModule route blocking with AccessDenied page), Dashboard (card filtering)
  - Products/orders/payments routes are NOT module-protected (shared across cashier+scale+inventory)
  - Admin page: module checkbox grid in create/edit user dialogs, module badges in user table
- **Admin Panel**: System stats, user CRUD (create/edit/toggle active/set modules), activity logs with search/filter
  - Admin-only routes: GET/POST /users, PATCH /users/:id, GET /admin/stats, GET /activity-logs
  - User update validates/whitelists fields (displayName, role, active, password, allowedModules)
  - Self-deactivation prevention
- **Offline-first**: Real navigator.onLine detection, sync queue for pending actions
- **Keyboard-only POS**: Enter to submit, F2/F3/F4 for payment methods, *1/*2 for drinks
- **Cash change calc**: Cashier calculates troco automatically
- **Receipt simulation**: Non-fiscal receipt shown after payment
- **Multi-terminal**: Cashier + Scale stations with station ID tracking
- **Inventory (Professional)**: 5-tab module (Produtos, Categorias, Fornecedores, Movimentacoes, Relatorios)
  - Products: cost price, supplier link, margin calc, min stock alerts
  - Categories: CRUD with color badges, product count per category
  - Suppliers: CRUD with CNPJ, phone, email, linked product count
  - Stock Movements: full history with type/product filters
  - Reports: CMV dashboard (cost vs revenue %), stock valuation, low stock alerts
- **Kitchen**: Dish management + daily menu builder
- **Customer Management**: Full CRUD with CPF + phone uniqueness, duplicate detection
  - Customers table: name, cpf (unique), phone (unique), email, qrCode, active
  - Backend validates and strips non-digits from CPF/phone; blocks duplicates with informative messages
  - Internal module (requires "customers" module access) + public portal
- **Customer Portal** (`/portal`): Public self-service page (no login required)
  - Self-registration: name + celular/CPF + email (optional)
  - Lookup: search by celular or CPF to check existing registration
  - Duplicate detection: blocks if phone or CPF already exists, shows who owns it
  - Mobile-first design, formatted CPF (000.000.000-00) and phone ((00) 00000-0000) masks
  - Public API: POST /api/portal/register, POST /api/portal/lookup (bypass auth)
- **Daily Closing**: Sales summary grouped by payment method
- **Seed**: Initial data (admin user + 5 products) created automatically on first startup

## Commands

- `npm run dev` - Start dev server (port 5000)
- `npm run db:push` - Push schema to database
- `npm run build` - Build for production

## API Endpoints

All prefixed with `/api/`:
- Auth: POST /auth/login, POST /auth/logout, GET /auth/me (public routes)
- Users (admin only): GET/POST /users, PATCH /users/:id
- Admin Stats: GET /admin/stats (admin only)
- Activity Logs: GET /activity-logs (admin only)
- Products: GET/POST /products, PATCH/DELETE /products/:id
- Orders: GET /orders, GET /orders/active, POST /orders, PATCH /orders/:id
- Order Items: POST /orders/:id/items, GET /orders/:id/items
- Payments: POST /payments, GET /payments/daily-summary?date=YYYY-MM-DD
- Customers: GET/POST /customers, PATCH /customers/:id
- Portal (public, no auth): POST /portal/register, POST /portal/lookup
- Dishes: GET/POST /dishes, PATCH/DELETE /dishes/:id
- Daily Menus: GET /daily-menus, POST /daily-menus, PATCH /daily-menus/:id
- Stock: GET/POST /stock-movements
- Categories: GET/POST /categories, PATCH/DELETE /categories/:id
- Suppliers: GET/POST /suppliers, PATCH /suppliers/:id
- Inventory Reports: GET /inventory/reports?startDate=&endDate=

## Design

- Fonts: Inter (UI) + Space Mono (monospace/numeric)
- Color tokens for order statuses (Open=gray, Ready=blue, Pending=yellow, Paid=green, Cancelled=red)
- Brazilian locale: R$ currency, comma decimal support
- **Fully responsive**: Mobile (< 640px), Tablet (640-1024px), Desktop (> 1024px)
  - Layout: hamburger menu on mobile (< lg), horizontal nav on desktop
  - Cashier: master/detail pattern — order list on mobile, detail shows with back button
  - Scale: side panel hidden on mobile, collapsible history card
  - Inventory: card layout on mobile, table on desktop
  - All dialogs: max-w-[95vw] on mobile
  - Dashboard: cards stack vertically on mobile
- UI language: Portuguese (PT-BR)
