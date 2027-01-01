import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  PlugZap,
  Trash2,
  Pencil,
  ArrowUpRight,
  Eye,
  EyeOff,
  Server,
  Globe,
  Sliders,
  ShieldCheck,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link } from "../../lib/router";
import { api } from "../../lib/api";
import type { NodeItem } from "../../lib/types";
import { cn } from "../../lib/format";
import {
  Button,
  Field,
  Input,
  Modal,
  PageHeader,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

type TransportProfile = "standard" | "edge" | "custom";

function parseEndpointInput(raw: string): { cleanHost: string; detectedPort: number | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { cleanHost: "", detectedPort: null };

  // Full URL pasted (e.g. https://hv.domain.tld:9443/api2/json)
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      return {
        cleanHost: parsed.hostname,
        detectedPort: parsed.port ? Number(parsed.port) : parsed.protocol === "https:" ? 443 : 80,
      };
    } catch {
      return { cleanHost: trimmed, detectedPort: null };
    }
  }

  // Host:port notation (ignore bare IPv6 without brackets)
  const colonIdx = trimmed.lastIndexOf(":");
  if (colonIdx > 0 && trimmed.indexOf(":") === colonIdx) {
    const maybePort = Number(trimmed.slice(colonIdx + 1));
    if (Number.isInteger(maybePort) && maybePort >= 1 && maybePort <= 65535) {
      return {
        cleanHost: trimmed.slice(0, colonIdx),
        detectedPort: maybePort,
      };
    }
  }

  return { cleanHost: trimmed, detectedPort: null };
}

function profileFromPort(portNum: number): TransportProfile {
  if (portNum === 443) return "edge";
  if (portNum === 8006) return "standard";
  return "custom";
}

function resolvePort(profile: TransportProfile, customPort: string): number {
  if (profile === "edge") return 443;
  if (profile === "standard") return 8006;
  const parsed = Number(customPort);
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 65535 ? parsed : 8006;
}

const TRANSPORT_OPTIONS: Array<{
  id: TransportProfile;
  title: string;
  desc: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: "standard",
    title: "Native socket",
    desc: "Direct hypervisor API endpoint",
    icon: Server,
  },
  {
    id: "edge",
    title: "Edge TLS",
    desc: "Reverse-proxied HTTPS ingress",
    icon: Globe,
  },
  {
    id: "custom",
    title: "Custom port",
    desc: "Manual NAT or tunnel listener",
    icon: Sliders,
  },
];

export function AdminNodesPage() {
  const { toast, confirm } = useApp();
  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NodeItem | null>(null);
  const [testingId, setTestingId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const [name, setName] = useState("");
  const [endpoint, setEndpoint] = useState("");
  const [profile, setProfile] = useState<TransportProfile>("standard");
  const [customPort, setCustomPort] = useState("8006");
  const [tokenId, setTokenId] = useState("");
  const [tokenSecret, setTokenSecret] = useState("");
  const [location, setLocation] = useState("");
  const [countryCode, setCountryCode] = useState("");
  const [tlsVerify, setTlsVerify] = useState(true);
  const [enabled, setEnabled] = useState(true);

  const parsed = useMemo(() => parseEndpointInput(endpoint), [endpoint]);
  const effectivePort = useMemo(
    () => parsed.detectedPort ?? resolvePort(profile, customPort),
    [parsed.detectedPort, profile, customPort]
  );
  const previewUri = parsed.cleanHost
    ? `https://${parsed.cleanHost}:${effectivePort}/api2/json`
    : "https://<host>/api2/json";

  const load = useCallback(async () => {
    try {
      const [listRes, healthRes] = await Promise.all([
        api.get<{ nodes: NodeItem[] }>("/api/admin/nodes"),
        api.get<{ nodes: NodeItem[] }>("/api/nodes/health").catch(() => ({ nodes: [] })),
      ]);
      const healthMap = new Map((healthRes.nodes || []).map((n) => [n.id, n]));
      const merged = (listRes.nodes || []).map((n) => ({
        ...n,
        status: healthMap.get(n.id)?.status || (n.enabled ? "unknown" : "disabled"),
      }));
      setNodes(merged);
    } catch (err: any) {
      toast("Failed to load hypervisors", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setName("");
    setEndpoint("");
    setProfile("standard");
    setCustomPort("8006");
    setTokenId("");
    setTokenSecret("");
    setLocation("");
    setCountryCode("");
    setTlsVerify(true);
    setEnabled(true);
    setShowSecret(false);
    setModalOpen(true);
  };

  const openEdit = (n: NodeItem) => {
    const portNum = Number(n.port) || 8006;
    setEditing(n);
    setName(n.name);
    setEndpoint(n.host);
    setProfile(profileFromPort(portNum));
    setCustomPort(String(portNum));
    setTokenId(n.token_id);
    setTokenSecret("");
    setLocation(n.location || "");
    setCountryCode(n.country_code || "");
    setTlsVerify(Boolean(n.tls_verify));
    setEnabled(Boolean(n.enabled));
    setShowSecret(false);
    setModalOpen(true);
  };

  const handleEndpointChange = (value: string) => {
    setEndpoint(value);
    const info = parseEndpointInput(value);
    if (info.detectedPort !== null) {
      const detectedProfile = profileFromPort(info.detectedPort);
      setProfile(detectedProfile);
      setCustomPort(String(info.detectedPort));
    }
  };

  const handleProfileSelect = (next: TransportProfile) => {
    setProfile(next);
    if (next === "edge") setCustomPort("443");
    else if (next === "standard") setCustomPort("8006");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { cleanHost, detectedPort } = parseEndpointInput(endpoint);
    if (!cleanHost) {
      toast("Enter a valid hostname or IP address", { tone: "warn" });
      return;
    }
    const finalPort = detectedPort ?? resolvePort(profile, customPort);
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: name.trim(),
        host: cleanHost,
        port: finalPort,
        tokenId: tokenId.trim(),
        location: location.trim(),
        countryCode: countryCode.trim().toUpperCase(),
        tlsVerify,
        enabled,
      };
      if (tokenSecret.trim()) payload.tokenSecret = tokenSecret.trim();

      if (editing) {
        await api.patch(`/api/admin/nodes/${editing.id}`, payload);
        toast("Hypervisor updated", { tone: "ok" });
      } else {
        await api.post("/api/admin/nodes", payload);
        toast("Hypervisor enrolled", { tone: "ok" });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast("Enrollment failed", { description: err?.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const testNode = async (n: NodeItem) => {
    setTestingId(n.id);
    try {
      const res = await api.post(`/api/admin/nodes/${n.id}/test`, {});
      toast(`Verified ${n.name}`, { description: res?.version || "Endpoint responded normally.", tone: "ok" });
      load();
    } catch (err: any) {
      toast(`Check failed for ${n.name}`, { description: err?.message, tone: "error" });
    } finally {
      setTestingId(null);
    }
  };

  const removeNode = async (n: NodeItem) => {
    const ok = await confirm({
      title: `Unlink hypervisor "${n.name}"?`,
      description: "Hypervisors with assigned workloads cannot be removed until workloads are detached.",
      confirmLabel: "Unlink",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/api/admin/nodes/${n.id}`);
      toast("Hypervisor unlinked", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Remove failed", { description: err?.message, tone: "error" });
    }
  };

  const columns: LedgerColumn<NodeItem>[] = [
    {
      key: "name",
      header: "Hypervisor",
      sortValue: (n) => n.name,
      render: (n) => (
        <div>
          <Link
            to={`/admin/nodes/${n.id}`}
            className="font-medium text-[13px] text-[var(--ink)] hover:text-[var(--signal-ink)]"
          >
            {n.name}
          </Link>
          <div className="font-mono text-[11px] text-[var(--ink-muted)] truncate max-w-[240px]">
            {n.token_id}
          </div>
        </div>
      ),
    },
    {
      key: "host",
      header: "Target",
      sortValue: (n) => `${n.host}:${n.port}`,
      render: (n) => (
        <span className="font-mono text-xs tabular-nums text-[var(--ink-secondary)]">
          {n.host}:{n.port}
        </span>
      ),
    },
    {
      key: "location",
      header: "Region",
      sortValue: (n) => n.location || "",
      render: (n) => (
        <span className="text-xs text-[var(--ink-secondary)]">
          {n.location || "—"}
          {n.country_code ? <span className="ml-1.5 font-mono text-[11px] text-[var(--ink-muted)]">{n.country_code}</span> : null}
        </span>
      ),
    },
    {
      key: "tls",
      header: "Certificate",
      sortValue: (n) => (n.tls_verify ? 1 : 0),
      render: (n) => (
        <span className="text-xs text-[var(--ink-muted)]">
          {n.tls_verify ? "Verified" : "Self-signed"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Health",
      sortValue: (n) => (!n.enabled ? "disabled" : n.status || "pending"),
      render: (n) => (
        <StatusCode
          tone={!n.enabled ? "muted" : n.status === "online" ? "ok" : n.status === "offline" ? "danger" : "warn"}
          label={!n.enabled ? "disabled" : n.status || "pending"}
        />
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (n) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="xs" variant="ghost" disabled={testingId === n.id} onClick={() => testNode(n)} title="Verify connectivity">
            <PlugZap className="w-3.5 h-3.5" />
          </Button>
          <Button size="xs" variant="ghost" onClick={() => openEdit(n)} title="Edit hypervisor">
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Link to={`/admin/nodes/${n.id}`}>
            <Button size="xs" variant="ghost" title="Inspect hypervisor">
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
          <Button
            size="xs"
            variant="ghost"
            className="text-[var(--crit)] hover:bg-[var(--crit-wash)]"
            onClick={() => removeNode(n)}
            title="Unlink hypervisor"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const activeProfileLabel =
    TRANSPORT_OPTIONS.find((opt) => opt.id === profile)?.title || "Native socket";

  return (
    <div className="flex flex-col flex-1">
      <PageHeader
        meta={
          <>
            <span>Control Plane</span>
            <span aria-hidden="true">·</span>
            <span>{nodes.length} enrolled</span>
          </>
        }
        title="Hypervisors"
        subtitle="Enroll Proxmox VE endpoints, manage encrypted token vaults, and inspect host shells."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            <span>Register hypervisor</span>
          </Button>
        }
      />

      {loading ? (
        <div className="p-6">
          <Skeleton className="h-72 w-full" />
        </div>
      ) : (
        <div className="flex-1">
          <LedgerTable
            rows={nodes}
            columns={columns}
            rowKey={(n) => n.id}
            searchText={(n) => `${n.name} ${n.host} ${n.location || ""} ${n.token_id} ${n.status || ""}`}
            searchPlaceholder="Filter label, host, region, token…"
            defaultSortKey="name"
            emptyTitle="No hypervisors enrolled"
            emptyDescription="Register your first Proxmox VE host with a scoped API token to unlock workload management."
            toolbarExtra={
              <Button size="xs" variant="secondary" onClick={load}>
                Recheck health
              </Button>
            }
          />
        </div>
      )}

      {/* Reimagined Split-Pane Hypervisor Enrollment Dialog */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Update hypervisor · ${editing.name}` : "Register hypervisor"}
        description="Bind a remote compute host using a scoped token pair. Paste a full URL to auto-fill its listener."
        size="xl"
      >
        <form onSubmit={submit} className="grid grid-cols-1 lg:grid-cols-[1.35fr_0.65fr] gap-6">
          {/* Left Form Flow */}
          <div className="space-y-5 min-w-0">
            {/* Step 1: Identity */}
            <div className="grid sm:grid-cols-[1.2fr_1fr_84px] gap-3">
              <Field label="Display label">
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="fra-compute-01"
                  required
                />
              </Field>
              <Field label="Region / site">
                <Input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Frankfurt"
                />
              </Field>
              <Field label="ISO">
                <Input
                  className="font-mono uppercase"
                  value={countryCode}
                  onChange={(e) => setCountryCode(e.target.value)}
                  placeholder="DE"
                  maxLength={2}
                />
              </Field>
            </div>

            {/* Step 2: Endpoint + Routing Profile */}
            <div className="space-y-3 pt-4 border-t border-[var(--rule)]">
              <Field
                label="Host address or full URI"
                hint="Accepts a hostname, IP address, or full https:// address with an embedded listener port."
              >
                <Input
                  className="font-mono"
                  value={endpoint}
                  onChange={(e) => handleEndpointChange(e.target.value)}
                  placeholder="hv-eu.domain.tld or https://hv-eu.domain.tld"
                  required
                />
              </Field>

              <div>
                <div className="text-[12px] font-medium text-[var(--ink-secondary)] mb-2">
                  Routing profile
                </div>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {TRANSPORT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = profile === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleProfileSelect(opt.id)}
                        className={cn(
                          "text-left p-3 rounded-xl border transition-colors cursor-pointer",
                          active
                            ? "bg-[var(--signal-wash)] border-[var(--signal)] text-[var(--ink)]"
                            : "bg-[var(--sheet-alt)] border-[var(--rule)] text-[var(--ink-secondary)] hover:border-[var(--rule-strong)] hover:text-[var(--ink)]"
                        )}
                      >
                        <Icon
                          className={cn(
                            "w-4 h-4 mb-2",
                            active ? "text-[var(--signal-ink)]" : "text-[var(--ink-muted)]"
                          )}
                        />
                        <div className="text-xs font-semibold">{opt.title}</div>
                        <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 leading-snug">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {profile === "custom" && (
                <Field label="Listener port" className="max-w-[180px]">
                  <Input
                    className="font-mono tabular-nums"
                    type="number"
                    min={1}
                    max={65535}
                    value={customPort}
                    onChange={(e) => setCustomPort(e.target.value)}
                    placeholder="e.g. 9443"
                    required
                  />
                </Field>
              )}
            </div>

            {/* Step 3: Vault Credentials */}
            <div className="space-y-3 pt-4 border-t border-[var(--rule)]">
              <Field label="Token identifier">
                <Input
                  className="font-mono"
                  value={tokenId}
                  onChange={(e) => setTokenId(e.target.value)}
                  placeholder="operator@pve!control-plane"
                  required
                />
              </Field>

              <Field
                label="Token secret"
                hint={editing ? "Leave blank to preserve the encrypted secret already stored." : "Encrypted at rest with AES-256-GCM."}
              >
                <div className="relative">
                  <Input
                    className="font-mono pr-10"
                    type={showSecret ? "text" : "password"}
                    value={tokenSecret}
                    onChange={(e) => setTokenSecret(e.target.value)}
                    placeholder={editing ? "••••••••••••••••••••" : "Paste secret value"}
                    required={!editing}
                  />
                  <button
                    type="button"
                    onClick={() => setShowSecret((v) => !v)}
                    aria-label={showSecret ? "Hide secret" : "Show secret"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer"
                  >
                    {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </Field>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs text-[var(--ink-secondary)]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tlsVerify}
                    onChange={(e) => setTlsVerify(e.target.checked)}
                    className="accent-[var(--signal)] w-4 h-4"
                  />
                  <span>Verify TLS certificate chain</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="accent-[var(--signal)] w-4 h-4"
                  />
                  <span>Enable scheduling</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Live Enrollment Summary */}
          <div className="flex flex-col justify-between gap-5 p-5 rounded-xl bg-[var(--sheet-alt)] border border-[var(--rule)]">
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                <ShieldCheck className="w-4 h-4 text-[var(--signal-ink)]" />
                <span>Enrollment preview</span>
              </div>

              <dl className="space-y-3 text-xs">
                <div>
                  <dt className="text-[11px] text-[var(--ink-muted)]">Resolved API base</dt>
                  <dd className="font-mono text-[11.5px] text-[var(--ink)] break-all mt-1">
                    {previewUri}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between gap-2">
                  <dt className="text-[var(--ink-muted)]">Profile</dt>
                  <dd className="font-medium text-[var(--ink)]">{activeProfileLabel}</dd>
                </div>
                <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between gap-2">
                  <dt className="text-[var(--ink-muted)]">Certificate mode</dt>
                  <dd className={tlsVerify ? "text-[var(--ok)] font-medium" : "text-[var(--warn)] font-medium"}>
                    {tlsVerify ? "Strict chain" : "Self-signed allowed"}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[var(--rule)] flex items-center justify-between gap-2">
                  <dt className="text-[var(--ink-muted)]">Pool state</dt>
                  <dd className="text-[var(--ink)] font-medium">
                    {enabled ? "Active" : "Paused"}
                  </dd>
                </div>
              </dl>

              <p className="pt-3 border-t border-[var(--rule)] text-[11px] text-[var(--ink-muted)] leading-relaxed">
                Credentials are verified against the remote endpoint before being sealed into the local vault. Assign an ACL role with guest and pool permissions to the token on your hypervisor.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button type="submit" variant="primary" size="md" className="w-full" disabled={saving}>
                {saving
                  ? "Verifying endpoint…"
                  : editing
                    ? "Verify & update"
                    : "Verify & enroll"}
              </Button>
              <Button variant="ghost" size="sm" className="w-full" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
