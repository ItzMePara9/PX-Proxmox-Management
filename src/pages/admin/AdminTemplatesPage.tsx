import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2, Rocket, Unlock } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import type { TemplateIpItem, TemplateItem } from "../../lib/types";
import { formatMiB } from "../../lib/format";
import {
  Button,
  EmptyState,
  Field,
  GaugeBar,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusCode,
  Textarea,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminTemplatesPage() {
  const { toast, confirm } = useApp();
  const [templates, setTemplates] = useState<TemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [ips, setIps] = useState<TemplateIpItem[]>([]);
  const [newIps, setNewIps] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [opts, setOpts] = useState<any>(null);
  const [deployOpen, setDeployOpen] = useState(false);
  const [deployName, setDeployName] = useState("");
  const [deployUser, setDeployUser] = useState("");
  const [deployPassword, setDeployPassword] = useState("");

  const [tName, setTName] = useState("");
  const [tType, setTType] = useState<"qemu" | "lxc">("lxc");
  const [tNodeId, setTNodeId] = useState("");
  const [tSource, setTSource] = useState("");
  const [tCores, setTCores] = useState("2");
  const [tMemory, setTMemory] = useState("2048");
  const [tDisk, setTDisk] = useState("20");
  const [tStorage, setTStorage] = useState("local-lvm");
  const [tBridge, setTBridge] = useState("vmbr0");
  const [tGateway, setTGateway] = useState("");
  const [tCidr, setTCidr] = useState("24");

  const loadList = useCallback(async () => {
    try {
      const res = await api.get<{ templates: TemplateItem[] }>("/api/admin/templates");
      const list = res.templates || [];
      setTemplates(list);
      setSelectedId((prev) => (prev && list.some((t) => t.id === prev) ? prev : list[0]?.id ?? null));
    } catch (err: any) {
      toast("Failed to load templates", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadDetail = useCallback(async (id: number) => {
    try {
      const res = await api.get<{ ips: TemplateIpItem[] }>(`/api/admin/templates/${id}`);
      setIps(res.ips || []);
    } catch {
      setIps([]);
    }
  }, []);

  useEffect(() => {
    loadList();
    api.get("/api/admin/templates/options").then(setOpts).catch(() => {});
  }, [loadList]);

  useEffect(() => {
    if (selectedId) loadDetail(selectedId);
  }, [selectedId, loadDetail]);

  const selected = templates.find((t) => t.id === selectedId) || null;

  const createTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/api/admin/templates", {
        name: tName.trim(),
        type: tType,
        node_id: Number(tNodeId),
        template_source: tSource.trim(),
        cores: Number(tCores),
        memory: Number(tMemory),
        disk_size: Number(tDisk),
        storage: tStorage.trim(),
        bridge: tBridge.trim(),
        gateway: tGateway.trim(),
        cidr: tCidr.trim(),
      });
      toast("Template created", { tone: "ok" });
      setCreateOpen(false);
      loadList();
    } catch (err: any) {
      toast("Create failed", { description: err?.message, tone: "error" });
    }
  };

  const deleteTemplate = async (t: TemplateItem) => {
    const ok = await confirm({
      title: `Delete template "${t.name}"?`,
      description: "All associated IP pool entries for this template will be removed.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/api/admin/templates/${t.id}`);
      toast("Template deleted", { tone: "ok" });
      loadList();
    } catch (err: any) {
      toast("Delete failed", { description: err?.message, tone: "error" });
    }
  };

  const addIps = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !newIps.trim()) return;
    try {
      await api.post(`/api/admin/templates/${selected.id}/ips`, {
        ips: newIps.trim(),
        cidr: selected.cidr || "24",
        gateway: selected.gateway || "",
      });
      setNewIps("");
      toast("IP addresses added to pool", { tone: "ok" });
      loadDetail(selected.id);
      loadList();
    } catch (err: any) {
      toast("Failed to add IPs", { description: err?.message, tone: "error" });
    }
  };

  const releaseIp = async (ipId: number) => {
    if (!selected) return;
    try {
      await api.post(`/api/admin/templates/${selected.id}/ips/${ipId}/release`, {});
      toast("IP released back to pool", { tone: "ok" });
      loadDetail(selected.id);
      loadList();
    } catch (err: any) {
      toast("Release failed", { description: err?.message, tone: "error" });
    }
  };

  const deleteIp = async (ipId: number) => {
    if (!selected) return;
    try {
      await api.delete(`/api/admin/templates/${selected.id}/ips/${ipId}`);
      loadDetail(selected.id);
      loadList();
    } catch (err: any) {
      toast("Delete failed", { description: err?.message, tone: "error" });
    }
  };

  const deployTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api.post(`/api/admin/templates/${selected.id}/deploy`, {
        name: deployName.trim(),
        user_id: Number(deployUser),
        password: deployPassword,
      });
      toast("Deployment initiated from template", { tone: "ok" });
      setDeployOpen(false);
      loadDetail(selected.id);
      loadList();
    } catch (err: any) {
      toast("Deployment failed", { description: err?.message, tone: "error" });
    }
  };

  const ipColumns: LedgerColumn<TemplateIpItem>[] = [
    {
      key: "ip",
      header: "Address",
      sortValue: (ip) => ip.ip_address,
      render: (ip) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink)]">
          {ip.ip_address}/{ip.cidr || selected?.cidr || "24"}
        </span>
      ),
    },
    {
      key: "status",
      header: "State",
      sortValue: (ip) => ip.status,
      render: (ip) => <StatusCode tone={ip.status === "available" ? "ok" : "warn"} label={ip.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (ip) => (
        <div className="flex items-center justify-end gap-1">
          {ip.status === "used" && (
            <Button size="xs" variant="ghost" onClick={() => releaseIp(ip.id)} title="Release IP">
              <Unlock className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button
            size="xs"
            variant="ghost"
            className="text-[var(--crit)] hover:bg-[var(--crit-wash)]"
            onClick={() => deleteIp(ip.id)}
            title="Delete IP"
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
        meta={`ADMIN / TEMPLATES · ${templates.length} BLUEPRINTS`}
        title="Templates & IP pools"
        subtitle="Manage reusable provisioning blueprints and their assigned IPv4 address inventory."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (!tNodeId && opts?.nodes?.[0]) setTNodeId(String(opts.nodes[0].id));
              setCreateOpen(true);
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New template</span>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-80 w-full" />
      ) : templates.length === 0 ? (
        <div className="border-b border-[var(--rule)]">
          <EmptyState
            title="No templates configured"
            description="Create a VM or LXC template to automate provisioning and IP address allocation."
            action={<Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>Create template</Button>}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)] min-h-[560px] min-w-0">
          {/* Blueprint index */}
          <div className="bg-[var(--sheet)] divide-y divide-[var(--rule)] overflow-y-auto max-h-[75vh] min-w-0">
            <div className="px-4 h-9 flex items-center bg-[var(--sheet-alt)] font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
              BLUEPRINT INDEX
            </div>
            {templates.map((t) => {
              const active = t.id === selectedId;
              const used = Math.max(0, (t.total_ips ?? 0) - (t.available_ips ?? 0));
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left px-4 py-3.5 transition-colors cursor-pointer ${
                    active ? "bg-[var(--signal-wash)]" : "hover:bg-[var(--sheet-hover)]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[var(--ink)] truncate">{t.name}</span>
                    <span className="font-mono text-[11px] text-[var(--ink-muted)]">{t.type.toUpperCase()}</span>
                  </div>
                  <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-1 tabular-nums">
                    {t.cores} vCPU · {formatMiB(t.memory)} · {t.disk_size} GB
                  </div>
                  <div className="mt-2">
                    <div className="flex justify-between font-mono text-[10px] text-[var(--ink-muted)] mb-1">
                      <span>IP pool</span>
                      <span className="tabular-nums">{t.available_ips ?? 0}/{t.total_ips ?? 0} free</span>
                    </div>
                    <GaugeBar value={used} max={t.total_ips ?? 0} />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right detail & IP pool ledger */}
          {selected && (
            <div className="bg-[var(--sheet)] divide-y divide-[var(--rule)]">
              <div className="px-4 lg:px-6 py-4 flex flex-wrap items-start justify-between gap-3 bg-[var(--sheet-alt)]">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold text-[var(--ink)]">{selected.name}</h2>
                  <div className="font-mono text-[11px] text-[var(--ink-muted)] mt-0.5 break-all">
                    {selected.node_name || "node"} · {selected.storage} · {selected.bridge} · src {selected.template_source || "—"}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => {
                      if (!deployUser && opts?.users?.[0]) setDeployUser(String(opts.users[0].id));
                      setDeployOpen(true);
                    }}
                  >
                    <Rocket className="w-3.5 h-3.5" />
                    <span>Deploy</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => deleteTemplate(selected)}
                    title="Delete template"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>

              <form onSubmit={addIps} className="px-4 lg:px-6 py-4 space-y-2.5 bg-[var(--sheet)]">
                <Field label="Append IPv4 addresses" hint="One IP per line or comma-separated (inherits CIDR and gateway).">
                  <Textarea
                    rows={2}
                    value={newIps}
                    onChange={(e) => setNewIps(e.target.value)}
                    placeholder="192.168.1.200, 192.168.1.201"
                    className="font-mono text-xs"
                  />
                </Field>
                <div className="flex justify-end">
                  <Button type="submit" size="sm" variant="secondary">Append to pool</Button>
                </div>
              </form>

              <LedgerTable
                rows={ips}
                columns={ipColumns}
                rowKey={(ip) => ip.id}
                searchText={(ip) => `${ip.ip_address} ${ip.status}`}
                searchPlaceholder="Filter IP addresses…"
                pageSize={15}
                defaultSortKey="ip"
                emptyTitle="IP pool empty"
                emptyDescription="Append IPv4 addresses above to enable automated assignment."
              />
            </div>
          )}
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create provisioning template" size="lg">
        <form onSubmit={createTemplate} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Template name"><Input value={tName} onChange={(e) => setTName(e.target.value)} required /></Field>
            <Field label="Type">
              <Select value={tType} onChange={(e) => setTType(e.target.value as "qemu" | "lxc")}>
                <option value="lxc">LXC Container</option>
                <option value="qemu">KVM Virtual Machine</option>
              </Select>
            </Field>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <Field label="Node">
              <Select value={tNodeId} onChange={(e) => setTNodeId(e.target.value)} required>
                <option value="">Select node…</option>
                {(opts?.nodes || []).map((n: any) => <option key={n.id} value={n.id}>{n.name}</option>)}
              </Select>
            </Field>
            <Field label="Source template / VMID"><Input className="font-mono" value={tSource} onChange={(e) => setTSource(e.target.value)} required /></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="vCPU"><Input className="font-mono" type="number" value={tCores} onChange={(e) => setTCores(e.target.value)} /></Field>
            <Field label="Memory (MB)"><Input className="font-mono" type="number" value={tMemory} onChange={(e) => setTMemory(e.target.value)} /></Field>
            <Field label="Disk (GB)"><Input className="font-mono" type="number" value={tDisk} onChange={(e) => setTDisk(e.target.value)} /></Field>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Field label="Storage"><Input className="font-mono" value={tStorage} onChange={(e) => setTStorage(e.target.value)} /></Field>
            <Field label="Bridge"><Input className="font-mono" value={tBridge} onChange={(e) => setTBridge(e.target.value)} /></Field>
            <Field label="Gateway"><Input className="font-mono" value={tGateway} onChange={(e) => setTGateway(e.target.value)} /></Field>
            <Field label="CIDR"><Input className="font-mono" value={tCidr} onChange={(e) => setTCidr(e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Create template</Button>
          </div>
        </form>
      </Modal>

      <Modal open={deployOpen} onClose={() => setDeployOpen(false)} title={`Deploy from ${selected?.name || "template"}`}>
        <form onSubmit={deployTemplate} className="space-y-4">
          <Field label="Hostname"><Input className="font-mono" value={deployName} onChange={(e) => setDeployName(e.target.value)} required /></Field>
          <Field label="Owner">
            <Select value={deployUser} onChange={(e) => setDeployUser(e.target.value)} required>
              {(opts?.users || []).map((u: any) => <option key={u.id} value={u.id}>{u.username}</option>)}
            </Select>
          </Field>
          <Field label="Root password"><Input className="font-mono" type="password" value={deployPassword} onChange={(e) => setDeployPassword(e.target.value)} required /></Field>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setDeployOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Deploy now</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
