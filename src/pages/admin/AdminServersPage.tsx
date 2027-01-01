import { useCallback, useEffect, useState } from "react";
import { Plus, ShieldAlert, ShieldCheck, Trash2, ArrowUpRight } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link } from "../../lib/router";
import { api } from "../../lib/api";
import type { ServerItem } from "../../lib/types";
import { formatBytes, formatPercent, statusLabel, statusTone } from "../../lib/format";
import {
  Button,
  PageHeader,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminServersPage() {
  const { toast, confirm } = useApp();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterState, setFilterState] = useState<"all" | "running" | "stopped" | "suspended">("all");

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ servers: ServerItem[] }>("/api/dashboard");
      setServers(Array.isArray(res.servers) ? res.servers : []);
    } catch (err: any) {
      toast("Failed to load servers", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleSuspend = async (s: ServerItem) => {
    try {
      await api.post(`/api/servers/${s.id}/toggle-suspend`, {});
      toast(s.is_suspended ? `${s.name} unsuspended` : `${s.name} suspended`, { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Suspension update failed", { description: err?.message, tone: "error" });
    }
  };

  const destroyServer = async (s: ServerItem) => {
    const ok = await confirm({
      title: `Destroy ${s.name} (VMID ${s.vmid})?`,
      description: "This permanently destroys the guest on Proxmox VE and deletes its database record.",
      confirmLabel: "Destroy",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/api/admin/servers/${s.id}`);
      toast("Server destroyed", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Destroy failed", { description: err?.message, tone: "error" });
    }
  };

  const visibleServers = servers.filter((s) => {
    if (filterState === "suspended") return Boolean(s.is_suspended);
    if (filterState === "running") return !s.is_suspended && s.status === "running";
    if (filterState === "stopped") return !s.is_suspended && s.status !== "running";
    return true;
  });

  const columns: LedgerColumn<ServerItem>[] = [
    {
      key: "vmid",
      header: "VMID",
      sortValue: (s) => Number(s.vmid || 0),
      render: (s) => <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">{s.vmid}</span>,
    },
    {
      key: "name",
      header: "Instance",
      sortValue: (s) => s.name,
      render: (s) => (
        <div>
          <Link to={`/servers/${s.id}`} className="font-medium text-xs text-[var(--ink)] hover:text-[var(--signal-ink)]">
            {s.name}
          </Link>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">{s.type.toUpperCase()}</div>
        </div>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      sortValue: (s) => s.username || "",
      render: (s) => <span className="font-mono text-xs text-[var(--ink-secondary)]">{s.username || "—"}</span>,
    },
    {
      key: "node",
      header: "Node",
      sortValue: (s) => s.pve_node || s.node_name || "",
      render: (s) => <span className="font-mono text-xs text-[var(--ink-muted)]">{s.pve_node || s.node_name}</span>,
    },
    {
      key: "status",
      header: "State",
      sortValue: (s) => (s.is_suspended ? "suspended" : s.status || ""),
      render: (s) => <StatusCode tone={statusTone(s.status, s.is_suspended)} label={statusLabel(s.status, s.is_suspended)} />,
    },
    {
      key: "cpu",
      header: "CPU",
      align: "right",
      sortValue: (s) => Number(s.cpu || 0),
      render: (s) => <span className="font-mono text-xs tabular-nums">{formatPercent(s.cpu, true)}</span>,
    },
    {
      key: "mem",
      header: "RAM",
      align: "right",
      sortValue: (s) => Number(s.mem || 0),
      render: (s) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          {formatBytes(s.mem)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (s) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="xs" variant="ghost" onClick={() => toggleSuspend(s)} title={s.is_suspended ? "Unsuspend" : "Suspend"}>
            {s.is_suspended ? (
              <ShieldCheck className="w-3.5 h-3.5 text-[var(--ok)]" />
            ) : (
              <ShieldAlert className="w-3.5 h-3.5 text-[var(--warn)]" />
            )}
          </Button>
          <Link to={`/servers/${s.id}`}>
            <Button size="xs" variant="ghost" title="Manage server">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Button
            size="xs"
            variant="ghost"
            className="text-[var(--crit)] hover:bg-[var(--crit-wash)]"
            onClick={() => destroyServer(s)}
            title="Destroy server"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        meta={
          <>
            <span>Control Plane</span>
            <span aria-hidden="true">·</span>
            <span>{servers.length} workloads</span>
          </>
        }
        title="Fleet Directory"
        subtitle="Inspect, restrict, or remove virtual machines and containers across all operators."
        actions={
          <>
            <Link to="/admin/assign">
              <Button variant="secondary" size="sm">Import guest</Button>
            </Link>
            <Link to="/admin/create-vps">
              <Button variant="primary" size="sm">
                <Plus className="w-3.5 h-3.5" />
                <span>New instance</span>
              </Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="p-6"><Skeleton className="h-80 w-full" /></div>
      ) : (
        <div className="flex-1">
          <LedgerTable
            rows={visibleServers}
            columns={columns}
            rowKey={(s) => s.id}
            searchText={(s) => `${s.name} ${s.vmid} ${s.username || ""} ${s.pve_node || s.node_name || ""}`}
            searchPlaceholder="Filter name, ID, owner, hypervisor…"
            defaultSortKey="vmid"
            emptyTitle="No matching workloads"
            emptyDescription="Deploy a new instance or import an existing guest."
            toolbarExtra={
              <div className="flex items-center gap-0.5 rounded-lg overflow-hidden border border-[var(--rule)] bg-[var(--sheet-alt)] p-0.5 text-xs shrink-0">
                {(["all", "running", "stopped", "suspended"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setFilterState(k)}
                    className={`px-2.5 h-7 rounded-md cursor-pointer capitalize transition-colors ${
                      filterState === k
                        ? "bg-[var(--signal)] text-white font-medium"
                        : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {k === "suspended" ? "restricted" : k}
                  </button>
                ))}
              </div>
            }
          />
        </div>
      )}
    </div>
  );
}
