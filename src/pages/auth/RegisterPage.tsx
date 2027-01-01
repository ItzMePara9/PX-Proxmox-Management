import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "../../components/ui/Primitives";
import { api } from "../../lib/api";
import { Link, useRouter } from "../../lib/router";
import { useApp } from "../../context/AppContext";

export function RegisterPage() {
  const { allowRegistration, setUser, toast } = useApp();
  const { navigate } = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password !== confirmPw) {
      setError("Passwords do not match.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/register", {
        username: username.trim(),
        email: email.trim(),
        password,
      });
      if (res.user) {
        setUser(res.user);
        toast("Account created", { tone: "ok" });
        navigate("/", { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || "Unable to create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create account"
      subtitle="Provision a standard workspace account."
      footer={
        <div className="flex items-center justify-between font-mono text-[11px]">
          <span>Already registered?</span>
          <Link to="/login" className="text-[var(--signal-ink)] font-semibold hover:underline underline-offset-2">
            Sign in
          </Link>
        </div>
      }
    >
      {!allowRegistration ? (
        <div className="p-3.5 border border-[var(--rule)] bg-[var(--sheet-alt)] text-xs text-[var(--ink-secondary)]">
          Public registration is disabled by administrator policy.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="px-3 py-2 border border-[var(--crit)] bg-[var(--crit-wash)] font-mono text-[11px] text-[var(--crit)]">
              {error}
            </div>
          )}
          <Field label="USERNAME" htmlFor="reg-username" hint="3–32 chars (letters, digits, . _ -)">
            <Input id="reg-username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </Field>
          <Field label="EMAIL" htmlFor="reg-email">
            <Input id="reg-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Field label="PASSWORD" htmlFor="reg-pw" hint="Minimum 8 characters.">
            <Input id="reg-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Field label="CONFIRM PASSWORD" htmlFor="reg-pw2">
            <Input id="reg-pw2" type="password" value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} required />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Register</span>
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
