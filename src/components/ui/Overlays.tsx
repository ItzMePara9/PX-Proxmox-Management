import { X } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Button } from "./Primitives";

export function ToastViewport() {
  const { toasts, dismissToast } = useApp();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
      {toasts.map((item) => {
        const tag =
          item.tone === "ok"
            ? { text: "OK", color: "text-[var(--ok)] bg-[var(--ok-wash)] border-[var(--ok)]/30" }
            : item.tone === "error"
              ? { text: "ERR", color: "text-[var(--crit)] bg-[var(--crit-wash)] border-[var(--crit)]/30" }
              : item.tone === "warn"
                ? { text: "WARN", color: "text-[var(--warn)] bg-[var(--warn-wash)] border-[var(--warn)]/30" }
                : { text: "INFO", color: "text-[var(--signal-ink)] bg-[var(--signal-wash)] border-[var(--signal)]/30" };
        return (
          <div
            key={item.id}
            className="pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-xl px-surface border border-[var(--rule-strong)] shadow-xl"
          >
            <span className={`font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${tag.color}`}>
              {tag.text}
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--ink)]">{item.title}</div>
              {item.description && (
                <div className="text-[11px] text-[var(--ink-muted)] mt-0.5 break-words">{item.description}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              className="p-0.5 rounded text-[var(--ink-muted)] hover:text-[var(--ink)] cursor-pointer shrink-0"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ConfirmDialogHost() {
  const { confirmState } = useApp();
  if (!confirmState) return null;

  const close = (val: boolean) => confirmState.resolve(val);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close(false);
      }}
    >
      <div className="w-full max-w-md rounded-2xl px-surface border border-[var(--rule-strong)] overflow-hidden shadow-2xl">
        <div className="px-5 py-4 border-b border-[var(--rule)] px-surface-alt">
          <h3 className="font-display text-base font-bold text-[var(--ink)]">{confirmState.title}</h3>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">{confirmState.description}</p>
          <div className="flex items-center justify-end gap-2 mt-5 pt-3 border-t border-[var(--rule)]">
            <Button variant="secondary" size="sm" onClick={() => close(false)}>
              {confirmState.cancelLabel || "Cancel"}
            </Button>
            <Button variant={confirmState.danger ? "danger" : "primary"} size="sm" onClick={() => close(true)}>
              {confirmState.confirmLabel || "Confirm"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
