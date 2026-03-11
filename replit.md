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
    utils.ts           - Shared utilities (formatBRL, formatCpf, formatPhone, displayCpf, displayPhone, cn)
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
    cashier.tsx        - POS cashier (order queue, payment with change calc, receipt printing)
    scale.tsx          - Scale terminal (weight input, keyboard-only, beverage shortcuts)
    inventory.tsx      - Product CRUD, stock movements, activity logs, barcode scanner, AI CMV analysis
    kitchen.tsx        - Dish management + daily menu planner + AI suggestions
    customers.tsx      - Customer registration + management
    closing.tsx        - Daily sales summary by payment method
    admin.tsx          - Admin panel (stats, user management, activity logs, tokens, Instagram mock)
    portal.tsx         - Public customer self-registration portal
    customer-app.tsx   - Customer Portal PWA (login, dashboard, QR code, orders, profile, documents)
    not-found.tsx      - 404 page
```

## Database Tables

users, categories, suppliers, products, orders, order_items, payments, customers,
stock_movements, activity_logs, dishes, daily_menus, sync_events, registration_tokens, push_subscriptions,
financial_entries, lunch_revenue, thirteenth_salary, employee_vacations, asset_counts

## Key Features

- **Authentication**: Session-based login with Passport.js + bcryptjs, master user (admin/admin123)
  - Staff auth: All /api/* routes protected (except /api/auth/*, /api/portal/*, /api/stripe/webhook)
  - Customer auth: Separate session via `req.session.customerId` for portal routes
  - Role-based: admin / staff
  - Session stored in PostgreSQL (user_sessions table, auto-created)
  - Cookie secure flag enabled in production
  - Frontend: AuthProvider context, ProtectedRouter redirects to LoginPage if unauthenticated
- **Module Permissions**: Granular per-user module access control
  - Modules: cashier, scale, inventory, kitchen, customers, closing, financeiro, rh, patrimonio (defined in ALL_MODULES)
  - `users.allowedModules` TEXT[] column — admin role bypasses checks (has all modules)
  - Backend: `requireModule(name)` middleware on module-specific API routes (product CRUD write ops protected by inventory module; GET /api/products shared cross-module)
  - Frontend: `hasModuleAccess(user, module)` helper in Layout, App.tsx, Dashboard
- **Admin Panel**: System stats, user CRUD, activity logs, registration tokens, Instagram mock
  - Instagram tab: simulates Instagram post + sends push notifications to subscribed customers
- **Customer Portal PWA** (`/app`): Mobile-first app for registered customers
  - Login via CPF/phone + password
  - Registration requires contra-senha (token) from admin
  - Dashboard: QR code display, order history, profile with document uploads, payment plans
  - File uploads: ID document + proof of residence (multer, /uploads/ directory)
  - Auto profile completion when both documents uploaded
- **Customer Portal** (`/portal`): Public self-service registration page
  - Self-registration requires contra-senha (token)
  - Token system: 6-char alphanumeric code, single-use, with expiration
  - Admin generates tokens in Admin > Contra-Senhas tab
- **AI Features**:
  - Kitchen: AI-powered menu suggestions based on current inventory (OpenAI GPT-4o-mini)
  - Inventory: AI CMV analysis with cost optimization insights
  - Graceful fallback when OPENAI_API_KEY not configured
- **Push Notifications**: Web Push API (VAPID) for customer notifications
  - push_subscriptions table stores customer push endpoints
  - Instagram mock triggers notifications to all subscribed customers
- **Receipt Printing**: Non-fiscal receipt opens in new browser tab formatted for 80mm thermal printer
- **Barcode Scanner**: Camera-based barcode scanning in inventory (html5-qrcode)
  - Products: scan to fill product code field
  - Movements: scan to auto-select product
- **Inventory (Professional)**: 5-tab module (Produtos, Categorias, Fornecedores, Movimentacoes, Relatorios)
  - Products: cost price, supplier link, margin calc, min stock alerts, barcode scanning
  - Categories: CRUD with color badges, product count per category
  - Suppliers: CRUD with CNPJ, phone, email, linked product count
  - Stock Movements: full history with type/product filters
  - Reports: CMV dashboard, stock valuation, low stock alerts, AI analysis
- **Financeiro**: 3-tab module (Lançamentos, Receita de Almoço, Décimo Terceiro)
  - Lançamentos: Financial entries with description, value, date, payment method (Dinheiro/Crédito Bancário/SICOOB/ITAÚ)
  - Receita de Almoço: Daily lunch control with auto-calculated KPIs (ticket médio, kg/pessoa, média diária)
  - Décimo Terceiro: 13th salary tracking with balance calculation
- **RH**: Employee vacation management (hire date, vacation period, sold days value)
- **Patrimônio**: Periodic utensil/asset inventory counts (item, quantity, responsible person, date)
- **Kitchen**: Dish management + daily menu builder + AI suggestions tab
  - Dynamic pricing: R$ 57,90/kg normal days, R$ 59,90/kg on Wed/Fri/Sat (premium days)
  - AI avoids repeating dishes from last 7 days, suggests premium dishes on premium days
  - "Cardápio Balanceado" section for low-carb/high-protein (Monjaro/Ozempic audience)
- **Customer Management**: Full CRUD with CPF + phone uniqueness, duplicate detection
- **Daily Closing**: Sales summary grouped by payment method
- **Offline-first**: Real navigator.onLine detection, sync queue for pending actions
- **Keyboard-only POS**: Enter to submit, F2/F3/F4 for payment methods
- **Multi-terminal**: Cashier + Scale stations with station ID tracking

## Commands

- `npm run dev` - Start dev server (port 5000)
- `npm run db:push` - Push schema to database
- `npm run build` - Build for production

## API Endpoints

All prefixed with `/api/`:
- Auth: POST /auth/login, POST /auth/logout, GET /auth/me
- Users (admin only): GET/POST /users, PATCH /users/:id
- Admin Stats: GET /admin/stats
- Admin Instagram: POST /admin/instagram/simulate
- Activity Logs: GET /activity-logs
- Products: GET/POST /products, PATCH/DELETE /products/:id
- Orders: GET /orders, GET /orders/active, POST /orders, PATCH /orders/:id
- Order Items: POST /orders/:id/items, GET /orders/:id/items
- Payments: POST /payments, GET /payments/daily-summary?date=YYYY-MM-DD
- Customers: GET/POST /customers, PATCH /customers/:id
- Portal: POST /portal/register, POST /portal/login, POST /portal/logout, GET /portal/me, GET /portal/orders, POST /portal/upload, POST /portal/push/subscribe, GET /portal/vapid-key, GET /portal/subscription, POST /portal/subscription/checkout, POST /portal/subscription/cancel
- Stripe Webhook: POST /stripe/webhook (signature verification when STRIPE_WEBHOOK_SECRET set)
- Registration Tokens: GET/POST/DELETE /registration-tokens
- Dishes: GET/POST /dishes, PATCH/DELETE /dishes/:id
- Daily Menus: GET /daily-menus, POST /daily-menus, PATCH /daily-menus/:id
- Stock: GET/POST /stock-movements
- Categories: GET/POST /categories, PATCH/DELETE /categories/:id
- Suppliers: GET/POST /suppliers, PATCH /suppliers/:id
- Inventory Reports: GET /inventory/reports?startDate=&endDate=
- AI: POST /kitchen/ai-suggestions, POST /inventory/ai-analysis

## Design

- Fonts: Inter (UI) + Space Mono (monospace/numeric)
- Color tokens for order statuses (Open=gray, Ready=blue, Pending=yellow, Paid=green, Cancelled=red)
- Brazilian locale: R$ currency, comma decimal support
- **Fully responsive**: Mobile (< 640px), Tablet (640-1024px), Desktop (> 1024px)
- UI language: Portuguese (PT-BR)

## Packages

express, passport, passport-local, bcryptjs, express-session, connect-pg-simple, drizzle-orm, pg, zod, drizzle-zod, multer, qrcode, html5-qrcode, web-push, openai, stripe
