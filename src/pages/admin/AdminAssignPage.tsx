import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { useRouter } from "../../lib/router";
import { api } from "../../lib/api";
import type { NodeItem, User } from "../../lib/types";
import { Button, Field, Input, PageHeader, SectionBand, Select } from "../../components/ui/Primitives";

export function AdminAssignPage() {
  const { toast } = useApp();
  const { navigate } = useRouter();
  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [resources, setResources] = useState<any[]>([]);
  const [nodeId, setNodeId] = useState("");
  const [userId, setUserId] = useState("");
  const [vmid, setVmid] = useState("");
  const [type, setType] = useState<"qemu" | "lxc">("qemu");
  const [name, setName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get<{ nodes: NodeItem[] }>("/api/admin/nodes"),
      api.get<{ users: User[] }>("/api/admin/users"),
    ])
      .then(([nRes, uRes]) => {
        setNodes(nRes.nodes || []);
        setUsers(uRes.users || []);
        if (nRes.nodes?.[0]) setNodeId(String(nRes.nodes[0].id));
        if (uRes.users?.[0]) setUserId(String(uRes.users[0].id));
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!nodeId) return;
    api
      .get(`/api/admin/proxmox/nodes/${nodeId}/resources`)
      .then((res) => setResources(Array.isArray(res.resources) ? res.resources : Array.isArray(res.vms) ? res.vms : []))
      .catch(() => setResources([]));
  }, [nodeId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post("/api/admin/servers/assign", {
        nodeId: Number(nodeId),
        userId: Number(userId),
        vmid: Number(vmid),
        type,
        name: name.trim() || undefined,
      });
      toast("Server assigned successfully", { tone: "ok" });
      navigate("/admin/servers");
    } catch (err: any) {
      toast("Assignment failed", { description: err?.message, tone: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <PageHeader
        meta="ADMIN / ASSIGN"
        title="Assign server"
        subtitle="Map an existing Proxmox VE virtual machine or container to a panel user account."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-[1fr_320px] divide-y lg:divide-y-0 lg:divide-x divide-[var(--rule)] border-b border-[var(--rule)]">
        <div className="divide-y divide-[var(--rule)] bg-[var(--sheet)]">
          <SectionBand index="01" title="Target node & owner" className="border-b-0">
            <div className="p-4 lg:p-6 grid sm:grid-cols-2 gap-4">
              <Field label="Proxmox node">
                <Select value={nodeId} onChange={(e) => setNodeId(e.target.value)} required>
                  <option value="">Select node…</option>
                  {nodes.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Target user">
                <Select value={userId} onChange={(e) => setUserId(e.target.value)} required>
                  <option value="">Select user…</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>{u.username} ({u.email})</option>
                  ))}
                </Select>
              </Field>
            </div>
          </SectionBand>

          <SectionBand index="02" title="Guest identifier" className="border-b-0">
            <div className="p-4 lg:p-6 space-y-4">
              {resources.length > 0 && (
                <Field label="Pick discovered guest (optional)">
                  <Select
                    value=""
                    onChange={(e) => {
                      const picked = resources.find((r) => String(r.vmid) === e.target.value);
                      if (picked) {
                        setVmid(String(picked.vmid));
                        setType(picked.type === "lxc" ? "lxc" : "qemu");
                        setName(picked.name || "");
                      }
                    }}
                  >
                    <option value="">Choose from Proxmox cluster…</option>
                    {resources.map((r) => (
                      <option key={r.vmid} value={r.vmid}>
                        [{r.type?.toUpperCase()}] {r.vmid} — {r.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}

              <div className="grid sm:grid-cols-3 gap-4">
                <Field label="VMID">
                  <Input type="number" className="font-mono" value={vmid} onChange={(e) => setVmid(e.target.value)} required />
                </Field>
                <Field label="Type">
                  <Select value={type} onChange={(e) => setType(e.target.value as "qemu" | "lxc")}>
                    <option value="qemu">KVM</option>
                    <option value="lxc">LXC</option>
                  </Select>
                </Field>
                <Field label="Display name">
                  <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Optional override" />
                </Field>
              </div>
            </div>
          </SectionBand>
        </div>

        <aside className="bg-[var(--sheet-alt)] flex flex-col justify-between">
          <div>
            <div className="px-5 h-11 flex items-center border-b border-[var(--rule)] font-mono text-[11px] font-semibold text-[var(--ink-muted)]">
              DISCOVERY
            </div>
            <div className="p-5 font-mono text-xs text-[var(--ink-muted)] space-y-2">
              <div className="flex justify-between">
                <span>Discovered guests</span>
                <span className="text-[var(--ink)] tabular-nums">{resources.length}</span>
              </div>
              <p className="font-sans text-xs text-[var(--ink-secondary)] pt-2">
                Select a node to automatically populate unassigned KVM and LXC guests from the Proxmox API, or enter the VMID manually.
              </p>
            </div>
          </div>
          <div className="p-5 border-t border-[var(--rule)] flex flex-col gap-2">
            <Button type="submit" variant="primary" size="md" className="w-full" disabled={submitting}>
              {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Assign to user</span>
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
