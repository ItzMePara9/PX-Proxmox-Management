import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, ArrowUpRight } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link, useRouter } from "../../lib/router";
import { api } from "../../lib/api";
import type { AuditLogItem, ServerItem } from "../../lib/types";
import {
  formatBytes,
  formatPercent,
  formatRelativeTime,
  formatUptime,
  statusLabel,
  statusTone,
} from "../../lib/format";
import {
  Button,
  GaugeBar,
  PageHeader,
  SectionBand,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function OverviewPage() {
  const { user, socket, toast } = useApp();
  const { navigate } = useRouter();
  const [servers, setServers] = useState<ServerItem[]>([]);
  const [activity, setActivity] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const data = await api.get<{ servers: ServerItem[]; recentActivity?: AuditLogItem[] }>("/api/dashboard");
      setServers(Array.isArray(data.servers) ? data.servers : []);
      setActivity(Array.isArray(data.recentActivity) ? data.recentActivity : []);
    } catch (err: any) {
      toast("Unable to load pulse", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    load(false);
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
    const onChanged = () => load(false);
    socket.on("vps:batch_stats", onBatch);
    socket.on("vps:list_changed", onChanged);
    return () => {
      socket.off("vps:batch_stats", onBatch);
      socket.off("vps:list_changed", onChanged);
    };
  }, [socket, load]);

  const summary = useMemo(() => {
    const running = servers.filter((s) => s.status === "running" && !s.is_suspended).length;
    const stopped = servers.filter((s) => s.status === "stopped").length;
    const suspended = servers.filter((s) => s.is_suspended).length;
    const qemu = servers.filter((s) => s.type === "qemu").length;
    const lxc = servers.filter((s) => s.type === "lxc").length;
    const memUsed = servers.reduce((a, s) => a + Number(s.mem || 0), 0);
    const memTotal = servers.reduce((a, s) => a + Number(s.maxmem || 0), 0);
    return { total: servers.length, running, stopped, suspended, qemu, lxc, memUsed, memTotal };
  }, [servers]);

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
        <div className="min-w-0">
          <span className="font-medium text-[var(--ink)]">{r.name}</span>
          <span className="ml-2 text-[11px] text-[var(--ink-muted)]">
            {r.type === "qemu" ? "KVM" : "LXC"}
          </span>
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
      key: "node",
      header: "Hypervisor",
      className: "hidden sm:table-cell",
      sortValue: (r) => r.pve_node || r.node_name || "",
      render: (r) => (
        <span className="font-mono text-xs text-[var(--ink-secondary)]">
          {r.pve_node || r.node_name || "—"}
        </span>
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
      className: "hidden md:table-cell",
      sortValue: (r) => Number(r.mem || 0),
      render: (r) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          {formatBytes(r.mem)} / {formatBytes(r.maxmem)}
        </span>
      ),
    },
    {
      key: "uptime",
      header: "Uptime",
      align: "right",
      className: "hidden lg:table-cell",
      sortValue: (r) => Number(r.uptime || 0),
      render: (r) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">
          {formatUptime(r.uptime)}
        </span>
      ),
    },
  ];

  const memPct =
    summary.memTotal > 0 ? Math.round((summary.memUsed / summary.memTotal) * 100) : 0;

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        meta={
          <>
            <span>Workspace</span>
            <span aria-hidden="true">·</span>
            <span>{user?.username || "Operator"}</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{user?.role || "member"}</span>
          </>
        }
        title="Pulse"
        subtitle="Real-time footprint of your assigned compute workloads and recent operations."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </Button>
            <Link to="/servers">
              <Button variant="primary" size="sm">
                <span>Open workloads</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      {/* Clean 4-Metric Capacity Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--rule)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
        <div className="px-5 sm:px-7 py-5">
          <div className="text-xs text-[var(--ink-muted)]">Assigned workloads</div>
          <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)] mt-1">
            {loading ? "—" : summary.total}
          </div>
          <div className="text-[11.5px] text-[var(--ink-muted)] mt-1">
            {summary.qemu} virtual machines · {summary.lxc} containers
          </div>
        </div>

        <div className="px-5 sm:px-7 py-5">
          <div className="text-xs text-[var(--ink-muted)]">Active now</div>
          <div className="font-display text-3xl font-bold tabular-nums text-[var(--ok)] mt-1">
            {loading ? "—" : summary.running}
          </div>
          <div className="text-[11.5px] text-[var(--ink-muted)] mt-1">
            {summary.stopped} powered off
          </div>
        </div>

        <div className="px-5 sm:px-7 py-5">
          <div className="text-xs text-[var(--ink-muted)]">Restricted</div>
          <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)] mt-1">
            {loading ? "—" : summary.suspended}
          </div>
          <div className="text-[11.5px] text-[var(--ink-muted)] mt-1">
            {summary.suspended > 0 ? "Action required" : "No holds active"}
          </div>
        </div>

        <div className="px-5 sm:px-7 py-5">
          <div className="flex items-baseline justify-between gap-2 text-xs text-[var(--ink-muted)]">
            <span>Memory usage</span>
            <span className="font-mono tabular-nums text-[var(--ink)]">{memPct}%</span>
          </div>
          <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)] mt-1.5">
            {formatBytes(summary.memUsed)}
          </div>
          <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5">
            of {formatBytes(summary.memTotal)} allocated
          </div>
          <GaugeBar value={summary.memUsed} max={summary.memTotal} className="mt-2.5" />
        </div>
      </div>

      {/* Main Split: Workloads Table + Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_0.55fr] flex-1 min-w-0">
        <div className="xl:border-r xl:border-[var(--rule)] min-w-0 flex flex-col">
          <SectionBand
            index="01"
            title="Active workloads"
            meta={`${servers.length} assigned`}
            className="border-b-0 flex-1"
          >
            {loading ? (
              <div className="p-6 space-y-2.5">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </div>
            ) : (
              <LedgerTable
                rows={servers}
                columns={columns}
                rowKey={(r) => r.id}
                defaultSortKey="vmid"
                searchPlaceholder="Filter hostname, ID, hypervisor…"
                searchText={(r) => `${r.name} ${r.vmid} ${r.pve_node || ""} ${r.node_name || ""}`}
                onRowClick={(r) => navigate(`/servers/${r.id}`)}
                emptyTitle="No workloads assigned"
                emptyDescription="Virtual machines and containers allocated to your profile will appear here."
              />
            )}
          </SectionBand>
        </div>

        <aside className="min-w-0 border-t xl:border-t-0 border-[var(--rule)]">
          <SectionBand index="02" title="Recent activity" meta="latest 8" className="border-b-0">
            {loading ? (
              <div className="p-5 space-y-2.5">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : activity.length === 0 ? (
              <div className="px-6 py-10 text-xs text-[var(--ink-muted)]">No recent events recorded.</div>
            ) : (
              <ul className="divide-y divide-[var(--rule)]">
                {activity.map((item, i) => (
                  <li key={i} className="px-5 py-3.5 hover:bg-[var(--sheet-hover)] transition-colors">
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--ink)] truncate">{item.action}</span>
                      <span className="font-mono text-[10.5px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                        {formatRelativeTime(item.created_at)}
                      </span>
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5 line-clamp-2">
                      {item.details}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionBand>
        </aside>
      </div>
    </div>
  );
}
