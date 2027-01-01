import { useCallback, useEffect, useState } from "react";
import { Plus, Copy, RotateCw, Trash2, Power } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import type { ApiKeyItem } from "../../lib/types";
import { formatRelativeTime } from "../../lib/format";
import {
  Button,
  Field,
  Input,
  Modal,
  PageHeader,
  SegmentedTabs,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminApiKeysPage() {
  const { toast, confirm } = useApp();
  const [keys, setKeys] = useState<ApiKeyItem[]>([]);
  const [docs, setDocs] = useState<any>(null);
  const [tab, setTab] = useState<"keys" | "docs">("keys");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [scopes, setScopes] = useState("*");
  const [rateLimit, setRateLimit] = useState("120");
  const [allowedIps, setAllowedIps] = useState("");
  const [revealedKey, setRevealedKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ keys: ApiKeyItem[] }>("/api/admin/api-keys");
      setKeys(res.keys || []);
    } catch (err: any) {
      toast("Failed to load API keys", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
    api.get("/api/admin/api-keys/docs").then(setDocs).catch(() => {});
  }, [load]);

  const createKey = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post("/api/admin/api-keys", {
        name: name.trim(),
        scopes: scopes.trim() || "*",
        rate_limit: Number(rateLimit) || 120,
        allowed_ips: allowedIps.trim(),
      });
      setCreateOpen(false);
      setName("");
      setAllowedIps("");
      if (res.key?.token || res.apiKey || res.token) {
        setRevealedKey(res.key?.token || res.apiKey || res.token);
      }
      toast("API key generated", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Create failed", { description: err?.message, tone: "error" });
    }
  };

  const toggleKey = async (k: ApiKeyItem) => {
    try {
      await api.post(`/api/admin/api-keys/${k.id}/toggle`, {});
      toast(`API key "${k.name}" ${k.active ? "disabled" : "enabled"}`, { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Toggle failed", { description: err?.message, tone: "error" });
    }
  };

  const regenKey = async (k: ApiKeyItem) => {
    const ok = await confirm({
      title: `Regenerate "${k.name}"?`,
      description: "The previous secret token stops working immediately.",
      confirmLabel: "Regenerate",
      danger: true,
    });
    if (!ok) return;
    try {
      const res = await api.post(`/api/admin/api-keys/${k.id}/regenerate`, {});
      if (res.token || res.apiKey || res.key?.token) {
        setRevealedKey(res.token || res.apiKey || res.key?.token);
      }
      load();
    } catch (err: any) {
      toast("Regenerate failed", { description: err?.message, tone: "error" });
    }
  };

  const deleteKey = async (k: ApiKeyItem) => {
    const ok = await confirm({
      title: `Delete API key "${k.name}"?`,
      description: "Integrations using this key will lose access immediately.",
      confirmLabel: "Delete",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/api/admin/api-keys/${k.id}`);
      toast("API key deleted", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Delete failed", { description: err?.message, tone: "error" });
    }
  };

  const copyText = (val: string) => {
    navigator.clipboard.writeText(val).then(() => toast("Copied to clipboard", { tone: "ok" }));
  };

  const columns: LedgerColumn<ApiKeyItem>[] = [
    {
      key: "name",
      header: "Credential",
      sortValue: (k) => k.name,
      render: (k) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[var(--ink)]">{k.name}</div>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">{k.key_prefix}…</div>
        </div>
      ),
    },
    {
      key: "scopes",
      header: "Scopes",
      sortValue: (k) => k.scopes,
      render: (k) => <span className="font-mono text-xs text-[var(--ink-secondary)]">{k.scopes}</span>,
    },
    {
      key: "requests",
      header: "Traffic",
      align: "right",
      sortValue: (k) => Number(k.request_count || 0),
      render: (k) => (
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          {k.request_count} req · {k.last_used_at ? formatRelativeTime(k.last_used_at) : "never"}
        </span>
      ),
    },
    {
      key: "active",
      header: "State",
      sortValue: (k) => (k.active ? 1 : 0),
      render: (k) => <StatusCode tone={k.active ? "ok" : "muted"} label={k.active ? "active" : "disabled"} />,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (k) => (
        <div className="flex items-center justify-end gap-1">
          {k.key_token && (
            <Button size="xs" variant="ghost" onClick={() => copyText(k.key_token!)} title="Copy token">
              <Copy className="w-3.5 h-3.5" />
            </Button>
          )}
          <Button size="xs" variant="ghost" onClick={() => toggleKey(k)} title="Toggle active">
            <Power className="w-3.5 h-3.5" />
          </Button>
          <Button size="xs" variant="ghost" onClick={() => regenKey(k)} title="Regenerate">
            <RotateCw className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="xs"
            variant="ghost"
            className="text-[var(--crit)] hover:bg-[var(--crit-wash)]"
            onClick={() => deleteKey(k)}
            title="Delete"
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
        meta={`ADMIN / API · ${keys.length} CREDENTIALS`}
        title="API keys"
        subtitle="Issue scoped Bearer tokens with CIDR allowlists, rate limits, and endpoint reference."
        actions={
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="w-3.5 h-3.5" />
            <span>Create key</span>
          </Button>
        }
      />

      <SegmentedTabs<"keys" | "docs">
        value={tab}
        onChange={setTab}
        tabs={[
          { id: "keys", label: "Active keys", count: keys.length },
          { id: "docs", label: "API reference" },
        ]}
      />

      {tab === "keys" ? (
        loading ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="border-b border-[var(--rule)]">
            <LedgerTable
              rows={keys}
              columns={columns}
              rowKey={(k) => k.id}
              searchText={(k) => `${k.name} ${k.key_prefix} ${k.scopes}`}
              searchPlaceholder="Filter key name, prefix, scopes…"
              defaultSortKey="name"
              emptyTitle="No API keys created"
              emptyDescription="Generate a scoped API key to integrate billing panels, bots, or automation pipelines."
            />
          </div>
        )
      ) : (
        <div className="bg-[var(--sheet)] border-b border-[var(--rule)]">
          <div className="px-4 lg:px-6 py-3 border-b border-[var(--rule)] bg-[var(--sheet-alt)] font-mono text-xs text-[var(--ink-secondary)]">
            Authenticate external requests with{" "}
            <code className="text-[var(--ink)] font-semibold">Authorization: Bearer px_live_…</code>{" "}
            or{" "}
            <code className="text-[var(--ink)] font-semibold">X-API-Key</code>.
          </div>
          <pre className="p-4 lg:p-6 text-xs font-mono overflow-x-auto text-[var(--ink-secondary)] max-h-[620px] leading-relaxed">
            {docs ? JSON.stringify(docs, null, 2) : "Loading endpoint catalog…"}
          </pre>
        </div>
      )}

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create API key">
        <form onSubmit={createKey} className="space-y-4">
          <Field label="Key name"><Input className="font-mono" value={name} onChange={(e) => setName(e.target.value)} placeholder="billing-webhook" required /></Field>
          <Field label="Scopes" hint="Comma-separated scopes or * for full access"><Input className="font-mono" value={scopes} onChange={(e) => setScopes(e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rate limit (req/min)"><Input className="font-mono" type="number" min={10} max={10000} value={rateLimit} onChange={(e) => setRateLimit(e.target.value)} /></Field>
            <Field label="Allowed IPs / CIDR" hint="Blank = any"><Input className="font-mono" value={allowedIps} onChange={(e) => setAllowedIps(e.target.value)} placeholder="10.0.0.0/24" /></Field>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Generate key</Button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(revealedKey)} onClose={() => setRevealedKey(null)} title="API key generated">
        <p className="text-xs text-[var(--ink-muted)] mb-3">Copy and store this credential securely. It may not be shown again.</p>
        <div className="flex items-center gap-2 p-3 bg-[var(--sheet-alt)] border border-[var(--rule-strong)]">
          <code className="text-xs font-mono break-all flex-1 text-[var(--ink)]">{revealedKey}</code>
          <Button size="xs" variant="secondary" onClick={() => revealedKey && copyText(revealedKey)}>
            <Copy className="w-3.5 h-3.5" />
          </Button>
        </div>
      </Modal>
    </div>
  );
}
