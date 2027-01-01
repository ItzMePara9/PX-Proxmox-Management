import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { useRouter } from "../../lib/router";
import { api } from "../../lib/api";
import { Button, Field, Input, PageHeader, SectionBand, Select, Skeleton } from "../../components/ui/Primitives";

export function AdminCreateServerPage() {
  const { toast } = useApp();
  const { navigate } = useRouter();
  const [opts, setOpts] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [nodeId, setNodeId] = useState("");
  const [userId, setUserId] = useState("");
  const [type, setType] = useState<"qemu" | "lxc">("lxc");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [cores, setCores] = useState("2");
  const [memory, setMemory] = useState("2048");
  const [disk, setDisk] = useState("20");
  const [storage, setStorage] = useState("");
  const [bridge, setBridge] = useState("vmbr0");
  const [ostemplate, setOstemplate] = useState("");
  const [durationDays, setDurationDays] = useState("30");

  const loadOptions = useCallback(async (targetNodeId?: string) => {
    try {
      const url = targetNodeId
        ? `/api/admin/servers/create/options?nodeId=${encodeURIComponent(targetNodeId)}`
        : "/api/admin/servers/create/options";
      const data = await api.get(url);
      setOpts(data);
      if (!targetNodeId && data?.nodes?.[0]) {
        setNodeId(String(data.nodes[0].id));
      }
      if (!userId && data?.users?.[0]) {
        setUserId(String(data.users[0].id));
      }
      if (data?.storages?.[0] && !storage) {
        setStorage(data.storages[0].storage || data.storages[0]);
      }
      if (data?.bridges?.[0] && !bridge) {
        setBridge(data.bridges[0].iface || data.bridges[0]);
      }
    } catch (err: any) {
      toast("Failed to load provisioning options", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast, userId, storage, bridge]);

  useEffect(() => {
    loadOptions();
  }, []);

  const handleNodeChange = (nextNode: string) => {
    setNodeId(nextNode);
    loadOptions(nextNode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await api.post("/api/admin/servers/create", {
        nodeId: Number(nodeId),
        userId: Number(userId),
        type,
        name: name.trim(),
        hostname: name.trim(),
        password,
        cores: Number(cores),
        memory: Number(memory),
        disk: Number(disk),
        storage,
        bridge,
        ostemplate,
        durationDays: Number(durationDays) || 0,
      });
      toast("Server provisioned", { description: res?.message || "Deployment queued on Proxmox VE.", tone: "ok" });
      navigate("/admin/servers");
    } catch (err: any) {
      toast("Provisioning failed", { description: err?.message, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  const selectedNode = (opts?.nodes || []).find((n: any) => String(n.id) === String(nodeId));
  const selectedUser = (opts?.users || []).find((u: any) => String(u.id) === String(userId));

  if (loading) return <Skeleton className="h-96 w-full" />;

  return (
    <div>
      <PageHeader
        meta="ADMIN / PROVISION"
        title="Provision server"
        subtitle="Deploy a new KVM virtual machine or LXC container onto a connected Proxmox node."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)]">
        <div className="divide-y divide-[var(--rule)] bg-[var(--sheet)]">
          <SectionBand index="01" title="Placement & ownership" className="border-b-0">
            <div className="p-4 lg:p-6 grid sm:grid-cols-3 gap-4">
              <Field label="Target node">
                <Select value={nodeId} onChange={(e) => handleNodeChange(e.target.value)} required>
                  <option value="">Select node…</option>
                  {(opts?.nodes || []).map((n: any) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Assign owner">
                <Select value={userId} onChange={(e) => setUserId(e.target.value)} required>
                  <option value="">Select user…</option>
                  {(opts?.users || []).map((u: any) => (
                    <option key={u.id} value={u.id}>{u.username} ({u.email})</option>
                  ))}
                </Select>
              </Field>
              <Field label="Virtualization">
                <Select value={type} onChange={(e) => setType(e.target.value as "qemu" | "lxc")}>
                  <option value="lxc">LXC Container</option>
                  <option value="qemu">KVM Virtual Machine</option>
                </Select>
              </Field>
            </div>
          </SectionBand>

          <SectionBand index="02" title="Identity & credentials" className="border-b-0">
            <div className="p-4 lg:p-6 grid sm:grid-cols-2 gap-4">
              <Field label="Hostname / Name">
                <Input className="font-mono" value={name} onChange={(e) => setName(e.target.value)} placeholder="web-prod-01" required />
              </Field>
              <Field label="Root password">
                <Input className="font-mono" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Strong password" required />
              </Field>
            </div>
          </SectionBand>

          <SectionBand index="03" title="Hardware allocation" className="border-b-0">
            <div className="p-4 lg:p-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Field label="vCPU cores">
                <Input className="font-mono" type="number" min={1} max={128} value={cores} onChange={(e) => setCores(e.target.value)} required />
              </Field>
              <Field label="Memory (MB)">
                <Input className="font-mono" type="number" min={256} step={128} value={memory} onChange={(e) => setMemory(e.target.value)} required />
              </Field>
              <Field label="Disk (GB)">
                <Input className="font-mono" type="number" min={4} value={disk} onChange={(e) => setDisk(e.target.value)} required />
              </Field>
              <Field label="Expiry (days)" hint="0 = never">
                <Input className="font-mono" type="number" min={0} value={durationDays} onChange={(e) => setDurationDays(e.target.value)} />
              </Field>
            </div>
          </SectionBand>

          <SectionBand index="04" title="Storage, network & image" className="border-b-0">
            <div className="p-4 lg:p-6 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Storage pool">
                  <Input className="font-mono" value={storage} onChange={(e) => setStorage(e.target.value)} placeholder="local-lvm" />
                </Field>
                <Field label="Network bridge">
                  <Input className="font-mono" value={bridge} onChange={(e) => setBridge(e.target.value)} placeholder="vmbr0" />
                </Field>
              </div>
              <Field label="OS Template / ISO volume ID" hint="Optional — leave blank if using default template source.">
                <Input
                  value={ostemplate}
                  onChange={(e) => setOstemplate(e.target.value)}
                  placeholder="local:vztmpl/debian-12-standard.tar.zst"
                  className="font-mono"
                />
              </Field>
            </div>
          </SectionBand>
        </div>

        {/* Specification summary rail */}
        <aside className="bg-[var(--sheet-alt)] flex flex-col justify-between">
          <div>
            <div className="px-5 h-11 flex items-center border-b border-[var(--rule)] font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
              SPECIFICATION SHEET
            </div>
            <dl className="divide-y divide-[var(--rule)] font-mono text-xs">
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Node</dt>
                <dd className="text-[var(--ink)]">{selectedNode?.name || "—"}</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Owner</dt>
                <dd className="text-[var(--ink)]">{selectedUser?.username || "—"}</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Type</dt>
                <dd className="text-[var(--ink)] uppercase">{type}</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Hostname</dt>
                <dd className="text-[var(--ink)] truncate">{name || "—"}</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Compute</dt>
                <dd className="text-[var(--ink)] tabular-nums">{cores} vCPU · {memory} MB</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Disk</dt>
                <dd className="text-[var(--ink)] tabular-nums">{disk} GB ({storage || "auto"})</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Bridge</dt>
                <dd className="text-[var(--ink)]">{bridge || "vmbr0"}</dd>
              </div>
              <div className="px-5 py-2.5 flex justify-between gap-2">
                <dt className="text-[var(--ink-muted)]">Expiry</dt>
                <dd className="text-[var(--ink)]">{Number(durationDays) > 0 ? `${durationDays} days` : "never"}</dd>
              </div>
            </dl>
          </div>
          <div className="p-5 border-t border-[var(--rule)] flex flex-col gap-2">
            <Button type="submit" variant="primary" size="md" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Deploy instance</span>
            </Button>
            <Button variant="secondary" size="md" className="w-full" onClick={() => navigate("/admin/servers")}>
              Cancel
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
