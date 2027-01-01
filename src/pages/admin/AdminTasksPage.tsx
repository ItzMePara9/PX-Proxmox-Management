import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import type { ClusterTaskItem } from "../../lib/types";
import { formatDateTime, parseTaskStatus } from "../../lib/format";
import { Button, PageHeader, Skeleton, StatusCode } from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminTasksPage() {
  const { socket, toast } = useApp();
  const [tasks, setTasks] = useState<ClusterTaskItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ tasks: ClusterTaskItem[] }>("/api/admin/tasks");
      setTasks(Array.isArray(res.tasks) ? res.tasks : []);
    } catch (err: any) {
      toast("Failed to load cluster tasks", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const onUpdate = (payload: { tasks?: ClusterTaskItem[] }) => {
      if (Array.isArray(payload?.tasks)) setTasks(payload.tasks);
    };
    socket.on("tasks:update", onUpdate);
    return () => {
      socket.off("tasks:update", onUpdate);
    };
  }, [socket]);

  const columns: LedgerColumn<ClusterTaskItem>[] = [
    {
      key: "type",
      header: "Operation",
      sortValue: (t) => t.type || "",
      render: (t) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[var(--ink)]">{t.type || "task"}</div>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">{t.id || "—"}</div>
        </div>
      ),
    },
    {
      key: "node",
      header: "Node",
      sortValue: (t) => t.node_name || t.node || "",
      render: (t) => <span className="font-mono text-xs text-[var(--ink-secondary)]">{t.node_name || t.node || "—"}</span>,
    },
    {
      key: "user",
      header: "Initiator",
      sortValue: (t) => t.user || "",
      render: (t) => <span className="font-mono text-xs text-[var(--ink-muted)]">{t.user || "—"}</span>,
    },
    {
      key: "status",
      header: "Outcome",
      sortValue: (t) => parseTaskStatus(t.status).label,
      render: (t) => {
        const st = parseTaskStatus(t.status);
        return <StatusCode tone={st.tone} label={st.label} />;
      },
    },
    {
      key: "starttime",
      header: "Started",
      align: "right",
      sortValue: (t) => Number(t.starttime || 0),
      render: (t) => (
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          {formatDateTime(t.starttime)}
        </span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        meta={`ADMIN / TASKS · ${tasks.length} QUEUED`}
        title="Cluster tasks"
        subtitle="Real-time stream of Proxmox VE background operations across enabled nodes."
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
            rows={tasks}
            columns={columns}
            rowKey={(t) => t.upid || `${t.node}-${t.starttime}-${t.type}`}
            searchText={(t) => `${t.type || ""} ${t.id || ""} ${t.node_name || t.node || ""} ${t.user || ""} ${t.status || ""}`}
            searchPlaceholder="Filter operation, node, user, status…"
            pageSize={25}
            defaultSortKey="starttime"
            defaultSortDir="desc"
            emptyTitle="No tasks reported"
            emptyDescription="Background jobs executed on connected Proxmox hypervisors stream here in real time."
          />
        </div>
      )}
    </div>
  );
}
