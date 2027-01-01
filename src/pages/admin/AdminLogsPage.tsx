import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import type { AuditLogItem } from "../../lib/types";
import { formatDateTime } from "../../lib/format";
import { Button, PageHeader, Skeleton } from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminLogsPage() {
  const { toast } = useApp();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ logs: AuditLogItem[] }>("/api/admin/logs");
      setLogs(Array.isArray(res.logs) ? res.logs : []);
    } catch (err: any) {
      toast("Failed to load audit logs", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const columns: LedgerColumn<AuditLogItem>[] = [
    {
      key: "action",
      header: "Action",
      sortValue: (l) => l.action || "",
      render: (l) => (
        <span className="font-mono text-xs font-semibold text-[var(--ink)] whitespace-nowrap">
          {l.action}
        </span>
      ),
    },
    {
      key: "actor",
      header: "Actor / IP",
      sortValue: (l) => l.username || "system",
      render: (l) => (
        <div className="font-mono text-xs whitespace-nowrap">
          <span className="text-[var(--ink-secondary)]">{l.username || "system"}</span>
          {l.ip && <span className="text-[var(--ink-muted)] ml-1.5">{l.ip}</span>}
        </div>
      ),
    },
    {
      key: "details",
      header: "Details",
      render: (l) => (
        <span className="font-mono text-[11.5px] text-[var(--ink-muted)] break-words block max-w-2xl">
          {l.details}
        </span>
      ),
    },
    {
      key: "created_at",
      header: "Timestamp",
      align: "right",
      sortValue: (l) => l.created_at || "",
      render: (l) => (
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)] whitespace-nowrap">
          {formatDateTime(l.created_at)}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        meta={`ADMIN / AUDIT · ${logs.length} ENTRIES`}
        title="Audit logs"
        subtitle="Immutable ledger of authentication, provisioning, security blocks, and configuration changes."
        actions={
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : (
        <div className="border-b border-[var(--rule)]">
          <LedgerTable
            rows={logs}
            columns={columns}
            rowKey={(l) => l.id || `${l.created_at}-${l.action}`}
            searchText={(l) => `${l.action || ""} ${l.details || ""} ${l.username || ""} ${l.ip || ""}`}
            searchPlaceholder="Filter action, user, details, IP…"
            pageSize={30}
            defaultSortKey="created_at"
            defaultSortDir="desc"
            emptyTitle="No audit entries"
            emptyDescription="Platform events and security blocks will appear here chronologically."
          />
        </div>
      )}
    </div>
  );
}
