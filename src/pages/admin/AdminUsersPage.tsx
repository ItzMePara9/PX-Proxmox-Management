import { useCallback, useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ShieldOff } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import type { User } from "../../lib/types";
import { formatDateTime } from "../../lib/format";
import {
  Button,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";
import { LedgerTable, type LedgerColumn } from "../../components/ui/LedgerTable";

export function AdminUsersPage() {
  const { toast, confirm } = useApp();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin">("user");
  const [active, setActive] = useState(true);

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ users: User[] }>("/api/admin/users");
      setUsers(res.users || []);
    } catch (err: any) {
      toast("Failed to load users", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setUsername("");
    setEmail("");
    setPassword("");
    setRole("user");
    setActive(true);
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setUsername(u.username);
    setEmail(u.email);
    setPassword("");
    setRole(u.role);
    setActive(u.active);
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          username: username.trim(),
          email: email.trim(),
          role,
          active,
        };
        if (password) body.password = password;
        await api.patch(`/api/admin/users/${editing.id}`, body);
        toast("User updated", { tone: "ok" });
      } else {
        await api.post("/api/admin/users", {
          username: username.trim(),
          email: email.trim(),
          password,
          role,
        });
        toast("User created", { tone: "ok" });
      }
      setModalOpen(false);
      load();
    } catch (err: any) {
      toast("Save failed", { description: err?.message, tone: "error" });
    }
  };

  const reset2fa = async (u: User) => {
    const ok = await confirm({
      title: `Reset 2FA for ${u.username}?`,
      description: "This clears their two-factor enrollment and backup codes.",
      confirmLabel: "Reset 2FA",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post(`/api/admin/users/${u.id}/2fa/reset`, {});
      toast(`2FA reset for ${u.username}`, { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Reset failed", { description: err?.message, tone: "error" });
    }
  };

  const deleteUser = async (u: User) => {
    const ok = await confirm({
      title: `Delete account "${u.username}"?`,
      description: "Assigned servers for this user will be unmapped.",
      confirmLabel: "Delete user",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/api/admin/users/${u.id}`);
      toast("User deleted", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Delete failed", { description: err?.message, tone: "error" });
    }
  };

  const columns: LedgerColumn<User>[] = [
    {
      key: "username",
      header: "Account",
      sortValue: (u) => u.username,
      render: (u) => (
        <div>
          <div className="font-mono text-xs font-semibold text-[var(--ink)]">{u.username}</div>
          <div className="font-mono text-[11px] text-[var(--ink-muted)]">{u.email}</div>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role",
      sortValue: (u) => u.role,
      render: (u) => (
        <span className={`font-mono text-[11px] ${u.role === "admin" ? "text-[var(--signal-ink)] font-semibold" : "text-[var(--ink-secondary)]"}`}>
          {u.role.toUpperCase()}
        </span>
      ),
    },
    {
      key: "active",
      header: "State",
      sortValue: (u) => (u.active ? 1 : 0),
      render: (u) => <StatusCode tone={u.active ? "ok" : "muted"} label={u.active ? "active" : "disabled"} />,
    },
    {
      key: "created_at",
      header: "Created",
      align: "right",
      sortValue: (u) => u.created_at || "",
      render: (u) => (
        <span className="font-mono text-[11px] tabular-nums text-[var(--ink-muted)]">
          {formatDateTime(u.created_at)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (u) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="xs" variant="ghost" onClick={() => openEdit(u)} title="Edit user">
            <Pencil className="w-3.5 h-3.5" />
          </Button>
          <Button size="xs" variant="ghost" onClick={() => reset2fa(u)} title="Reset 2FA">
            <ShieldOff className="w-3.5 h-3.5" />
          </Button>
          <Button
            size="xs"
            variant="ghost"
            className="text-[var(--crit)] hover:bg-[var(--crit-wash)]"
            onClick={() => deleteUser(u)}
            title="Delete user"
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
        meta={`ADMIN / DIRECTORY · ${users.length} ACCOUNTS`}
        title="Users"
        subtitle="Manage platform accounts, roles, activation state, and two-factor resets."
        actions={
          <Button variant="primary" size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add user</span>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-72 w-full" />
      ) : (
        <div className="border-b border-[var(--rule)]">
          <LedgerTable
            rows={users}
            columns={columns}
            rowKey={(u) => u.id}
            searchText={(u) => `${u.username} ${u.email} ${u.role}`}
            searchPlaceholder="Filter username, email, role…"
            defaultSortKey="username"
          />
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit user · ${editing.username}` : "Create user account"}>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Username"><Input className="font-mono" value={username} onChange={(e) => setUsername(e.target.value)} required /></Field>
          <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
          <Field label="Password" hint={editing ? "Leave blank to keep existing password." : "Minimum 12 characters required."}>
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required={!editing} />
          </Field>
          <Field label="Role">
            <Select value={role} onChange={(e) => setRole(e.target.value as "user" | "admin")}>
              <option value="user">User</option>
              <option value="admin">Administrator</option>
            </Select>
          </Field>
          {editing && (
            <label className="flex items-center gap-2 text-xs font-mono text-[var(--ink-secondary)] cursor-pointer">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
              <span>Account active</span>
            </label>
          )}
          <div className="flex justify-end gap-2 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">{editing ? "Save changes" : "Create user"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
