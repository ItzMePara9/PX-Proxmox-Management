import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Play, RotateCw, Power, Square, RefreshCw, Trash2 } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link, useRouter } from "../../lib/router";
import { api } from "../../lib/api";
import {
  formatBytes,
  formatDateTime,
  formatPercent,
  formatUptime,
  statusLabel,
  statusTone,
} from "../../lib/format";
import {
  Button,
  Field,
  GaugeBar,
  Input,
  Modal,
  PageHeader,
  SectionBand,
  SegmentedTabs,
  Select,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { RrdChart } from "../../components/ui/RrdChart";
import { XtermConsole } from "../../components/console/XtermConsole";
import { NoVncConsole } from "../../components/console/NoVncConsole";

type TabId = "overview" | "console" | "telemetry" | "config" | "netstore" | "lifecycle";

export function ServerDetailPage({ serverId }: { serverId: number }) {
  const { user, socket, toast, confirm } = useApp();
  const { navigate, search } = useRouter();
  const initialTab = new URLSearchParams(search).get("tab") as TabId | null;

  const [tab, setTab] = useState<TabId>(
    initialTab && ["overview", "console", "telemetry", "config", "netstore", "lifecycle"].includes(initialTab)
      ? initialTab
      : "overview"
  );
  const [consoleMode, setConsoleMode] = useState<"term" | "vnc">("term");
  const [timeframe, setTimeframe] = useState<"hour" | "day" | "week" | "month" | "year">("hour");
  const [statusData, setStatusData] = useState<any>(null);
  const [configData, setConfigData] = useState<Record<string, any> | null>(null);
  const [rrd, setRrd] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [reinstallOpen, setReinstallOpen] = useState(false);
  const [reinstallOpts, setReinstallOpts] = useState<any>(null);
  const [reinstallTemplate, setReinstallTemplate] = useState("");
  const [reinstallPassword, setReinstallPassword] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editHostname, setEditHostname] = useState("");
  const [editCores, setEditCores] = useState("");
  const [editMemory, setEditMemory] = useState("");
  const [renewDays, setRenewDays] = useState("30");

  const loadAll = useCallback(async () => {
    try {
      const [st, cfg] = await Promise.all([
        api.get(`/api/servers/${serverId}/status`),
        api.get(`/api/servers/${serverId}/config`).catch(() => ({ config: null })),
      ]);
      setStatusData(st);
      setConfigData(cfg?.config || cfg || null);
    } catch (err: any) {
      toast("Unable to load server details", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [serverId, toast]);

  const loadRrd = useCallback(async () => {
    try {
      const res = await api.get<{ rrd: any[] }>(`/api/servers/${serverId}/rrd?timeframe=${timeframe}`);
      setRrd(Array.isArray(res.rrd) ? res.rrd : []);
    } catch {
      setRrd([]);
    }
  }, [serverId, timeframe]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (tab === "telemetry" || tab === "overview") loadRrd();
  }, [tab, loadRrd]);

  useEffect(() => {
    if (!socket) return;
    socket.emit("subscribe_vps", { id: serverId });
    const onStats = (payload: any) => {
      if (Number(payload?.id) === serverId) {
        setStatusData((prev: any) => (prev ? { ...prev, status: { ...(prev.status || {}), ...payload } } : prev));
      }
    };
    const onStatusChanged = (payload: any) => {
      if (Number(payload?.id) === serverId) loadAll();
    };
    socket.on("vps:stats", onStats);
    socket.on("vps:status_changed", onStatusChanged);
    socket.on("vps:suspended", onStatusChanged);
    return () => {
      socket.emit("unsubscribe_vps", { id: serverId });
      socket.off("vps:stats", onStats);
      socket.off("vps:status_changed", onStatusChanged);
      socket.off("vps:suspended", onStatusChanged);
    };
  }, [socket, serverId, loadAll]);

  const live = statusData?.status || {};
  const isSuspended = Boolean(statusData?.is_suspended);
  const name = live.name || configData?.name || configData?.hostname || `Server #${serverId}`;
  const vmid = live.vmid || configData?.vmid || serverId;

  const powerAction = async (action: "start" | "reboot" | "shutdown" | "stop" | "reset") => {
    if (action === "stop" || action === "reset") {
      const ok = await confirm({
        title: `${action === "stop" ? "Force stop" : "Hard reset"} ${name}?`,
        description: "Unsaved guest memory or filesystem buffers may be lost.",
        confirmLabel: action === "stop" ? "Force stop" : "Reset",
        danger: true,
      });
      if (!ok) return;
    }
    setBusy(action);
    try {
      await api.post(`/api/servers/${serverId}/action`, { action });
      toast(`Dispatched ${action.toUpperCase()}`, { tone: "ok" });
      loadAll();
    } catch (err: any) {
      toast("Command failed", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const toggleSuspend = async () => {
    setBusy("suspend");
    try {
      await api.post(`/api/servers/${serverId}/toggle-suspend`, {});
      toast(isSuspended ? "Server unsuspended" : "Server suspended", { tone: "ok" });
      loadAll();
    } catch (err: any) {
      toast("Failed to update suspension", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const handleRenew = async () => {
    setBusy("renew");
    try {
      await api.post(`/api/servers/${serverId}/renew`, { days: Number(renewDays) || 30 });
      toast("Expiration extended", { tone: "ok" });
      loadAll();
    } catch (err: any) {
      toast("Renewal failed", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const openReinstall = async () => {
    setReinstallOpen(true);
    try {
      const opts = await api.get(`/api/servers/${serverId}/reinstall/options`);
      setReinstallOpts(opts);
    } catch (err: any) {
      toast("Failed to load templates", { description: err?.message, tone: "error" });
    }
  };

  const submitReinstall = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirm({
      title: "Wipe & reinstall OS?",
      description: "All data on the primary disk will be permanently erased.",
      confirmLabel: "Reinstall now",
      danger: true,
    });
    if (!ok) return;
    setBusy("reinstall");
    try {
      await api.post(`/api/servers/${serverId}/reinstall`, {
        template: reinstallTemplate,
        osTemplate: reinstallTemplate,
        password: reinstallPassword,
      });
      toast("Reinstall task queued", { tone: "ok" });
      setReinstallOpen(false);
      loadAll();
    } catch (err: any) {
      toast("Reinstall failed", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const submitEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("edit");
    try {
      await api.post(`/api/servers/${serverId}/edit`, {
        name: editHostname || undefined,
        hostname: editHostname || undefined,
        cores: editCores ? Number(editCores) : undefined,
        memory: editMemory ? Number(editMemory) : undefined,
      });
      toast("Configuration updated", { tone: "ok" });
      setEditOpen(false);
      loadAll();
    } catch (err: any) {
      toast("Update failed", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  const handleDelete = async () => {
    const ok = await confirm({
      title: `Permanently destroy ${name}?`,
      description: "Removes the guest from Proxmox VE and deletes its panel record.",
      confirmLabel: "Destroy",
      danger: true,
    });
    if (!ok) return;
    setBusy("delete");
    try {
      await api.delete(`/api/servers/${serverId}`);
      toast("Server destroyed", { tone: "ok" });
      navigate(user?.role === "admin" ? "/admin/servers" : "/servers", { replace: true });
    } catch (err: any) {
      toast("Destroy failed", { description: err?.message, tone: "error" });
    } finally {
      setBusy(null);
    }
  };

  if (loading) return <div className="p-6"><Skeleton className="h-96 w-full" /></div>;

  const netStoreEntries = Object.entries(configData || {}).filter(([k]) =>
    /^(net|ipconfig|rootfs|scsi|virtio|sata|ide|mp|efidisk|tpmstate|bridge)/i.test(k)
  );

  return (
    <div className="flex flex-col flex-1">
      <div className="px-5 sm:px-7 h-9 px-surface-alt border-b border-[var(--rule)] flex items-center justify-between text-xs">
        <Link to={user?.role === "admin" ? "/admin/servers" : "/servers"} className="inline-flex items-center gap-1.5 text-[var(--ink-secondary)] hover:text-[var(--ink)]">
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{user?.role === "admin" ? "Back to fleet" : "Back to workloads"}</span>
        </Link>
        <StatusCode tone={statusTone(live.status, isSuspended)} label={statusLabel(live.status, isSuspended)} />
      </div>

      <PageHeader
        meta={`ID ${vmid} · ${statusData?.node_location || "Hypervisor"} · Uptime ${formatUptime(live.uptime)}`}
        title={name}
        actions={
          <div className="flex items-center gap-1.5 flex-wrap">
            <Button size="sm" variant="secondary" disabled={Boolean(busy)} onClick={() => powerAction("start")}>
              <Play className="w-3 h-3 text-[var(--ok)]" />
              <span>Start</span>
            </Button>
            <Button size="sm" variant="secondary" disabled={Boolean(busy)} onClick={() => powerAction("reboot")}>
              <RotateCw className="w-3 h-3" />
              <span>Reboot</span>
            </Button>
            <Button size="sm" variant="secondary" disabled={Boolean(busy)} onClick={() => powerAction("shutdown")}>
              <Power className="w-3 h-3 text-[var(--warn)]" />
              <span>Shutdown</span>
            </Button>
            <Button size="sm" variant="danger" disabled={Boolean(busy)} onClick={() => powerAction("stop")}>
              <Square className="w-3 h-3" />
              <span>Stop</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={loadAll}><RefreshCw className="w-3.5 h-3.5" /></Button>
          </div>
        }
      />

      {isSuspended && (
        <div className="px-4 lg:px-6 py-2.5 bg-[var(--warn-wash)] border-b border-[var(--warn)]/40 font-mono text-xs text-[var(--warn)]">
          SUSPENDED — {statusData?.suspend_reason || "Administrative lock active."}
        </div>
      )}

      <SegmentedTabs<TabId>
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "console", label: "Console" },
          { id: "telemetry", label: "Monitoring" },
          { id: "netstore", label: "Storage & Network" },
          { id: "config", label: "Raw Spec" },
          { id: "lifecycle", label: "Lifecycle" },
        ]}
      />

      {tab === "overview" && (
        <div className="flex-1 bg-[var(--sheet)]">
          <div className="grid grid-cols-2 lg:grid-cols-4 border-b border-[var(--rule)] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)]">
            <div className="px-4 lg:px-6 py-3.5">
              <div className="font-mono text-[10px] text-[var(--ink-muted)]">CPU LOAD</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">{formatPercent(live.cpu, true)}</div>
              <GaugeBar value={Number(live.cpu || 0) * 100} max={100} className="mt-2" />
            </div>
            <div className="px-4 lg:px-6 py-3.5">
              <div className="font-mono text-[10px] text-[var(--ink-muted)]">MEMORY</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">{formatBytes(live.mem)}</div>
              <div className="font-mono text-[10px] text-[var(--ink-muted)]">/ {formatBytes(live.maxmem)}</div>
              <GaugeBar value={Number(live.mem || 0)} max={Number(live.maxmem || 0)} className="mt-1.5" />
            </div>
            <div className="px-4 lg:px-6 py-3.5">
              <div className="font-mono text-[10px] text-[var(--ink-muted)]">DISK ALLOC</div>
              <div className="font-mono text-lg font-semibold tabular-nums mt-0.5">{formatBytes(live.maxdisk)}</div>
            </div>
            <div className="px-4 lg:px-6 py-3.5">
              <div className="font-mono text-[10px] text-[var(--ink-muted)]">NET I/O</div>
              <div className="font-mono text-xs tabular-nums mt-1">RX {formatBytes(live.netin)}</div>
              <div className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">TX {formatBytes(live.netout)}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)]">
            <RrdChart title="CPU UTILIZATION (%)" data={rrd.map((p) => ({ time: p.time, value: Number(p.cpu || 0) * 100 }))} color="var(--signal)" />
            <RrdChart title="MEMORY CONSUMPTION" data={rrd.map((p) => ({ time: p.time, value: Number(p.mem || 0) }))} formatValue={(v) => formatBytes(v)} color="var(--ink)" />
          </div>
        </div>
      )}

      {tab === "console" && (
        <div className="p-4 lg:p-6 space-y-3 flex-1 bg-[var(--canvas)]">
          <div className="flex items-center gap-1.5 font-mono text-[11px]">
            <Button size="xs" variant={consoleMode === "term" ? "primary" : "secondary"} onClick={() => setConsoleMode("term")}>
              SERIAL / XTERM
            </Button>
            <Button size="xs" variant={consoleMode === "vnc" ? "primary" : "secondary"} onClick={() => setConsoleMode("vnc")}>
              NOVNC DISPLAY
            </Button>
          </div>
          {consoleMode === "term" ? (
            <XtermConsole title={`${name} · VMID ${vmid}`} sessionEndpoint={`/api/servers/${serverId}/termproxy`} wsPath="/ws/console" />
          ) : (
            <NoVncConsole title={`${name} · VNC`} sessionEndpoint={`/api/servers/${serverId}/vncproxy`} />
          )}
        </div>
      )}

      {tab === "telemetry" && (
        <div className="bg-[var(--sheet)] flex-1">
          <div className="flex flex-wrap items-center gap-1.5 px-4 sm:px-6 py-2.5 border-b border-[var(--rule)] bg-[var(--sheet-alt)]">
            {(["hour", "day", "week", "month", "year"] as const).map((tf) => (
              <Button key={tf} size="xs" variant={timeframe === tf ? "primary" : "secondary"} onClick={() => setTimeframe(tf)}>
                {tf.toUpperCase()}
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)]">
            <RrdChart title="CPU (%)" data={rrd.map((p) => ({ time: p.time, value: Number(p.cpu || 0) * 100 }))} color="var(--signal)" />
            <RrdChart title="MEMORY" data={rrd.map((p) => ({ time: p.time, value: Number(p.mem || 0) }))} formatValue={(v) => formatBytes(v)} />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)]">
            <RrdChart title="NETWORK RX" data={rrd.map((p) => ({ time: p.time, value: Number(p.netin || 0) }))} formatValue={(v) => `${formatBytes(v)}/s`} color="var(--ok)" />
            <RrdChart title="NETWORK TX" data={rrd.map((p) => ({ time: p.time, value: Number(p.netout || 0) }))} formatValue={(v) => `${formatBytes(v)}/s`} color="var(--warn)" />
          </div>
        </div>
      )}

      {tab === "netstore" && (
        <SectionBand index="01" title="Attached interfaces & volumes" meta={`${netStoreEntries.length} bindings`}>
          <dl className="divide-y divide-[var(--rule)]">
            {netStoreEntries.length > 0 ? netStoreEntries.map(([k, v]) => (
              <div key={k} className="grid sm:grid-cols-[200px_1fr] gap-2 px-4 lg:px-6 py-2.5 text-xs">
                <dt className="font-mono text-[var(--ink-muted)]">{k}</dt>
                <dd className="font-mono text-[var(--ink)] break-all">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
              </div>
            )) : (
              <div className="px-6 py-8 font-mono text-xs text-[var(--ink-muted)]">No storage or network bindings reported.</div>
            )}
          </dl>
        </SectionBand>
      )}

      {tab === "config" && (
        <SectionBand
          index="01"
          title="Runtime specification"
          actions={
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                setEditHostname(name);
                setEditCores(String(configData?.cores || ""));
                setEditMemory(String(configData?.memory || ""));
                setEditOpen(true);
              }}
            >
              Edit resources
            </Button>
          }
        >
          <dl className="divide-y divide-[var(--rule)]">
            {configData && Object.keys(configData).length > 0 ? (
              Object.entries(configData).map(([k, v]) => (
                <div key={k} className="grid sm:grid-cols-[220px_1fr] gap-2 px-4 lg:px-6 py-2.5 text-xs">
                  <dt className="font-mono text-[var(--ink-muted)]">{k}</dt>
                  <dd className="font-mono text-[var(--ink)] break-all">{typeof v === "object" ? JSON.stringify(v) : String(v)}</dd>
                </div>
              ))
            ) : (
              <div className="px-6 py-8 font-mono text-xs text-[var(--ink-muted)]">Specification unavailable.</div>
            )}
          </dl>
        </SectionBand>
      )}

      {tab === "lifecycle" && (
        <div className="divide-y divide-[var(--rule)] bg-[var(--sheet)] border-b border-[var(--rule)]">
          <div className="px-4 lg:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--ink)]">Plan expiration</h3>
              <p className="font-mono text-xs text-[var(--ink-muted)] mt-0.5">
                EXPIRES: {statusData?.expires_at ? formatDateTime(statusData.expires_at) : "NEVER"}
              </p>
            </div>
            {user?.role === "admin" && (
              <div className="flex items-center gap-2">
                <Input type="number" min={1} max={3650} value={renewDays} onChange={(e) => setRenewDays(e.target.value)} className="w-24 font-mono" />
                <Button size="sm" variant="secondary" disabled={Boolean(busy)} onClick={handleRenew}>Extend days</Button>
              </div>
            )}
          </div>

          <div className="px-4 lg:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-sm font-bold text-[var(--ink)]">Operating system reinstall</h3>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">Rebuild from template. Wipes primary disk permanently.</p>
            </div>
            <Button size="sm" variant="secondary" onClick={openReinstall}>Open wizard</Button>
          </div>

          {user?.role === "admin" && (
            <>
              <div className="px-4 lg:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--ink)]">Suspension control</h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">Locks power and console access for non-admin users.</p>
                </div>
                <Button size="sm" variant="secondary" disabled={Boolean(busy)} onClick={toggleSuspend}>
                  {isSuspended ? "Unsuspend" : "Suspend"}
                </Button>
              </div>

              <div className="px-4 lg:px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--crit-wash)]/40">
                <div>
                  <h3 className="font-display text-sm font-bold text-[var(--crit)]">Destroy instance</h3>
                  <p className="text-xs text-[var(--ink-muted)] mt-0.5">Permanently destroys the guest on Proxmox VE.</p>
                </div>
                <Button size="sm" variant="danger" disabled={Boolean(busy)} onClick={handleDelete}>
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Destroy</span>
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      <Modal open={editOpen} onClose={() => setEditOpen(false)} title="Edit resources">
        <form onSubmit={submitEdit} className="space-y-4">
          <Field label="HOSTNAME"><Input value={editHostname} onChange={(e) => setEditHostname(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="VCPU CORES"><Input type="number" min={1} max={128} value={editCores} onChange={(e) => setEditCores(e.target.value)} /></Field>
            <Field label="MEMORY (MB)"><Input type="number" min={128} step={128} value={editMemory} onChange={(e) => setEditMemory(e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setEditOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary" disabled={busy === "edit"}>Apply changes</Button>
          </div>
        </form>
      </Modal>

      <Modal open={reinstallOpen} onClose={() => setReinstallOpen(false)} title="Reinstall operating system">
        <form onSubmit={submitReinstall} className="space-y-4">
          <Field label="OS TEMPLATE">
            <Select value={reinstallTemplate} onChange={(e) => setReinstallTemplate(e.target.value)} required>
              <option value="">Select template…</option>
              {(reinstallOpts?.templates || reinstallOpts?.ostemplates || []).map((t: any) => {
                const val = typeof t === "string" ? t : t.volid || t.id || t.name;
                const lbl = typeof t === "string" ? t : t.name || t.volid;
                return <option key={String(val)} value={String(val)}>{String(lbl)}</option>;
              })}
            </Select>
          </Field>
          <Field label="ROOT PASSWORD">
            <Input type="password" value={reinstallPassword} onChange={(e) => setReinstallPassword(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setReinstallOpen(false)}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={busy === "reinstall"}>Confirm reinstall</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
