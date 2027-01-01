import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "../../components/ui/Primitives";
import { api } from "../../lib/api";
import { useRouter } from "../../lib/router";
import { useApp } from "../../context/AppContext";

export function SetupPage() {
  const { toast } = useApp();
  const { navigate } = useRouter();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/setup/admin", {
        username: username.trim(),
        email: email.trim(),
        password,
      });
      toast(res.message || "Administrator initialized.", { tone: "ok" });
      navigate("/login", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Setup failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Initialize administrator"
      subtitle="Create the primary administrator account to lock initial setup."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="px-3 py-2 border border-[var(--crit)] bg-[var(--crit-wash)] font-mono text-[11px] text-[var(--crit)]">
            {error}
          </div>
        )}
        <Field label="ADMIN USERNAME" htmlFor="setup-user">
          <Input id="setup-user" value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} />
        </Field>
        <Field label="ADMIN EMAIL" htmlFor="setup-email">
          <Input id="setup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Field>
        <Field label="PASSWORD" htmlFor="setup-pw" hint="Minimum 8 characters. Setup locks permanently after submission.">
          <Input id="setup-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} />
        </Field>
        <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span>Initialize panel</span>
        </Button>
      </form>
    </AuthLayout>
  );
}
