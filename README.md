# Jordan National Policy Intelligence Platform — Frontend

A **Next.js 14 / TypeScript / Tailwind CSS** Gov-Tech frontend for detecting and managing legal conflicts across Jordanian legislation.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment variables
cp .env.local.example .env.local
# Edit .env.local to set NEXT_PUBLIC_API_URL

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Folder Structure

```
src/
├── app/
│   ├── (auth)/login/          # Public login page
│   ├── (platform)/            # Protected platform shell
│   │   ├── layout.tsx         # PlatformLayout wrapper (Sidebar + Navbar)
│   │   ├── dashboard/         # KPI + recent audits dashboard
│   │   ├── legislation/       # Regulation explorer
│   │   ├── conflicts/         # GraphRAG conflict map + table
│   │   ├── assistant/         # AI chatbot with reference docs
│   │   └── admin/
│   │       ├── page.tsx       # User management table
│   │       └── audit-logs/    # Audit log viewer
│   ├── globals.css            # Tailwind + global styles
│   ├── layout.tsx             # Root HTML shell
│   └── providers.tsx          # React context providers
│
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.tsx  # Route/element-level auth + RBAC guard
│   ├── layout/
│   │   ├── Sidebar.tsx         # Permission-filtered sidebar nav
│   │   ├── Navbar.tsx          # Top bar: notifications + profile + lang
│   │   └── PlatformLayout.tsx  # Composed shell layout
│   └── ui/
│       ├── StatsCard.tsx       # KPI card component
│       └── DataTable.tsx       # Generic sortable + paginated table
│
├── contexts/
│   └── AuthContext.tsx         # Auth state, RBAC helpers, lang toggle
│
├── hooks/
│   └── usePermission.ts        # usePermission / useRole / useGate
│
├── lib/
│   ├── api.ts                  # Axios instances + JWT interceptor
│   ├── mock-data.ts            # Realistic seed data (authz schema)
│   └── utils.ts                # cn() Tailwind merge helper
│
└── types/
    ├── auth.ts                 # CurrentUser, Permission, Role types
    └── api.ts                  # Regulation, Conflict, AuditLog, etc.
```

---

## Key Architectural Decisions

### 1. AuthContext & RBAC

`src/contexts/AuthContext.tsx` stores the signed-in `CurrentUser` (with `userId`, `email`, `roles`, `permissions`, `preferredLang`). It exposes:

| Helper | Description |
|---|---|
| `hasPermission(...perms)` | AND-checks all supplied permissions; super_admin always passes |
| `hasRole(role)` | exact role check |
| `hasAnyRole(...roles)` | OR-check across roles |
| `toggleLanguage()` | swaps Arabic ↔ English and updates `<html dir>` |

### 2. ProtectedRoute

```tsx
// Route-level guard
<ProtectedRoute requiredPermissions={["audit.read"]}>
  <AuditLogsPage />
</ProtectedRoute>

// Element-level hide (no redirect, renders null)
<ProtectedRoute requiredPermissions={["regulation.upload"]} fallback={null}>
  <UploadButton />
</ProtectedRoute>
```

### 3. Permission Hooks

```tsx
const canUpload = usePermission("regulation.upload"); // boolean
const isAdmin   = useRole("super_admin");             // boolean
const { allowed, loading } = useGate({
  permissions: ["admin.users.write"],
  roles:       ["super_admin"],
});
```

### 4. API Layer

`src/lib/api.ts` exports two Axios instances:

- `authApi` — unauthenticated, for `/auth/*` endpoints  
- `apiClient` — auto-attaches `Authorization: Bearer <token>` + handles 401 → silent refresh → retry queue

### 5. RTL / LTR

- `<html dir>` is set dynamically on `preferredLang` change  
- Sidebar and Navbar use Tailwind's logical properties (`start-`, `end-`, `ps-`, `pe-`) ensuring correct RTL rendering
- Arabic font: **Noto Sans Arabic** (loaded via Google Fonts)

---

## Permissions Reference

| Permission | Description |
|---|---|
| `conflict.dashboard.read` | View main dashboard |
| `regulation.read` | Browse legislation |
| `regulation.upload` | Upload new regulation PDFs |
| `conflict.read` | View conflict discovery graph |
| `conflict.resolve` | Mark conflicts as resolved |
| `assistant.use` | Access AI chatbot |
| `admin.users.read/write/delete` | User management |
| `admin.roles.read/write` | Role management |
| `audit.read` | View audit logs |

---

## Graph Visualization

The Conflict Discovery page uses **`react-force-graph-2d`** (D3.js-backed). Alternative: swap for **`@nivo/network`** or a pure D3 canvas if more control is needed.

---

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | Yes | Backend API base URL |
