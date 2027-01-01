import { useCallback, useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { api } from "../../lib/api";
import { Link } from "../../lib/router";
import { readFileAsDataUrl, safeImageUrl, statusLabel, statusTone } from "../../lib/format";
import {
  Button,
  Field,
  Input,
  Modal,
  PageHeader,
  SectionBand,
  Skeleton,
  StatusCode,
} from "../../components/ui/Primitives";

export function ProfilePage() {
  const { setUser, toast, confirm } = useApp();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [setupOtp, setSetupOtp] = useState("");
  const [setupToken, setSetupToken] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get("/api/user/profile");
      setProfile(data);
      setEmail(data?.user?.email || "");
      if (data?.user) setUser(data.user);
    } catch (err: any) {
      toast("Failed to load account", { description: err?.message, tone: "error" });
    } finally {
      setLoading(false);
    }
  }, [setUser, toast]);

  useEffect(() => {
    load();
  }, [load]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, string> = { email: email.trim() };
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }
      await api.patch("/api/user/profile", payload);
      setCurrentPassword("");
      setNewPassword("");
      toast("Account updated", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Update failed", { description: err?.message, tone: "error" });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await readFileAsDataUrl(file);
      await api.post("/api/user/avatar/upload", { data: dataUrl, filename: file.name });
      toast("Avatar updated", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Upload failed", { description: err?.message, tone: "error" });
    }
  };

  const connectDiscord = async () => {
    try {
      const res = await api.get<{ url?: string }>("/api/auth/discord/connect");
      if (res.url) window.location.href = res.url;
    } catch (err: any) {
      toast("Discord link unavailable", { description: err?.message, tone: "error" });
    }
  };

  const unlinkDiscord = async () => {
    const ok = await confirm({
      title: "Unlink Discord?",
      description: "Discord 2FA verification will pause until re-linked.",
      confirmLabel: "Unlink",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post("/api/auth/discord/unlink", {});
      toast("Discord unlinked", { tone: "info" });
      load();
    } catch (err: any) {
      toast("Unlink failed", { description: err?.message, tone: "error" });
    }
  };

  const start2fa = async () => {
    try {
      const res = await api.post("/api/auth/2fa/setup/start", {});
      setSetupToken(res.challengeToken || "pending");
      toast("OTP sent to Discord DM", { tone: "info" });
    } catch (err: any) {
      toast("Setup failed", { description: err?.message, tone: "error" });
    }
  };

  const confirm2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post("/api/auth/2fa/setup/confirm", {
        challengeToken: setupToken,
        code: setupOtp.trim(),
      });
      setSetupToken(null);
      setSetupOtp("");
      if (Array.isArray(res.backupCodes)) setBackupCodes(res.backupCodes);
      toast("2FA enabled", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Invalid code", { description: err?.message, tone: "error" });
    }
  };

  const disable2fa = async () => {
    const ok = await confirm({
      title: "Disable 2FA?",
      description: "Your account will only require password authentication.",
      confirmLabel: "Disable",
      danger: true,
    });
    if (!ok) return;
    try {
      await api.post("/api/auth/2fa/disable", {});
      toast("2FA disabled", { tone: "info" });
      load();
    } catch (err: any) {
      toast("Failed", { description: err?.message, tone: "error" });
    }
  };

  const regenerateCodes = async () => {
    try {
      const res = await api.post("/api/auth/2fa/backup-codes/regenerate", {});
      if (Array.isArray(res.backupCodes)) setBackupCodes(res.backupCodes);
      toast("Recovery codes regenerated", { tone: "ok" });
      load();
    } catch (err: any) {
      toast("Failed", { description: err?.message, tone: "error" });
    }
  };

  if (loading) return <div className="p-6"><Skeleton className="h-96 w-full" /></div>;
  const u = profile?.user;
  const servers = profile?.stats?.servers || [];

  return (
    <div className="flex flex-col flex-1">
      <PageHeader meta={`ROLE: ${u?.role?.toUpperCase() || "USER"} · ID: ${u?.uuid || "—"}`} title="Account & security" />

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] flex-1 bg-[var(--sheet)] min-w-0">
        <div className="lg:border-r lg:border-[var(--rule)] min-w-0">
          <SectionBand index="01" title="Operator credentials">
            <div className="p-4 lg:p-6 space-y-5">
              <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-[var(--rule)]">
                {safeImageUrl(u?.avatar_url, "") ? (
                  <img
                    src={safeImageUrl(u?.avatar_url, "")}
                    alt={u?.username}
                    className="w-12 h-12 object-cover border border-[var(--rule-strong)]"
                  />
                ) : (
                  <span className="w-12 h-12 inline-flex items-center justify-center border border-[var(--rule-strong)] bg-[var(--sheet-alt)] text-[var(--ink)] font-bold text-sm">
                    {(u?.username || "U").slice(0, 2).toUpperCase()}
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="font-display font-bold text-base text-[var(--ink)]">{u?.username}</div>
                  <div className="font-mono text-xs text-[var(--ink-muted)] truncate">{u?.email}</div>
                </div>
                <label className="cursor-pointer">
                  <input type="file" accept="image/*" className="sr-only" onChange={handleAvatarUpload} />
                  <span className="inline-flex items-center gap-1.5 h-8 px-3 border border-[var(--rule-strong)] text-xs hover:bg-[var(--sheet-hover)]">
                    <Upload className="w-3.5 h-3.5" /> Avatar
                  </span>
                </label>
              </div>

              <form onSubmit={saveProfile} className="space-y-4">
                <Field label="EMAIL ADDRESS"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></Field>
                <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--rule)]">
                  <Field label="CURRENT PASSWORD" hint="Required when updating password">
                    <Input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
                  </Field>
                  <Field label="NEW PASSWORD">
                    <Input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
                  </Field>
                </div>
                <div className="flex justify-end">
                  <Button type="submit" variant="primary" disabled={saving}>Save changes</Button>
                </div>
              </form>
            </div>
          </SectionBand>
        </div>

        <div className="min-w-0">
          <SectionBand
            index="02"
            title="Two-factor & Discord"
            actions={<StatusCode tone={u?.two_factor_enabled ? "ok" : "muted"} label={u?.two_factor_enabled ? "2FA ON" : "2FA OFF"} />}
          >
            <div className="p-4 lg:p-6 space-y-3 text-xs">
              {u?.discord_id ? (
                <>
                  <div className="flex items-center justify-between gap-3 p-3 rounded-md border border-[var(--rule)] bg-[var(--sheet-alt)]">
                    <div className="min-w-0">
                      <div className="font-medium text-[var(--ink)] truncate">{u.discord_username || "Discord linked"}</div>
                      <div className="font-mono text-[11px] text-[var(--ink-muted)] truncate">{u.discord_id}</div>
                    </div>
                    <Button size="xs" variant="ghost" onClick={unlinkDiscord}>Unlink</Button>
                  </div>
                  {!u.two_factor_enabled ? (
                    setupToken ? (
                      <form onSubmit={confirm2fa} className="space-y-2">
                        <Input value={setupOtp} onChange={(e) => setSetupOtp(e.target.value)} placeholder="6-digit Discord OTP" className="font-mono" required />
                        <Button type="submit" variant="primary" size="sm" className="w-full">Confirm & enable</Button>
                      </form>
                    ) : (
                      <Button variant="primary" size="sm" className="w-full" onClick={start2fa}>Enable Discord 2FA</Button>
                    )
                  ) : (
                    <div className="flex items-center gap-2 flex-wrap">
                      <Button size="sm" variant="secondary" onClick={regenerateCodes}>
                        Regenerate codes ({u.two_factor_backup_codes_count ?? 0})
                      </Button>
                      <Button size="sm" variant="danger" onClick={disable2fa}>Disable 2FA</Button>
                    </div>
                  )}
                </>
              ) : (
                <>
                  <p className="text-[var(--ink-muted)]">Connect Discord to enable DM one-time codes for sign-in and password resets.</p>
                  <Button size="sm" variant="secondary" onClick={connectDiscord}>Connect Discord</Button>
                </>
              )}
            </div>
          </SectionBand>

          <SectionBand index="03" title="Assigned instances" meta={`${servers.length}`}>
            {servers.length === 0 ? (
              <div className="px-4 lg:px-6 py-6 font-mono text-xs text-[var(--ink-muted)]">None assigned.</div>
            ) : (
              <ul className="divide-y divide-[var(--rule)] max-h-64 overflow-y-auto">
                {servers.map((s: any) => (
                  <li key={s.id}>
                    <Link to={`/servers/${s.id}`} className="flex items-center justify-between px-4 lg:px-6 py-2.5 text-xs hover:bg-[var(--sheet-hover)]">
                      <span><span className="font-medium text-[var(--ink)]">{s.name}</span> <span className="font-mono text-[var(--ink-muted)]">#{s.vmid}</span></span>
                      <StatusCode tone={statusTone(s.status)} label={statusLabel(s.status).toUpperCase()} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </SectionBand>
        </div>
      </div>

      <Modal open={Boolean(backupCodes)} onClose={() => setBackupCodes(null)} title="Backup recovery codes">
        <p className="text-xs text-[var(--ink-muted)] mb-3">Each code works once if Discord is unreachable.</p>
        <div className="grid grid-cols-2 gap-2 p-3 border border-[var(--rule)] bg-[var(--sheet-alt)] font-mono text-xs">
          {(backupCodes || []).map((c) => <div key={c} className="select-all">{c}</div>)}
        </div>
      </Modal>
    </div>
  );
}
