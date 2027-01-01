import { useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "../../components/ui/Primitives";
import { api } from "../../lib/api";
import { Link, useRouter } from "../../lib/router";
import { useApp } from "../../context/AppContext";

export function ForgotPasswordPage() {
  const { toast } = useApp();
  const { navigate } = useRouter();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [identifier, setIdentifier] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [maskedInfo, setMaskedInfo] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/forgot-password/request", {
        identifier: identifier.trim(),
        username: identifier.trim(),
      });
      setResetToken(res.resetToken || res.challengeToken || "");
      setMaskedInfo(res.maskedDiscord || res.message || "Reset code dispatched to Discord.");
      setStep("verify");
    } catch (err: any) {
      setError(err?.message || "Unable to initiate password reset.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await api.post("/api/auth/forgot-password/verify-reset", {
        challengeToken: resetToken,
        resetToken,
        code: code.trim(),
        newPassword,
      });
      toast("Password updated. Sign in to continue.", { tone: "ok" });
      navigate("/login", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Verification failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Password recovery"
      subtitle={step === "request" ? "Dispatch a one-time code to your linked Discord account." : maskedInfo}
      footer={
        <Link to="/login" className="font-mono text-[11px] text-[var(--signal-ink)] font-semibold hover:underline underline-offset-2">
          Back to sign in
        </Link>
      }
    >
      {error && (
        <div className="mb-4 px-3 py-2 border border-[var(--crit)] bg-[var(--crit-wash)] font-mono text-[11px] text-[var(--crit)]">
          {error}
        </div>
      )}
      {step === "request" ? (
        <form onSubmit={handleRequest} className="space-y-4">
          <Field label="USERNAME OR EMAIL" htmlFor="fp-ident">
            <Input id="fp-ident" value={identifier} onChange={(e) => setIdentifier(e.target.value)} required />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Dispatch code</span>
          </Button>
        </form>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          <Field label="VERIFICATION CODE" htmlFor="fp-code">
            <Input id="fp-code" className="font-mono tracking-widest" value={code} onChange={(e) => setCode(e.target.value)} required />
          </Field>
          <Field label="NEW PASSWORD" htmlFor="fp-newpw">
            <Input id="fp-newpw" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required minLength={8} />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Apply new password</span>
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
