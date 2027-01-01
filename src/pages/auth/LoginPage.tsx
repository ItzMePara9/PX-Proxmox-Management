import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "../../components/ui/Primitives";
import { api } from "../../lib/api";
import { Link, useRouter } from "../../lib/router";
import { useApp } from "../../context/AppContext";

export function LoginPage() {
  const { setUser, allowRegistration, toast } = useApp();
  const { navigate } = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/login", { username: username.trim(), password });
      if (res.requires2FA && res.challengeToken) {
        sessionStorage.setItem(
          "px_2fa_challenge",
          JSON.stringify({
            challengeToken: res.challengeToken,
            maskedDiscord: res.maskedDiscord,
            discordUsername: res.discordUsername,
            expiresIn: res.expiresIn,
            resendCooldown: res.resendCooldown,
          })
        );
        navigate("/2fa");
        return;
      }
      if (res.user) {
        setUser(res.user);
        toast(`Authenticated as ${res.user.username}`, { tone: "ok" });
        navigate(res.user.role === "admin" ? "/admin" : "/", { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || "Invalid credentials.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Operator sign in"
      subtitle="Verify your identity to access compute instances and cluster controls."
      footer={
        <div className="flex items-center justify-between gap-3 font-mono text-[11px]">
          <Link to="/forgot-password" className="hover:text-[var(--ink)] underline underline-offset-2">
            Reset password
          </Link>
          {allowRegistration && (
            <Link to="/register" className="text-[var(--signal-ink)] font-semibold hover:underline underline-offset-2">
              Register account
            </Link>
          )}
        </div>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3 py-2 border border-[var(--crit)] bg-[var(--crit-wash)] font-mono text-[11px] text-[var(--crit)]">
            {error}
          </div>
        )}
        <Field label="USERNAME OR EMAIL" htmlFor="login-username">
          <Input
            id="login-username"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="admin"
            required
          />
        </Field>
        <Field label="PASSWORD" htmlFor="login-password">
          <Input
            id="login-password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••••••"
            required
          />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Sign in</span>
        </Button>
      </form>
    </AuthLayout>
  );
}
