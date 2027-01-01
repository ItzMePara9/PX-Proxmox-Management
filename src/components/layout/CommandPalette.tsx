import { useEffect, useMemo, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { useRouter } from "../../lib/router";

interface PaletteItem {
  code: string;
  label: string;
  group: string;
  action: () => void;
  keywords?: string;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, theme, toggleTheme } = useApp();
  const { navigate } = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery("");
      setCursor(0);
      window.setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (to: string) => () => {
      navigate(to);
      onClose();
    };
    const base: PaletteItem[] = [
      { code: "01", label: "Pulse", group: "Workspace", action: go("/"), keywords: "home summary dashboard pulse" },
      { code: "02", label: "Workloads", group: "Workspace", action: go("/servers"), keywords: "vm lxc vps instances workloads" },
      { code: "03", label: "Identity & Security", group: "Workspace", action: go("/profile"), keywords: "password discord 2fa profile account" },
    ];
    if (user?.role === "admin") {
      base.push(
        { code: "C1", label: "Datacenter", group: "Control", action: go("/admin"), keywords: "datacenter capacity health" },
        { code: "C2", label: "Hypervisors", group: "Control", action: go("/admin/nodes"), keywords: "nodes proxmox host shell storage network" },
        { code: "C3", label: "Fleet Directory", group: "Control", action: go("/admin/servers"), keywords: "all workloads guests vms" },
        { code: "C4", label: "New Instance", group: "Deploy", action: go("/admin/create-vps"), keywords: "deploy provision create" },
        { code: "C5", label: "Import Guest", group: "Deploy", action: go("/admin/assign"), keywords: "assign map existing" },
        { code: "C6", label: "Images & Subnets", group: "Deploy", action: go("/admin/templates"), keywords: "templates cidr ip pool" },
        { code: "C7", label: "Job Queue", group: "Deploy", action: go("/admin/tasks"), keywords: "tasks upid jobs" },
        { code: "G1", label: "Operators", group: "Governance", action: go("/admin/users"), keywords: "users accounts" },
        { code: "G2", label: "Access Tokens", group: "Governance", action: go("/admin/api-keys"), keywords: "api keys bearer" },
        { code: "G3", label: "Activity Log", group: "Governance", action: go("/admin/logs"), keywords: "audit events" },
        { code: "G4", label: "Preferences", group: "Governance", action: go("/admin/settings"), keywords: "settings branding video backdrop" }
      );
    }
    base.push({
      code: "UI",
      label: theme === "dark" ? "Switch to Light Appearance" : "Switch to Dark Appearance",
      group: "Display",
      action: () => {
        toggleTheme();
        onClose();
      },
      keywords: "theme dark light",
    });
    return base;
  }, [navigate, onClose, theme, toggleTheme, user?.role]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        (item.keywords || "").toLowerCase().includes(q)
    );
  }, [items, query]);

  useEffect(() => setCursor(0), [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[85] flex items-start justify-center pt-[12vh] p-4 bg-black/60 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg px-surface border border-[var(--rule-strong)] rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex items-center gap-3 px-4 h-12 border-b border-[var(--rule)] px-surface-alt">
          <Search className="w-4 h-4 text-[var(--signal-ink)] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => (filtered.length ? (c + 1) % filtered.length : 0));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => (filtered.length ? (c - 1 + filtered.length) % filtered.length : 0));
              } else if (e.key === "Enter" && filtered[cursor]) {
                e.preventDefault();
                filtered[cursor].action();
              }
            }}
            placeholder="Jump to workspace, hypervisor, or setting…"
            className="flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] outline-none"
          />
          <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--rule)] text-[var(--ink-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto divide-y divide-[var(--rule)]">
          {filtered.length === 0 ? (
            <div className="px-4 py-8 text-xs text-[var(--ink-muted)]">No matching destination.</div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === cursor;
              return (
                <button
                  key={item.code}
                  type="button"
                  onMouseEnter={() => setCursor(idx)}
                  onClick={item.action}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left text-xs cursor-pointer transition-colors ${
                    active ? "bg-[var(--signal-wash)] text-[var(--ink)]" : "text-[var(--ink-secondary)] hover:bg-[var(--sheet-hover)]"
                  }`}
                >
                  <span className="font-mono text-[10px] w-6 text-[var(--signal-ink)]">{item.code}</span>
                  <span className="flex-1 font-medium">{item.label}</span>
                  <span className="text-[11px] text-[var(--ink-muted)]">{item.group}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
