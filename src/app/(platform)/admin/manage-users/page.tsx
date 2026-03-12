"use client";

/**
 * Admin Management page — super_admin only.
 * ─────────────────────────────────────────────────────────────────────────────
 * Allows super admins to create new admin/viewer accounts and review the
 * existing user roster. Restricted via ProtectedRoute (admin.users.write).
 * ─────────────────────────────────────────────────────────────────────────────
 */

import { useState } from "react";
import { UserPlus, CheckCircle2, X, ShieldOff, ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth }    from "@/contexts/AuthContext";
import { mockSuperAdmin, mockAdmin, mockViewer } from "@/lib/mock-data";
import type { Role } from "@/types/auth";

// ─── Seed roster ──────────────────────────────────────────────────────────────

type AdminRow = { id: string; fullName: string; email: string; role: Role; createdAt: string };

const INITIAL_ROSTER: AdminRow[] = [
  { id: "usr-0000", fullName: mockSuperAdmin.fullName, email: mockSuperAdmin.email, role: "super_admin", createdAt: "2025-01-01" },
  { id: "usr-0001", fullName: mockAdmin.fullName,      email: mockAdmin.email,      role: "admin",       createdAt: "2025-06-15" },
  { id: "usr-0002", fullName: mockViewer.fullName,     email: mockViewer.email,     role: "viewer",      createdAt: "2026-02-10" },
];

const ROLE_LABELS: Record<Role, { ar: string; cls: string }> = {
  super_admin: { ar: "مسؤول نظام خارق", cls: "bg-indigo-100 text-indigo-800" },
  admin:       { ar: "مسؤول نظام",       cls: "bg-blue-100 text-blue-800"    },
  viewer:      { ar: "مشاهد / محلل",    cls: "bg-slate-100 text-slate-600"  },
};

// ─── 403 Fallback ─────────────────────────────────────────────────────────────

function AccessDenied() {
  const router = useRouter();
  return (
    <div className="flex min-h-[65vh] flex-col items-center justify-center gap-5 text-center px-4">
      <div className="rounded-full bg-red-50 p-5">
        <ShieldOff className="h-12 w-12 text-red-500" aria-hidden="true" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-slate-800">403 — وصول مرفوض · Access Denied</h2>
        <p className="mt-1 text-sm text-slate-500">هذه الصفحة مخصصة لمسؤول النظام الخارق فقط.</p>
        <p className="mt-1 text-xs text-slate-400" dir="ltr">
          Required permission: <code className="rounded bg-slate-100 px-1">admin.users.write</code>
        </p>
      </div>
      <button onClick={() => router.back()} className="btn-secondary inline-flex items-center gap-2">
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
        العودة · Go back
      </button>
    </div>
  );
}

// ─── Page shell ───────────────────────────────────────────────────────────────

export default function ManageUsersPage() {
  return (
    <ProtectedRoute requiredPermissions={["admin.users.write"]} fallback={<AccessDenied />}>
      <ManageUsersContent />
    </ProtectedRoute>
  );
}

// ─── Main content ─────────────────────────────────────────────────────────────

function ManageUsersContent() {
  const { user } = useAuth();
  const isRtl    = user?.preferredLang === "ar";

  // ── Form state ─────────────────────────────────────────────────────────────
  const [fullName,  setFullName]  = useState("");
  const [email,     setEmail]     = useState("");
  const [role,      setRole]      = useState<"admin" | "viewer">("admin");
  const [loading,   setLoading]   = useState(false);
  const [toast,     setToast]     = useState<string | null>(null);
  const [errors,    setErrors]    = useState<Record<string, string>>({});
  const [roster,    setRoster]    = useState<AdminRow[]>(INITIAL_ROSTER);

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = () => {
    const e: Record<string, string> = {};
    if (!fullName.trim()) e.fullName = isRtl ? "الاسم مطلوب." : "Full name is required.";
    if (!email.trim() || !email.includes("@")) e.email = isRtl ? "بريد إلكتروني صحيح مطلوب." : "Valid email required.";
    if (roster.some((r) => r.email === email.trim().toLowerCase()))
      e.email = isRtl ? "هذا البريد مسجّل مسبقاً." : "Email already registered.";
    return e;
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }
    setErrors({});
    setLoading(true);

    await new Promise<void>((res) => setTimeout(res, 1000));

    const newRow: AdminRow = {
      id:        `usr-${Date.now()}`,
      fullName:  fullName.trim(),
      email:     email.trim().toLowerCase(),
      role,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setRoster((prev) => [newRow, ...prev]);
    setFullName("");
    setEmail("");
    setRole("admin");
    setLoading(false);
    setToast(isRtl ? `تم إنشاء حساب "${newRow.fullName}" بنجاح ✓` : `Account "${newRow.fullName}" created successfully ✓`);
    setTimeout(() => setToast(null), 3500);
  };

  const inputCls = (hasErr?: boolean) =>
    [
      "w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 bg-surface",
      "placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-colors",
      hasErr
        ? "border-red-400 focus:border-red-500 focus:ring-red-200"
        : "border-border focus:border-brand-500 focus:ring-brand-200",
    ].join(" ");

  // ─── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <div className="space-y-8">

        {/* Page heading */}
        <div className="page-heading">
          <div>
            <h1 className="page-title">{isRtl ? "إدارة المسؤولين" : "Admin Management"}</h1>
            <p className="page-subtitle">
              {isRtl
                ? "إنشاء حسابات المسؤولين والمشاهدين وإدارة الصلاحيات"
                : "Create admin and viewer accounts, manage access levels"}
            </p>
          </div>
        </div>

        {/* ── Create form ──────────────────────────────────────────────────── */}
        <section className="rounded-xl border border-border bg-surface p-6 shadow-sm">
          <h2 className="mb-5 flex items-center gap-2 text-sm font-semibold text-slate-700">
            <UserPlus className="h-4 w-4 text-brand-600" aria-hidden="true" />
            {isRtl ? "إنشاء حساب جديد" : "Create New Account"}
          </h2>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Full Name */}
              <div>
                <label htmlFor="fullName" className="mb-1 block text-sm font-medium text-slate-700">
                  {isRtl ? "الاسم الكامل" : "Full Name"}
                  <span className="ms-1 text-red-500" aria-hidden="true">*</span>
                </label>
                <input
                  id="fullName"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={isRtl ? "مثال: نور الراشد" : "e.g. Nour Al-Rashid"}
                  className={inputCls(!!errors.fullName)}
                />
                {errors.fullName && <p role="alert" className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
              </div>

              {/* Email */}
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                  {isRtl ? "البريد الإلكتروني" : "Email"}
                  <span className="ms-1 text-red-500" aria-hidden="true">*</span>
                </label>
                <input
                  id="email"
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="user@mot.gov.jo"
                  className={inputCls(!!errors.email)}
                />
                {errors.email && <p role="alert" className="mt-1 text-xs text-red-600">{errors.email}</p>}
              </div>
            </div>

            {/* Role */}
            <div className="max-w-xs">
              <label htmlFor="role" className="mb-1 block text-sm font-medium text-slate-700">
                {isRtl ? "الدور الوظيفي" : "Role"}
                <span className="ms-1 text-red-500" aria-hidden="true">*</span>
              </label>
              <select
                id="role"
                value={role}
                onChange={(e) => setRole(e.target.value as "admin" | "viewer")}
                className={inputCls()}
              >
                <option value="admin">{isRtl ? "مسؤول نظام" : "Admin"}</option>
                <option value="viewer">{isRtl ? "مشاهد / محلل" : "Viewer / Analyst"}</option>
              </select>
            </div>

            <div className="pt-1">
              <button type="submit" disabled={loading} className="btn-primary">
                {loading ? (
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    {isRtl ? "جارٍ الإنشاء…" : "Creating…"}
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    {isRtl ? "إنشاء الحساب" : "Create Account"}
                  </span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* ── Users table ──────────────────────────────────────────────────── */}
        <section className="rounded-xl border border-border bg-surface shadow-sm overflow-hidden">
          <div className="border-b border-border px-6 py-4">
            <h2 className="text-sm font-semibold text-slate-700">
              {isRtl ? "المستخدمون الحاليون" : "Current Users"}
              <span className="ms-2 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-medium text-brand-800">
                {roster.length}
              </span>
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-surface-muted text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-6 py-3 text-start">{isRtl ? "الاسم" : "Name"}</th>
                  <th className="px-6 py-3 text-start">{isRtl ? "البريد" : "Email"}</th>
                  <th className="px-6 py-3 text-start">{isRtl ? "الدور" : "Role"}</th>
                  <th className="px-6 py-3 text-start">{isRtl ? "تاريخ الإنشاء" : "Created"}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {roster.map((row) => {
                  const meta = ROLE_LABELS[row.role];
                  return (
                    <tr key={row.id} className="hover:bg-surface-subtle transition-colors">
                      <td className="px-6 py-3 font-medium text-slate-800">{row.fullName}</td>
                      <td className="px-6 py-3 text-slate-500" dir="ltr">{row.email}</td>
                      <td className="px-6 py-3">
                        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.cls}`}>
                          {meta.ar}
                        </span>
                      </td>
                      <td className="px-6 py-3 text-slate-400" dir="ltr">{row.createdAt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
          <button onClick={() => setToast(null)} aria-label="Dismiss" className="ms-2 opacity-70 hover:opacity-100">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
