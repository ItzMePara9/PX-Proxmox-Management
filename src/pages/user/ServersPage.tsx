import { useCallback, useEffect, useMemo, useState } from "react";
import { Play, Square, RotateCw, Power, TerminalSquare, ArrowUpRight, RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link } from "../../lib/router";
import { api } from "../../lib/api";
import type { ServerItem } from "../../lib/types";
import {
  formatBytes,
  formatPercent,
  formatUptime,
  statusLabel,
  statusTone,
} from "../../lib/format";
import {
  Button,
  GaugeBar,
  PageHeader,
  SegmentedTabs,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

type FilterKey = "all" | "running" | "stopped" | "qemu" | "lxc" | "suspended";

export function ServersPage() {
  const { socket, toast, confirm } = useApp();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterKey>("all");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<{ servers: ServerItem[] }>("/api/dashboard");
      const list = Array.isArray(data.servers) ? data.servers : [];
      setServers(list);
      setSelectedId((prev) => (prev && list.some((s) => s.id === prev) ? prev : list[0]?.id ?? null));
    } catch (err: any) {
      toast("Failed to load workloads", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!socket) return;
    const onBatch = (stats: Array<Partial<ServerItem> & { id: number }>) => {
      if (!Array.isArray(stats)) return;
      setServers((prev) =>
        prev.map((srv) => {
          const hit = stats.find((x) => Number(x.id) === Number(srv.id));
          return hit ? { ...srv, ...hit } : srv;
        })
      );
    };
    const onChanged = () => load();
    socket.on("vps:batch_stats", onBatch);
    socket.on("vps:list_changed", onChanged);
    return () => {
      socket.off("vps:batch_stats", onBatch);
      socket.off("vps:list_changed", onChanged);
    };
  }, [socket, load]);

  const filtered = useMemo(() => {
    return servers.filter((s) => {
      if (filter === "running" && (s.status !== "running" || s.is_suspended)) return false;
      if (filter === "stopped" && s.status !== "stopped") return false;
      if (filter === "qemu" && s.type !== "qemu") return false;
      if (filter === "lxc" && s.type !== "lxc") return false;
      if (filter === "suspended" && !s.is_suspended) return false;
      return true;
    });
  }, [servers, filter]);

  const selected = useMemo(
    () => filtered.find((s) => s.id === selectedId) || filtered[0] || null,
    [filtered, selectedId]
  );

  const runAction = async (srv: ServerItem, action: "start" | "stop" | "shutdown" | "reboot") => {
    if (action === "stop") {
      const ok = await confirm({
        title: `Force stop ${srv.name}?`,
        description: `Workload ${srv.vmid} powers off immediately without graceful guest shutdown.`,
        confirmLabel: "Force stop",
        danger: true,
      });
      if (!ok) return;
    }
    setBusyAction(action);
    try {
      await api.post(`/api/servers/${srv.id}/action`, { action });
      toast(`Sent ${action} to ${srv.name}`, { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Power command failed", { description: err?.message, tone: "error" });
    } finally {
      setBusyAction(null);
    }
  };

  const columns: LedgerColumn<ServerItem>[] = [
    {
      key: "vmid",
      header: "ID",
      sortValue: (r) => Number(r.vmid),
      render: (r) => <span className="font-mono text-xs text-[var(--ink-muted)] tabular-nums">{r.vmid}</span>,
    },
    {
      key: "name",
      header: "Workload",
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <div className="font-medium text-[var(--ink)]">{r.name}</div>
          <div className="text-[11px] text-[var(--ink-muted)]">
            {r.type === "qemu" ? "KVM" : "LXC"} · {r.pve_node || r.node_name || "—"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "State",
      sortValue: (r) => statusLabel(r.status, r.is_suspended),
      render: (r) => (
        <StatusCode
          tone={statusTone(r.status, r.is_suspended)}
          label={statusLabel(r.status, r.is_suspended)}
        />
      ),
    },
    {
      key: "cpu",
      header: "CPU",
      align: "right",
      sortValue: (r) => Number(r.cpu || 0),
      render: (r) => <span className="font-mono text-xs tabular-nums">{formatPercent(r.cpu, true)}</span>,
    },
    {
      key: "mem",
      header: "Memory",
      align: "right",
      className: "hidden sm:table-cell",
      sortValue: (r) => Number(r.mem || 0),
      render: (r) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          {formatBytes(r.mem)}
        </span>
      ),
    },
  ];

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        meta={
          <>
            <span>Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{servers.length} assigned</span>
          </>
        }
        title="Workloads"
        subtitle="Inspect live telemetry, launch consoles, and issue power actions on your virtual machines and containers."
        actions={
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        }
      />

      <SegmentedTabs<FilterKey>
        value={filter}
        onChange={setFilter}
        tabs={[
          { id: "all", label: "All", count: servers.length },
          { id: "running", label: "Active", count: servers.filter((s) => s.status === "running" && !s.is_suspended).length },
          { id: "stopped", label: "Stopped", count: servers.filter((s) => s.status === "stopped").length },
          { id: "qemu", label: "KVM", count: servers.filter((s) => s.type === "qemu").length },
          { id: "lxc", label: "LXC", count: servers.filter((s) => s.type === "lxc").length },
          { id: "suspended", label: "Restricted", count: servers.filter((s) => s.is_suspended).length },
        ]}
      />

      {loading ? (
        <div className="p-6">
          <Skeleton className="h-96 w-full" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] flex-1 min-w-0">
          <div className="lg:border-r lg:border-[var(--rule)] min-w-0">
            <LedgerTable
              rows={filtered}
              columns={columns}
              rowKey={(r) => r.id}
              selectedKey={selected?.id ?? null}
              onRowClick={(r) => setSelectedId(r.id)}
              defaultSortKey="vmid"
              searchPlaceholder="Search hostname, ID, hypervisor…"
              searchText={(r) => `${r.name} ${r.vmid} ${r.pve_node || ""} ${r.node_name || ""}`}
              emptyTitle="No matching workloads"
              emptyDescription="Adjust the active filter or search term."
            />
          </div>

          {/* Live Workload Inspector */}
          <aside className="border-t lg:border-t-0 border-[var(--rule)] min-w-0 px-surface-alt">
            {selected ? (
              <div className="lg:sticky lg:top-[56px] divide-y divide-[var(--rule)]">
                <div className="px-6 py-5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                    <span className="font-mono">
                      {selected.type === "qemu" ? "KVM" : "LXC"} · {selected.vmid}
                    </span>
                    <StatusCode
                      tone={statusTone(selected.status, selected.is_suspended)}
                      label={statusLabel(selected.status, selected.is_suspended)}
                    />
                  </div>
                  <h2 className="font-display text-xl font-bold text-[var(--ink)] mt-1.5 truncate">
                    {selected.name}
                  </h2>
                  <div className="flex items-center gap-2 mt-4">
                    <Link to={`/servers/${selected.id}`} className="flex-1">
                      <Button variant="primary" size="sm" className="w-full">
                        <span>Manage</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </Button>
                    </Link>
                    <Link to={`/servers/${selected.id}?tab=console`}>
                      <Button variant="secondary" size="sm">
                        <TerminalSquare className="w-3.5 h-3.5" />
                        <span>Console</span>
                      </Button>
                    </Link>
                  </div>
                </div>

                <div className="px-6 py-4 space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--ink-muted)]">Processor</span>
                      <span className="font-mono tabular-nums text-[var(--ink)]">
                        {formatPercent(selected.cpu, true)}
                      </span>
                    </div>
                    <GaugeBar value={Number(selected.cpu || 0) * 100} max={100} />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1.5">
                      <span className="text-[var(--ink-muted)]">Memory</span>
                      <span className="font-mono tabular-nums text-[var(--ink)]">
                        {formatBytes(selected.mem)} / {formatBytes(selected.maxmem)}
                      </span>
                    </div>
                    <GaugeBar value={Number(selected.mem || 0)} max={Number(selected.maxmem || 0)} />
                  </div>
                </div>

                <dl className="divide-y divide-[var(--rule)] text-xs">
                  {[
                    ["Hypervisor", selected.pve_node || selected.node_name || "—"],
                    ["Site", selected.node_location || "Default"],
                    ["Uptime", formatUptime(selected.uptime)],
                    ["Image", selected.provision_mode || selected.os_type || "Standard"],
                    ["Owner", selected.username || "—"],
                  ].map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between px-6 py-2.5 gap-3">
                      <dt className="text-[var(--ink-muted)]">{k}</dt>
                      <dd className="font-mono text-xs text-[var(--ink)] truncate">{v}</dd>
                    </div>
                  ))}
                </dl>

                <div className="px-6 py-5">
                  <div className="text-xs font-medium text-[var(--ink-muted)] mb-2.5">Power controls</div>
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" variant="secondary" disabled={Boolean(busyAction)} onClick={() => runAction(selected, "start")}>
                      <Play className="w-3.5 h-3.5 text-[var(--ok)]" />
                      <span>Start</span>
                    </Button>
                    <Button size="sm" variant="secondary" disabled={Boolean(busyAction)} onClick={() => runAction(selected, "reboot")}>
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>Reboot</span>
                    </Button>
                    <Button size="sm" variant="secondary" disabled={Boolean(busyAction)} onClick={() => runAction(selected, "shutdown")}>
                      <Power className="w-3.5 h-3.5 text-[var(--warn)]" />
                      <span>Shutdown</span>
                    </Button>
                    <Button size="sm" variant="danger" disabled={Boolean(busyAction)} onClick={() => runAction(selected, "stop")}>
                      <Square className="w-3.5 h-3.5" />
                      <span>Force Stop</span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-6 text-xs text-[var(--ink-muted)]">Select a workload to inspect details.</div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
