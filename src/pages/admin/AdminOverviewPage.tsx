import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ArrowUpRight, AlertTriangle, Check } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link } from "../../lib/router";
import { api } from "../../lib/api";
import type { AdminOverviewData } from "../../lib/types";
import {
  formatBytes,
  formatPercent,
  formatRelativeTime,
  formatUptime,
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

type HealthRow = AdminOverviewData["nodeHealth"][number];

export function AdminOverviewPage() {
  const { socket, toast } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await api.get<AdminOverviewData>("/api/admin/overview");
      setData(res);
    } catch (err: any) {
      toast("Failed to load datacenter summary", { description: err?.message, tone: "error" });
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
    const onAlert = () => load(false);
    socket.on("node_health_alert", onAlert);
    socket.on("vps:list_changed", onAlert);
    return () => {
      socket.off("node_health_alert", onAlert);
      socket.off("vps:list_changed", onAlert);
    };
  }, [socket, load]);

  const clearAlerts = async () => {
    try {
      await api.post("/api/admin/overview/clear-alerts", {});
      toast("Notices cleared", { tone: "ok" });
      load(true);
    } catch (err: any) {
      toast("Failed to clear notices", { description: err?.message, tone: "error" });
    }
  };

  const hasAlerts =
    (data?.offlineNodes?.length || 0) > 0 ||
    (data?.failedTasks?.length || 0) > 0 ||
    (data?.depletedTemplates?.length || 0) > 0 ||
    (data?.errorAuditLogs?.length || 0) > 0;

  const nodeColumns: LedgerColumn<HealthRow>[] = [
    {
      key: "name",
      header: "Hypervisor",
      sortValue: (n) => n.name,
      render: (n) => (
        <div className="min-w-0">
          <Link
            to={`/admin/nodes/${n.id}`}
            className="font-medium text-[13px] text-[var(--ink)] hover:text-[var(--signal-ink)]"
          >
            {n.name}
          </Link>
          <div className="text-[11px] text-[var(--ink-muted)] truncate">
            {n.location || "Primary site"}
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Health",
      sortValue: (n) => n.status || "",
      render: (n) => <StatusCode tone={statusTone(n.status)} label={n.status || "unknown"} />,
    },
    {
      key: "cpu",
      header: "CPU",
      sortValue: (n) => Number(n.cpu || 0),
      render: (n) => {
        const val = Number(n.cpu || 0) * 100;
        return (
          <div className="w-24">
            <div className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
              {n.status === "online" ? formatPercent(n.cpu, true) : "—"}
            </div>
            <GaugeBar value={val} max={100} className="mt-1" />
          </div>
        );
      },
    },
    {
      key: "mem",
      header: "Memory",
      sortValue: (n) => (n.maxmem ? Number(n.mem || 0) / Number(n.maxmem) : 0),
      render: (n) => (
        <div className="w-32">
          <div className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
            {n.maxmem ? `${formatBytes(n.mem)} / ${formatBytes(n.maxmem)}` : "—"}
          </div>
          <GaugeBar value={Number(n.mem || 0)} max={Number(n.maxmem || 0)} className="mt-1" />
        </div>
      ),
    },
    {
      key: "uptime",
      header: "Uptime",
      align: "right",
      sortValue: (n) => Number(n.uptime || 0),
      render: (n) => (
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          {formatUptime(n.uptime)}
        </span>
      ),
    },
  ];

  const memPct =
    data?.capacity?.memTotal && data.capacity.memTotal > 0
      ? ((data.capacity.memUsed / data.capacity.memTotal) * 100).toFixed(1)
      : "0.0";

  const alertCount =
    (data?.offlineNodes?.length || 0) +
    (data?.depletedTemplates?.length || 0) +
    Math.min(5, data?.failedTasks?.length || 0);

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        meta={
          <>
            <span>Control Plane</span>
            <span aria-hidden="true">·</span>
            <span>Datacenter</span>
            {data?.version?.latest && data.version.latest !== data.version.installed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[var(--warn)]">Update {data.version.latest} available</span>
              </>
            )}
          </>
        }
        title="Datacenter"
        subtitle="Pooled hypervisor health, memory utilization, address inventory, and governance activity."
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => load(true)} disabled={refreshing}>
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </Button>
            <Link to="/admin/create-vps">
              <Button variant="primary" size="sm">
                <span>New instance</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </>
        }
      />

      {loading ? (
        <div className="p-6 space-y-4">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-72 w-full" />
        </div>
      ) : data ? (
        <>
          {/* Clean 5-Column Resource Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 border-b border-[var(--rule)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
            <div className="px-5 py-5">
              <div className="text-xs text-[var(--ink-muted)]">Hypervisors online</div>
              <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {data.enabledNodes}
                <span className="text-sm font-mono font-normal text-[var(--ink-muted)] ml-1.5">
                  / {data.nodes}
                </span>
              </div>
              <div className="text-[11.5px] mt-1">
                {data.offlineNodes.length > 0 ? (
                  <span className="text-[var(--crit)]">{data.offlineNodes.length} unreachable</span>
                ) : (
                  <span className="text-[var(--ok)]">All reachable</span>
                )}
              </div>
            </div>

            <div className="px-5 py-5">
              <div className="text-xs text-[var(--ink-muted)]">Fleet workloads</div>
              <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {data.servers}
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)] mt-1">
                {data.suspendedServers} restricted
              </div>
            </div>

            <div className="px-5 py-5">
              <div className="text-xs text-[var(--ink-muted)]">Active operators</div>
              <div className="font-display text-3xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {data.activeUsers}
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)] mt-1">
                {data.disabledUsers} disabled
              </div>
            </div>

            <div className="px-5 py-5">
              <div className="flex items-baseline justify-between text-xs text-[var(--ink-muted)]">
                <span>Memory pool</span>
                <span className="font-mono tabular-nums text-[var(--ink)]">{memPct}%</span>
              </div>
              <div className="font-display text-xl font-bold tabular-nums text-[var(--ink)] mt-1.5">
                {formatBytes(data.capacity.memUsed)}
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)]">
                of {formatBytes(data.capacity.memTotal)}
              </div>
              <GaugeBar value={data.capacity.memUsed} max={data.capacity.memTotal} className="mt-2.5" />
            </div>

            <div className="px-5 py-5 col-span-2 lg:col-span-1">
              <div className="text-xs text-[var(--ink-muted)]">Free addresses</div>
              <div className="font-display text-xl font-bold tabular-nums text-[var(--ink)] mt-1.5">
                {data.capacity.availableIps}
                <span className="text-xs font-normal text-[var(--ink-muted)] ml-1.5">available</span>
              </div>
              <div className="text-[11.5px] text-[var(--ink-muted)]">
                {data.capacity.totalIps} total · {data.capacity.templatesCount} images
              </div>
              <GaugeBar
                value={data.capacity.totalIps - data.capacity.availableIps}
                max={data.capacity.totalIps}
                className="mt-2.5"
              />
            </div>
          </div>

          {/* 01 Operational Notices */}
          <SectionBand
            index="01"
            title={hasAlerts ? "Attention needed" : "System health"}
            meta={hasAlerts ? `${alertCount} open items` : "nominal"}
            actions={
              hasAlerts ? (
                <Button size="xs" variant="secondary" onClick={clearAlerts}>
                  Clear notices
                </Button>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ok)]">
                  <Check className="w-3.5 h-3.5" />
                  Healthy
                </span>
              )
            }
          >
            {hasAlerts ? (
              <div className="divide-y divide-[var(--rule)] text-xs">
                {data.offlineNodes.map((n) => (
                  <div key={`n-${n.id}`} className="px-5 sm:px-7 py-3 flex items-center justify-between gap-4 hover:bg-[var(--sheet-hover)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--crit)] shrink-0" />
                      <span className="font-medium text-[var(--crit)] shrink-0">Hypervisor offline</span>
                      <span className="text-[var(--ink)] truncate">
                        {n.name} · {n.message || n.reason || "unreachable"}
                      </span>
                    </div>
                    <Link to={`/admin/nodes/${n.id}`} className="text-xs font-medium text-[var(--signal-ink)] hover:underline shrink-0">
                      Inspect →
                    </Link>
                  </div>
                ))}
                {data.depletedTemplates.map((t) => (
                  <div key={`t-${t.id}`} className="px-5 sm:px-7 py-3 flex items-center justify-between gap-4 hover:bg-[var(--sheet-hover)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-[var(--warn)] shrink-0" />
                      <span className="font-medium text-[var(--warn)] shrink-0">Subnet exhausted</span>
                      <span className="text-[var(--ink)] truncate">
                        {t.name} ({t.total_ips} allocated)
                      </span>
                    </div>
                    <Link to="/admin/templates" className="text-xs font-medium text-[var(--signal-ink)] hover:underline shrink-0">
                      Manage →
                    </Link>
                  </div>
                ))}
                {data.failedTasks.slice(0, 5).map((task, idx) => (
                  <div key={`ft-${idx}`} className="px-5 sm:px-7 py-3 flex items-center justify-between gap-4 hover:bg-[var(--sheet-hover)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-medium text-[var(--crit)] shrink-0">Job failed</span>
                      <span className="text-[var(--ink-secondary)] truncate">
                        {task.node_name || task.node} · {task.type} · {task.status}
                      </span>
                    </div>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)] shrink-0">
                      {formatRelativeTime(task.starttime)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-5 sm:px-7 py-3.5 text-xs text-[var(--ink-muted)]">
                All registered hypervisors, background jobs, and address pools are reporting normally.
              </div>
            )}
          </SectionBand>

          {/* 02 Hypervisor Fleet + 03 Activity Log */}
          <div className="grid grid-cols-1 xl:grid-cols-[1.35fr_0.65fr] divide-y xl:divide-y-0 xl:divide-x divide-[var(--rule)] flex-1 min-w-0">
            <SectionBand
              index="02"
              title="Hypervisors"
              meta={`${data.nodeHealth.length} registered`}
              className="border-b-0"
              actions={
                <Link to="/admin/nodes" className="text-xs font-medium text-[var(--signal-ink)] hover:underline">
                  Manage hypervisors →
                </Link>
              }
            >
              <LedgerTable
                rows={data.nodeHealth}
                columns={nodeColumns}
                rowKey={(n) => n.id}
                searchText={(n) => `${n.name} ${n.location || ""} ${n.status || ""}`}
                searchPlaceholder="Filter hypervisors…"
                pageSize={12}
                defaultSortKey="name"
                emptyTitle="No hypervisors enrolled"
                emptyDescription="Register a Proxmox VE host under Hypervisors to populate datacenter telemetry."
              />
            </SectionBand>

            <SectionBand
              index="03"
              title="Activity log"
              meta="latest events"
              className="border-b-0"
              actions={
                <Link to="/admin/logs" className="text-xs font-medium text-[var(--signal-ink)] hover:underline">
                  Full log →
                </Link>
              }
            >
              {data.recentLogs.length === 0 ? (
                <div className="px-6 py-10 text-xs text-[var(--ink-muted)]">
                  No activity records yet.
                </div>
              ) : (
                <ul className="divide-y divide-[var(--rule)] max-h-[460px] overflow-y-auto">
                  {data.recentLogs.slice(0, 16).map((log, i) => (
                    <li key={log.id || i} className="px-5 py-3 text-xs hover:bg-[var(--sheet-hover)] transition-colors">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-medium text-[var(--ink)] truncate">{log.action}</span>
                        <span className="font-mono text-[10.5px] text-[var(--ink-muted)] shrink-0 tabular-nums">
                          {formatRelativeTime(log.created_at)}
                        </span>
                      </div>
                      <div className="text-[11.5px] text-[var(--ink-muted)] mt-0.5 truncate">
                        {log.username ? <span className="text-[var(--ink-secondary)]">{log.username} · </span> : null}
                        {log.details}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </SectionBand>
          </div>
        </>
      ) : null}
    </div>
  );
}
