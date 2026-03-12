"use client";

/**
 * Audit Logs page.
 * Displays the authz audit_logs table with: actor_email, action_code, outcome, timestamp.
 */

import { useState } from "react";
import { ScrollText, Search, ShieldAlert } from "lucide-react";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import DataTable      from "@/components/ui/DataTable";
import type { Column }  from "@/components/ui/DataTable";
import { useAuth }    from "@/contexts/AuthContext";
import { mockAuditLogs } from "@/lib/mock-data";

const COLUMNS: Column<Record<string, unknown>>[] = [
  { key: "actorEmail",  header: "Actor Email", sortable: true,
    render: (v) => <span className="font-mono text-xs text-slate-700">{String(v)}</span>,
  },
  { key: "actionCode",  header: "Action Code", sortable: true,
    render: (v) => (
      <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-700">
        {String(v)}
      </code>
    ),
  },
  { key: "resourceType", header: "Resource", sortable: true,
    render: (v) => <span className="badge badge-draft capitalize">{String(v)}</span>,
  },
  { key: "ipAddress", header: "IP Address",
    render: (v) => <span className="font-mono text-xs text-slate-500">{String(v)}</span>,
  },
  { key: "outcome", header: "Outcome", sortable: true,
    render: (v) => (
      <span className={`badge ${v === "success" ? "badge-active" : "badge-critical"}`}>
        {String(v)}
      </span>
    ),
  },
  { key: "createdAt", header: "Timestamp", sortable: true,
    render: (v) => new Date(String(v)).toLocaleString(),
  },
];

export default function AuditLogsPage() {
  const { user } = useAuth();
  const isRtl    = user?.preferredLang === "ar";
  const [query,  setQuery]  = useState("");
  const [filter, setFilter] = useState<"all" | "success" | "failure">("all");

  const filtered = mockAuditLogs
    .filter((l) => filter === "all" || l.outcome === filter)
    .filter((l) => {
      const q = query.toLowerCase();
      return (
        !q ||
        l.actorEmail.toLowerCase().includes(q) ||
        l.actionCode.toLowerCase().includes(q)
      );
    }) as unknown as Record<string, unknown>[];

  const failureCount = mockAuditLogs.filter((l) => l.outcome === "failure").length;

  return (
    <ProtectedRoute requiredPermissions={["audit.read"]}>
      <div className="space-y-6">
        <div className="page-heading">
          <div>
            <h1 className="page-title">
              {isRtl ? "سجلات التدقيق" : "Audit Logs"}
            </h1>
            <p className="page-subtitle">
              {isRtl
                ? "سجل كامل بجميع الإجراءات التي اتخذها المستخدمون على المنصة"
                : "Immutable record of all user actions across the platform"}
            </p>
          </div>

          {failureCount > 0 && (
            <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2">
              <ShieldAlert className="h-4 w-4 text-red-600" />
              <p className="text-xs font-medium text-red-700">
                {failureCount} failed {failureCount === 1 ? "event" : "events"} detected
              </p>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={isRtl ? "بحث بالمستخدم أو الإجراء…" : "Search by actor or action…"}
              className="w-64 rounded-lg border border-border bg-surface py-2 ps-9 pe-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-200"
            />
          </div>

          <div className="flex gap-1">
            {(["all", "success", "failure"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={
                  filter === f
                    ? "btn-primary py-1.5 text-xs capitalize"
                    : "btn-secondary py-1.5 text-xs capitalize"
                }
              >
                {f === "all"
                  ? isRtl ? "الكل"    : "All"
                  : f === "success"
                  ? isRtl ? "ناجح"    : "Success"
                  : isRtl ? "فشل"     : "Failure"}
              </button>
            ))}
          </div>

          <span className="ms-auto text-xs text-slate-400">
            {filtered.length} {isRtl ? "سجل" : "records"}
          </span>
        </div>

        <DataTable columns={COLUMNS} data={filtered} rowKey="id" pageSize={10} />
      </div>
    </ProtectedRoute>
  );
}
