import React, { useEffect } from "react";
import { X } from "lucide-react";
import { cn, safeImageUrl } from "../../lib/format";

export function BrandMark({
  src,
  alt = "PX Infrastructure",
  size = 26,
  className,
}: {
  src?: string | null;
  alt?: string;
  size?: number;
  className?: string;
}) {
  const resolved = safeImageUrl(src, "");
  if (!resolved) {
    return (
      <span
        aria-label={alt}
        className={cn(
          "inline-flex items-center justify-center shrink-0 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet-alt)] text-[var(--ink)] font-bold tracking-tight select-none",
          className
        )}
        style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.4)) }}
      >
        PX
      </span>
    );
  }
  return (
    <img
      src={resolved}
      alt={alt}
      width={size}
      height={size}
      referrerPolicy="no-referrer"
      className={cn(
        "object-cover shrink-0 rounded-lg border border-[var(--rule-strong)] bg-[var(--sheet-alt)]",
        className
      )}
      style={{ width: size, height: size }}
      onError={(e) => {
        e.currentTarget.style.display = "none";
      }}
    />
  );
}

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "ink";
  size?: "xs" | "sm" | "md" | "lg";
}

export function Button({
  variant = "secondary",
  size = "sm",
  className,
  type = "button",
  ...rest
}: ButtonProps) {
  const variants = {
    primary:
      "bg-[var(--signal)] text-white hover:bg-[var(--signal-hover)] border border-transparent",
    ink:
      "bg-[var(--ink)] text-[var(--canvas)] hover:opacity-90 border border-[var(--ink)]",
    secondary:
      "bg-[var(--sheet-alt)] text-[var(--ink)] hover:bg-[var(--sheet-hover)] border border-[var(--rule-strong)]",
    ghost:
      "bg-transparent text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] border border-transparent",
    danger:
      "bg-[var(--crit-wash)] text-[var(--crit)] hover:bg-[var(--crit)] hover:text-white border border-[var(--crit)]/35",
  };
  const sizes = {
    xs: "h-7 px-2.5 text-[11px] gap-1 font-medium",
    sm: "h-8 px-3.5 text-xs gap-1.5 font-medium",
    md: "h-9 px-4 text-xs gap-1.5 font-medium",
    lg: "h-10 px-5 text-sm gap-2 font-medium",
  };
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-45 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--signal)]",
        variants[variant],
        sizes[size],
        className
      )}
      {...rest}
    />
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--sheet-alt)] text-[var(--ink)] border border-[var(--rule-strong)] placeholder:text-[var(--ink-muted)] focus:border-[var(--signal)] outline-none transition-colors",
        className
      )}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full h-9 px-3 rounded-lg text-[13px] bg-[var(--sheet-alt)] text-[var(--ink)] border border-[var(--rule-strong)] focus:border-[var(--signal)] outline-none transition-colors",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...props }: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full px-3 py-2 rounded-lg text-[13px] bg-[var(--sheet-alt)] text-[var(--ink)] border border-[var(--rule-strong)] placeholder:text-[var(--ink-muted)] focus:border-[var(--signal)] outline-none transition-colors resize-y",
        className
      )}
      {...props}
    />
  );
}

export function Field({
  label,
  hint,
  htmlFor,
  children,
  className,
}: {
  label: string;
  hint?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5 min-w-0", className)}>
      <label htmlFor={htmlFor} className="text-[12px] font-medium text-[var(--ink-secondary)]">
        {label}
      </label>
      {children}
      {hint && <p className="text-[11px] text-[var(--ink-muted)]">{hint}</p>}
    </div>
  );
}

/**
 * Clean unboxed state label paired with subtle color text (no pill capsule enclosure).
 */
export function StatusCode({
  tone,
  label,
  className,
}: {
  tone: "ok" | "warn" | "danger" | "muted";
  label: string;
  className?: string;
}) {
  const styles = {
    ok: "text-[var(--ok)]",
    warn: "text-[var(--warn)]",
    danger: "text-[var(--crit)]",
    muted: "text-[var(--ink-muted)]",
  }[tone];

  return (
    <span
      className={cn(
        "inline-flex items-center font-mono text-[11px] font-medium whitespace-nowrap shrink-0 capitalize",
        styles,
        className
      )}
    >
      {label.toLowerCase()}
    </span>
  );
}

export const StatusText = StatusCode;

export function GaugeBar({
  value,
  max,
  tone,
  className,
}: {
  value: number;
  max: number;
  tone?: "accent" | "ok" | "warn" | "danger";
  className?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const fill =
    tone === "danger" || pct >= 90
      ? "bg-[var(--crit)]"
      : tone === "warn" || pct >= 75
        ? "bg-[var(--warn)]"
        : tone === "ok"
          ? "bg-[var(--ok)]"
          : "bg-[var(--signal)]";
  return (
    <div className={cn("h-1.5 w-full rounded-full bg-[var(--rule)] overflow-hidden", className)}>
      <div className={cn("h-full rounded-full transition-all duration-200", fill)} style={{ width: `${pct}%` }} />
    </div>
  );
}

export const MeterBar = GaugeBar;

export function SectionBand({
  index,
  title,
  meta,
  actions,
  children,
  className,
}: {
  index?: string;
  title: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("px-surface border-b border-[var(--rule)] min-w-0", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 min-h-[48px] py-2.5 border-b border-[var(--rule)] px-surface-alt">
        <div className="flex items-center gap-2.5 min-w-0">
          {index && (
            <span className="font-mono text-[11px] text-[var(--signal-ink)] font-medium shrink-0">
              {index}.
            </span>
          )}
          <h2 className="font-display text-[14px] font-semibold text-[var(--ink)] truncate">
            {title}
          </h2>
          {meta && (
            <span className="hidden sm:inline text-xs text-[var(--ink-muted)] truncate">
              · {meta}
            </span>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export function PageHeader({
  title,
  subtitle,
  meta,
  actions,
}: {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 px-5 sm:px-7 py-5 px-surface border-b border-[var(--rule)] min-w-0">
      <div className="min-w-0">
        {meta && (
          <div className="text-[11.5px] font-medium text-[var(--ink-muted)] mb-1 flex items-center gap-1.5 flex-wrap">
            {meta}
          </div>
        )}
        <h1 className="font-display text-2xl font-bold text-[var(--ink)] leading-tight truncate">
          {title}
        </h1>
        {subtitle && (
          <p className="text-[13px] text-[var(--ink-secondary)] mt-1 max-w-2xl">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  tabs,
  value,
  onChange,
  className,
}: {
  tabs: Array<{ id: T; label: string; count?: number }>;
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-1 px-surface-alt border-b border-[var(--rule)] px-5 sm:px-7 py-2 overflow-x-auto min-w-0",
        className
      )}
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={cn(
              "h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer",
              active
                ? "bg-[var(--signal)] text-white"
                : "text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)]"
            )}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={cn(
                  "ml-1.5 font-mono text-[10.5px] tabular-nums",
                  active ? "text-white/80" : "text-[var(--ink-muted)]"
                )}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-start justify-center px-6 py-12 px-surface">
      {icon && <div className="text-[var(--ink-muted)] mb-2.5">{icon}</div>}
      <h3 className="font-display text-sm font-semibold text-[var(--ink)]">{title}</h3>
      <p className="text-xs text-[var(--ink-muted)] mt-1 max-w-md">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("bg-[var(--sheet-alt)] rounded-xl animate-pulse", className)} />;
}

export function Modal({
  open,
  onClose,
  title,
  description,
  size = "md",
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: "sm" | "md" | "lg" | "xl";
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  const widths = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  }[size];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full px-surface border border-[var(--rule-strong)] rounded-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl",
          widths
        )}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[var(--rule)] px-surface-alt shrink-0">
          <div className="min-w-0">
            <h2 className="font-display text-base font-bold text-[var(--ink)] truncate">{title}</h2>
            {description && <p className="text-xs text-[var(--ink-muted)] mt-0.5">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}
