import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { AuthLayout } from "./AuthLayout";
import { Button, Field, Input } from "../../components/ui/Primitives";
import { api } from "../../lib/api";
import { Link, useRouter } from "../../lib/router";
import { useApp } from "../../context/AppContext";

interface StoredChallenge {
  challengeToken: string;
  maskedDiscord?: string;
  discordUsername?: string;
  resendCooldown?: number;
}

export function TwoFactorPage() {
  const { setUser, toast } = useApp();
  const { navigate } = useRouter();
  const [challenge, setChallenge] = useState<StoredChallenge | null>(null);
  const [code, setCode] = useState("");
  const [isBackup, setIsBackup] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("px_2fa_challenge");
      if (raw) {
        const parsed = JSON.parse(raw) as StoredChallenge;
        setChallenge(parsed);
        setCooldown(parsed.resendCooldown || 0);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setInterval(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearInterval(t);
  }, [cooldown]);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setError("");
    setSubmitting(true);
    try {
      const res = await api.post("/api/auth/2fa/verify", {
        challengeToken: challenge.challengeToken,
        code: code.trim(),
        isBackupCode: isBackup,
      });
      sessionStorage.removeItem("px_2fa_challenge");
      if (res.user) {
        setUser(res.user);
        toast("Two-factor verification accepted", { tone: "ok" });
        navigate(res.user.role === "admin" ? "/admin" : "/", { replace: true });
      }
    } catch (err: any) {
      setError(err?.message || "Invalid verification code.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!challenge || cooldown > 0) return;
    setError("");
    try {
      await api.post("/api/auth/2fa/resend", { challengeToken: challenge.challengeToken });
      setCooldown(60);
      toast("Code resent via Discord", { tone: "info" });
    } catch (err: any) {
      setError(err?.message || "Unable to resend code.");
    }
  };

  return (
    <AuthLayout
      title="Two-factor challenge"
      subtitle={
        challenge
          ? `${isBackup ? "Enter single-use recovery code" : "Enter 6-digit OTP sent to"} ${challenge.discordUsername || challenge.maskedDiscord || "Discord"}.`
          : "No active verification challenge."
      }
      footer={
        <div className="flex items-center justify-between font-mono text-[11px]">
          <Link to="/login" className="hover:text-[var(--ink)] underline underline-offset-2">
            Cancel
          </Link>
          {challenge && (
            <button
              type="button"
              onClick={() => {
                setIsBackup((v) => !v);
                setCode("");
              }}
              className="text-[var(--signal-ink)] font-semibold hover:underline underline-offset-2 cursor-pointer"
            >
              {isBackup ? "Use OTP code" : "Use backup code"}
            </button>
          )}
        </div>
      }
    >
      {!challenge ? (
        <Button variant="primary" size="lg" className="w-full" onClick={() => navigate("/login")}>
          Return to sign in
        </Button>
      ) : (
        <form onSubmit={handleVerify} className="space-y-4">
          {error && (
            <div className="px-3 py-2 border border-[var(--crit)] bg-[var(--crit-wash)] font-mono text-[11px] text-[var(--crit)]">
              {error}
            </div>
          )}
          <Field label={isBackup ? "BACKUP CODE" : "6-DIGIT DISCORD OTP"} htmlFor="tfa-code">
            <Input
              id="tfa-code"
              className="font-mono tracking-widest text-center text-base"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={isBackup ? "XXXX-XXXX-XXXX" : "000000"}
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" className="w-full" disabled={submitting}>
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Verify & enter</span>
          </Button>
          {!isBackup && (
            <Button type="button" variant="ghost" size="sm" className="w-full font-mono" disabled={cooldown > 0} onClick={handleResend}>
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </Button>
          )}
        </form>
      )}
    </AuthLayout>
  );
}
