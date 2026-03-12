"use client";

/**
 * Admin Panel – User Management page.
 */

import { useState } from "react";
import { UserPlus, Shield } from "lucide-react";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DataTable      from "@/components/ui/DataTable";
import type { Column }  from "@/components/ui/DataTable";
import { useAuth }    from "@/contexts/AuthContext";
import { usePermission } from "@/hooks/usePermission";
import { mockAdminUsers } from "@/lib/mock-data";
import type { AdminUser }  from "@/types/api";

const COLUMNS: Column<Record<string, unknown>>[] = [
  { key: "fullName", header: "Full Name", sortable: true,
    render: (v) => <span className="font-medium text-slate-800">{String(v)}</span>,
  },
  { key: "email",    header: "Email",     sortable: true,
    render: (v) => <span className="font-mono text-xs">{String(v)}</span>,
  },
  { key: "roles", header: "Roles",
    render: (v) => (
      <div className="flex flex-wrap gap-1">
        {(v as string[]).map((r) => (
          <span key={r} className="badge badge-draft capitalize">{r.replace("_", " ")}</span>
        ))}
      </div>
    ),
  },
  { key: "isActive", header: "Status", sortable: true,
    render: (v) => (
      <span className={`badge ${v ? "badge-active" : "badge-critical"}`}>
        {v ? "Active" : "Inactive"}
      </span>
    ),
  },
  { key: "lastLogin", header: "Last Login", sortable: true,
    render: (v) => v ? new Date(String(v)).toLocaleString() : <span className="text-slate-400">Never</span>,
  },
  { key: "createdAt", header: "Created", sortable: true,
    render: (v) => new Date(String(v)).toLocaleDateString(),
  },
];

export default function AdminUsersPage() {
  const { user } = useAuth();
  const isRtl     = user?.preferredLang === "ar";
  const canWrite  = usePermission("admin.users.write");

  return (
    <ProtectedRoute requiredPermissions={["admin.users.read"]}>
      <div className="space-y-6">
        <div className="page-heading">
          <div>
            <h1 className="page-title">
              {isRtl ? "لوحة المشرف – إدارة المستخدمين" : "Admin Panel – User Management"}
            </h1>
            <p className="page-subtitle">
              {isRtl ? "إدارة المستخدمين والأدوار والصلاحيات" : "Manage platform users, roles, and permissions"}
            </p>
          </div>
          {canWrite && (
            <button className="btn-primary">
              <UserPlus className="h-4 w-4" />
              {isRtl ? "إضافة مستخدم" : "Add User"}
            </button>
          )}
        </div>

        {/* Summary chips */}
        <div className="flex flex-wrap gap-3">
          {[
            { label: isRtl ? "إجمالي المستخدمين"  : "Total Users",   value: mockAdminUsers.length },
            { label: isRtl ? "نشطون"              : "Active",         value: mockAdminUsers.filter((u) => u.isActive).length },
            { label: isRtl ? "مشرفون"             : "Super Admins",   value: mockAdminUsers.filter((u) => u.roles.includes("super_admin")).length },
          ].map((chip) => (
            <div
              key={chip.label}
              className="flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2 shadow-card"
            >
              <Shield className="h-4 w-4 text-brand-600" />
              <span className="text-xs text-slate-500">{chip.label}:</span>
              <span className="text-sm font-bold text-slate-800">{chip.value}</span>
            </div>
          ))}
        </div>

        <DataTable
          columns={COLUMNS}
          data={mockAdminUsers as unknown as Record<string, unknown>[]}
          rowKey="userId"
          pageSize={10}
        />
      </div>
    </ProtectedRoute>
  );
}
