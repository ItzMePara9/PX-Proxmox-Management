import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link } from "../../lib/router";
import { api } from "../../lib/api";
import { formatBytes, formatPercent, formatUptime, statusLabel, statusTone } from "../../lib/format";
import {
  Button,
  GaugeBar,
  PageHeader,
  SegmentedTabs,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";
import { RrdChart } from "../../components/ui/RrdChart";
import { XtermConsole } from "../../components/console/XtermConsole";

type NodeTab = "overview" | "vms" | "storage" | "network" | "shell";

export function AdminNodeDetailPage({ nodeId }: { nodeId: number }) {
  const { toast } = useApp();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<NodeTab>("overview");

  const load = useCallback(async () => {
    try {
      const res = await api.get(`/api/admin/nodes/${nodeId}/details`);
      setData(res);
    } catch (err: any) {
      toast("Failed to load node details", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [nodeId, toast]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <Skeleton className="h-96 w-full" />;
  const n = data?.node;
  const st = data?.status || {};
  const rrd = Array.isArray(data?.rrd) ? data.rrd : [];
  const vms: any[] = Array.isArray(data?.vms) ? data.vms : [];
  const storage: any[] = Array.isArray(data?.storage) ? data.storage : [];
  const network: any[] = Array.isArray(data?.network) ? data.network : [];

  const vmColumns: LedgerColumn<any>[] = [
    {
      key: "vmid",
      header: "VMID",
      sortValue: (v) => Number(v.vmid || 0),
      render: (v) => <span className="font-mono text-xs tabular-nums text-[var(--ink-muted)]">{v.vmid}</span>,
    },
    {
      key: "name",
      header: "Guest",
      sortValue: (v) => v.name || "",
      render: (v) => (
        <div>
          <div className="font-medium text-xs text-[var(--ink)]">{v.name}</div>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">{v.type?.toUpperCase()}</div>
        </div>
      ),
    },
    {
      key: "status",
      header: "State",
      sortValue: (v) => v.status || "",
      render: (v) => <StatusCode tone={statusTone(v.status)} label={statusLabel(v.status)} />,
    },
    {
      key: "cpu",
      header: "CPU",
      align: "right",
      sortValue: (v) => Number(v.cpu || 0),
      render: (v) => <span className="font-mono text-xs tabular-nums">{formatPercent(v.cpu, true)}</span>,
    },
    {
      key: "mem",
      header: "Memory",
      align: "right",
      sortValue: (v) => Number(v.mem || 0),
      render: (v) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          {formatBytes(v.mem)} / {formatBytes(v.maxmem)}
        </span>
      ),
    },
    {
      key: "panel",
      header: "Mapping",
      align: "right",
      render: (v) =>
        v.assignedServerId ? (
          <Link to={`/servers/${v.assignedServerId}`} className="font-mono text-xs text-[var(--signal-ink)] hover:underline">
            Open →
          </Link>
        ) : (
          <span className="font-mono text-[11px] text-[var(--ink-muted)]">unassigned</span>
        ),
    },
  ];

  const storageColumns: LedgerColumn<any>[] = [
    {
      key: "storage",
      header: "Pool",
      sortValue: (s) => s.storage || "",
      render: (s) => <span className="font-mono text-xs font-semibold text-[var(--ink)]">{s.storage}</span>,
    },
    {
      key: "type",
      header: "Driver",
      sortValue: (s) => s.type || "",
      render: (s) => <span className="font-mono text-xs text-[var(--ink-muted)]">{s.type}</span>,
    },
    {
      key: "usage",
      header: "Allocation",
      sortValue: (s) => (s.total ? Number(s.used || 0) / Number(s.total) : 0),
      render: (s) => (
        <div className="w-48">
          <div className="font-mono text-[11px] tabular-nums text-[var(--ink-secondary)]">
            {formatBytes(s.used)} / {formatBytes(s.total)}
          </div>
          <GaugeBar value={Number(s.used || 0)} max={Number(s.total || 0)} className="mt-1" />
        </div>
      ),
    },
    {
      key: "content",
      header: "Content",
      align: "right",
      render: (s) => <span className="font-mono text-[11px] text-[var(--ink-muted)]">{s.content}</span>,
    },
  ];

  const networkColumns: LedgerColumn<any>[] = [
    {
      key: "iface",
      header: "Interface",
      sortValue: (i) => i.iface || "",
      render: (i) => <span className="font-mono text-xs font-semibold text-[var(--ink)]">{i.iface}</span>,
    },
    {
      key: "type",
      header: "Type",
      sortValue: (i) => i.type || "",
      render: (i) => <span className="font-mono text-xs text-[var(--ink-muted)]">{i.type}</span>,
    },
    {
      key: "cidr",
      header: "CIDR / Address",
      render: (i) => <span className="font-mono text-xs text-[var(--ink-secondary)]">{i.cidr || i.address || "—"}</span>,
    },
    {
      key: "bridge_ports",
      header: "Bridge ports",
      render: (i) => <span className="font-mono text-xs text-[var(--ink-muted)]">{i.bridge_ports || "—"}</span>,
    },
  ];

  return (
    <div>
      {/* Breadcrumb strip */}
      <div className="px-4 lg:px-6 h-9 flex items-center gap-2 border-b border-[var(--rule)] bg-[var(--sheet-alt)] font-mono text-[11px] text-[var(--ink-muted)]">
        <Link to="/admin/nodes" className="inline-flex items-center gap-1 hover:text-[var(--ink)]">
          <ArrowLeft className="w-3 h-3" />
          <span>Nodes</span>
        </Link>
        <span>/</span>
        <span className="text-[var(--ink)]">{n?.name || `node-${nodeId}`}</span>
      </div>

      <PageHeader
        meta={`${data?.pveNode || n?.name || "node"} · ${n?.host}:${n?.port} · PVE ${data?.version?.version || "—"}`}
        title={n?.name || `Node #${nodeId}`}
        actions={
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </Button>
        }
      />

      <SegmentedTabs<NodeTab>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "vms", label: "Guests", count: vms.length },
          { id: "storage", label: "Storage", count: storage.length },
          { id: "network", label: "Network", count: network.length },
          { id: "shell", label: "Root Shell" },
        ]}
      />

      {tab === "overview" && (
        <div>
          <div className="grid grid-cols-2 lg:grid-cols-4 bg-[var(--sheet)] border-b border-[var(--rule)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
            <div className="px-4 lg:px-6 py-4">
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">CPU load</div>
              <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {formatPercent(st.cpu ?? data?.clusterInfo?.cpu, true)}
              </div>
              <GaugeBar value={Number(st.cpu ?? data?.clusterInfo?.cpu ?? 0) * 100} max={100} className="mt-2" />
            </div>
            <div className="px-4 lg:px-6 py-4">
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">Memory</div>
              <div className="font-display text-lg font-bold tabular-nums text-[var(--ink)] mt-1">
                {formatBytes(st.memory?.used ?? data?.clusterInfo?.mem)}
              </div>
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">
                / {formatBytes(st.memory?.total ?? data?.clusterInfo?.maxmem)}
              </div>
              <GaugeBar
                value={Number(st.memory?.used ?? data?.clusterInfo?.mem ?? 0)}
                max={Number(st.memory?.total ?? data?.clusterInfo?.maxmem ?? 0)}
                className="mt-2"
              />
            </div>
            <div className="px-4 lg:px-6 py-4">
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">Guests running</div>
              <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {data?.vmSummary?.running ?? 0}
                <span className="text-xs font-mono font-normal text-[var(--ink-muted)] ml-1.5">
                  / {data?.vmSummary?.total ?? 0}
                </span>
              </div>
            </div>
            <div className="px-4 lg:px-6 py-4">
              <div className="font-mono text-[11px] text-[var(--ink-muted)]">Uptime</div>
              <div className="font-display text-2xl font-bold tabular-nums text-[var(--ink)] mt-1">
                {formatUptime(st.uptime ?? data?.clusterInfo?.uptime)}
              </div>
              <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-0.5 truncate">
                {st.kversion ? st.kversion.split(" ").slice(0, 2).join(" ") : "kernel"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)] bg-[var(--sheet)] min-w-0">
            <div className="p-4 lg:p-6 min-w-0">
              <RrdChart
                title="Host CPU"
                data={rrd.map((p: any) => ({ time: p.time, value: Number(p.cpu || 0) * 100 }))}
                color="var(--signal)"
              />
            </div>
            <div className="p-4 lg:p-6 min-w-0">
              <RrdChart
                title="Host memory"
                data={rrd.map((p: any) => ({ time: p.time, value: Number(p.memused || p.mem || 0) }))}
                formatValue={(v) => formatBytes(v)}
                color="var(--ok)"
              />
            </div>
          </div>
        </div>
      )}

      {tab === "vms" && (
        <div className="border-b border-[var(--rule)]">
          <LedgerTable
            rows={vms}
            columns={vmColumns}
            rowKey={(v) => v.vmid}
            searchText={(v) => `${v.name} ${v.vmid} ${v.type} ${v.status}`}
            searchPlaceholder="Filter guests…"
            defaultSortKey="vmid"
          />
        </div>
      )}

      {tab === "storage" && (
        <div className="border-b border-[var(--rule)]">
          <LedgerTable
            rows={storage}
            columns={storageColumns}
            rowKey={(s) => s.storage}
            searchText={(s) => `${s.storage} ${s.type} ${s.content}`}
            searchPlaceholder="Filter storage pools…"
            defaultSortKey="storage"
          />
        </div>
      )}

      {tab === "network" && (
        <div className="border-b border-[var(--rule)]">
          <LedgerTable
            rows={network}
            columns={networkColumns}
            rowKey={(i) => i.iface}
            searchText={(i) => `${i.iface} ${i.type} ${i.cidr || ""} ${i.address || ""}`}
            searchPlaceholder="Filter interfaces…"
            defaultSortKey="iface"
          />
        </div>
      )}

      {tab === "shell" && (
        <div className="p-4 lg:p-6 bg-[var(--canvas)]">
          <XtermConsole
            title={`root@${data?.pveNode || n?.name}`}
            sessionEndpoint={`/api/admin/nodes/${nodeId}/shell`}
            wsPath="/ws/node-shell"
            body={{ pveNode: data?.pveNode }}
            heightClass="h-[580px]"
          />
        </div>
      )}
    </div>
  );
}
