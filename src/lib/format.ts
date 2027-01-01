export function formatBytes(bytes?: number | null, decimals = 1): string {
  const num = Number(bytes || 0);
  if (!Number.isFinite(num) || num <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB", "TB", "PB"];
  const i = Math.min(units.length - 1, Math.floor(Math.log(num) / Math.log(1024)));
  const val = num / Math.pow(1024, i);
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(decimals)} ${units[i]}`;
}

export function formatMiB(mib?: number | null): string {
  const num = Number(mib || 0);
  if (!Number.isFinite(num) || num <= 0) return "0 MB";
  if (num >= 1024) {
    return `${(num / 1024).toFixed(num % 1024 === 0 ? 0 : 1)} GB`;
  }
  return `${Math.round(num)} MB`;
}

export function formatUptime(seconds?: number | null): string {
  const sec = Math.floor(Number(seconds || 0));
  if (!Number.isFinite(sec) || sec <= 0) return "—";
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatPercent(ratioOrPct?: number | null, isRatio = true): string {
  const raw = Number(ratioOrPct || 0);
  if (!Number.isFinite(raw) || raw < 0) return "0%";
  const pct = isRatio ? raw * 100 : raw;
  return `${pct >= 10 ? pct.toFixed(1) : pct.toFixed(1)}%`;
}

export function formatRelativeTime(value?: string | number | null): string {
  if (!value) return "—";
  let ts: number;
  if (typeof value === "number") {
    ts = value < 1e12 ? value * 1000 : value;
  } else {
    const str = String(value);
    const normalized = str.includes("T") ? str : str.replace(" ", "T") + (str.endsWith("Z") ? "" : "Z");
    ts = Date.parse(normalized);
  }
  if (!Number.isFinite(ts)) return String(value);
  const diffSec = Math.round((Date.now() - ts) / 1000);
  if (diffSec < 10) return "just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function formatDateTime(value?: string | number | null): string {
  if (!value) return "—";
  let ts: number;
  if (typeof value === "number") {
    ts = value < 1e12 ? value * 1000 : value;
  } else {
    const str = String(value);
    const normalized = str.includes("T") ? str : str.replace(" ", "T") + (str.endsWith("Z") ? "" : "Z");
    ts = Date.parse(normalized);
  }
  if (!Number.isFinite(ts)) return String(value);
  return new Date(ts).toLocaleString();
}

export function safeImageUrl(url?: string | null, fallback = ""): string {
  const s = String(url || "").trim();
  if (!s) return fallback;
  if ((s.startsWith("/") && !s.startsWith("//")) || s.startsWith("https://") || s.startsWith("http://") || s.startsWith("data:image/")) {
    return s;
  }
  return fallback;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

export function statusLabel(status?: string | null, isSuspended?: boolean | number): string {
  if (isSuspended) return "Suspended";
  const st = String(status || "unknown").toLowerCase();
  if (st === "running") return "Running";
  if (st === "stopped") return "Stopped";
  if (st === "paused") return "Paused";
  if (st === "online") return "Online";
  if (st === "offline") return "Offline";
  if (st === "error") return "Error";
  return st.charAt(0).toUpperCase() + st.slice(1);
}

export function statusTone(status?: string | null, isSuspended?: boolean | number): "ok" | "warn" | "danger" | "muted" {
  if (isSuspended) return "warn";
  const st = String(status || "").toLowerCase();
  if (st === "running" || st === "online" || st === "ok") return "ok";
  if (st === "paused" || st === "degraded" || st === "warning") return "warn";
  if (st === "stopped" || st === "offline" || st === "error" || st === "failed") return "danger";
  return "muted";
}

export function parseTaskStatus(status?: string | null): { label: string; tone: "ok" | "warn" | "danger" | "muted" } {
  if (!status) return { label: "Running", tone: "warn" };
  if (status === "OK") return { label: "OK", tone: "ok" };
  if (status.toUpperCase().startsWith("WARNINGS")) return { label: "Warning", tone: "warn" };
  return { label: status.length > 36 ? status.slice(0, 36) + "…" : status, tone: "danger" };
}

export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Failed to read file."));
    reader.readAsDataURL(file);
  });
}
