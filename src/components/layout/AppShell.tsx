import React, { useEffect, useState } from "react";
import {
  LogOut,
  Menu,
  Moon,
  Search,
  Sun,
  X,
} from "lucide-react";
import { useApp } from "../../context/AppContext";
import { Link, useRouter } from "../../lib/router";
import { api } from "../../lib/api";
import { cn, safeImageUrl } from "../../lib/format";
import { BrandMark } from "../ui/Primitives";
import { CommandPalette } from "./CommandPalette";

interface NavItem {
  to: string;
  label: string;
  match: (path: string) => boolean;
}

interface SubNavGroup {
  match: (path: string) => boolean;
  items: NavItem[];
}

const WORKSPACE_NAV: NavItem[] = [
  { to: "/", label: "Pulse", match: (p) => p === "/" || p === "/overview" },
  { to: "/servers", label: "Workloads", match: (p) => p === "/servers" || p.startsWith("/servers/") },
  { to: "/profile", label: "Identity", match: (p) => p === "/profile" },
];

const CONTROL_NAV: NavItem[] = [
  { to: "/admin", label: "Datacenter", match: (p) => p === "/admin" || p === "/admin/overview" },
  { to: "/admin/nodes", label: "Hypervisors", match: (p) => p.startsWith("/admin/nodes") },
  { to: "/admin/servers", label: "Fleet", match: (p) => p.startsWith("/admin/servers") },
  {
    to: "/admin/create-vps",
    label: "Deploy",
    match: (p) =>
      p.startsWith("/admin/create-vps") ||
      p.startsWith("/admin/assign") ||
      p.startsWith("/admin/templates") ||
      p.startsWith("/admin/tasks"),
  },
  {
    to: "/admin/users",
    label: "Governance",
    match: (p) =>
      p.startsWith("/admin/users") ||
      p.startsWith("/admin/api-keys") ||
      p.startsWith("/admin/logs") ||
      p.startsWith("/admin/settings"),
  },
];

const CONTROL_SUBNAV: SubNavGroup[] = [
  {
    match: (p) =>
      p.startsWith("/admin/create-vps") ||
      p.startsWith("/admin/assign") ||
      p.startsWith("/admin/templates") ||
      p.startsWith("/admin/tasks"),
    items: [
      { to: "/admin/create-vps", label: "New Instance", match: (p) => p.startsWith("/admin/create-vps") },
      { to: "/admin/assign", label: "Import Guest", match: (p) => p.startsWith("/admin/assign") },
      { to: "/admin/templates", label: "Images & Subnets", match: (p) => p.startsWith("/admin/templates") },
      { to: "/admin/tasks", label: "Job Queue", match: (p) => p.startsWith("/admin/tasks") },
    ],
  },
  {
    match: (p) =>
      p.startsWith("/admin/users") ||
      p.startsWith("/admin/api-keys") ||
      p.startsWith("/admin/logs") ||
      p.startsWith("/admin/settings"),
    items: [
      { to: "/admin/users", label: "Operators", match: (p) => p.startsWith("/admin/users") },
      { to: "/admin/api-keys", label: "Access Tokens", match: (p) => p.startsWith("/admin/api-keys") },
      { to: "/admin/logs", label: "Activity Log", match: (p) => p.startsWith("/admin/logs") },
      { to: "/admin/settings", label: "Preferences", match: (p) => p.startsWith("/admin/settings") },
    ],
  },
];

/**
 * Horizontal Top Command Shell — completely replaces the traditional fixed
 * left sidebar with an airy, single-row top bar and floating framed canvas
 * so full-viewport background media shines across the entire panel.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, setUser, settings, panelVersion, theme, toggleTheme, toast } = useApp();
  const { pathname, navigate } = useRouter();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAdmin = user?.role === "admin";
  const isControlRoute = pathname.startsWith("/admin");
  const activeNav = isControlRoute && isAdmin ? CONTROL_NAV : WORKSPACE_NAV;
  const subNav = isControlRoute && isAdmin
    ? CONTROL_SUBNAV.find((g) => g.match(pathname))
    : undefined;

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      } else if (e.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const handleLogout = async () => {
    try {
      await api.post("/api/auth/logout");
    } catch {}
    setUser(null);
    toast("Signed out", { tone: "info" });
    navigate("/login", { replace: true });
  };

  const brandName = settings.site_name || "PX Cloud";

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[var(--ink)] relative">
      {/* Slim Full-Width Frosted Top Navigation Bar */}
      <header className="sticky top-0 z-30 h-14 px-topbar border-b border-[var(--rule)] shrink-0">
        <div className="max-w-[1440px] h-full mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Title */}
          <div className="flex items-center gap-3 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 -ml-2 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link
              to={isControlRoute && isAdmin ? "/admin" : "/"}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0"
            >
              <BrandMark src={settings.site_icon} alt={brandName} size={26} />
              <span className="font-display font-bold text-[15px] text-[var(--ink)] tracking-tight">
                {brandName}
              </span>
            </Link>
          </div>

          {/* Zone 2: Clean Single-Line Primary Nav Links */}
          <nav className="hidden lg:flex items-center gap-6 h-full shrink-0" aria-label="Primary navigation">
            {activeNav.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative h-full inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors",
                    active
                      ? "text-[var(--ink)]"
                      : "text-[var(--ink-muted)] hover:text-[var(--ink)]"
                  )}
                >
                  {item.label}
                  {active && (
                    <span className="absolute left-0 right-0 bottom-0 h-[2px] bg-[var(--signal)] rounded-t" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Focused Utility Actions */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label="Quick search"
              title="Quick jump (⌘K)"
              className="inline-flex items-center justify-center h-8 px-2.5 gap-1.5 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden xl:inline font-mono text-[10px] text-[var(--ink-muted)]">⌘K</span>
            </button>

            {isAdmin && (
              <Link
                to={isControlRoute ? "/" : "/admin"}
                className="hidden sm:inline-flex items-center h-8 px-3 rounded-lg bg-[var(--signal)] text-white text-xs font-medium whitespace-nowrap shrink-0 hover:bg-[var(--signal-hover)] transition-colors"
              >
                {isControlRoute ? "Workspace" : "Control Plane"}
              </Link>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              title={theme === "dark" ? "Light appearance" : "Dark appearance"}
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--crit)] hover:bg-[var(--crit-wash)] cursor-pointer transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-[280px] max-w-[85vw] h-full px-surface border-r border-[var(--rule-strong)] flex flex-col">
            <div className="h-14 px-5 flex items-center justify-between border-b border-[var(--rule)]">
              <div className="flex items-center gap-2.5 min-w-0">
                <BrandMark src={settings.site_icon} alt={brandName} size={24} />
                <span className="font-display font-bold text-sm truncate">{brandName}</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isAdmin && (
              <div className="px-4 pt-4">
                <div className="grid grid-cols-2 p-1 rounded-lg bg-[var(--sheet-alt)] border border-[var(--rule)] text-xs font-medium">
                  <Link
                    to="/"
                    className={cn(
                      "py-1.5 rounded-md text-center transition-colors",
                      !isControlRoute ? "bg-[var(--signal)] text-white" : "text-[var(--ink-muted)]"
                    )}
                  >
                    Workspace
                  </Link>
                  <Link
                    to="/admin"
                    className={cn(
                      "py-1.5 rounded-md text-center transition-colors",
                      isControlRoute ? "bg-[var(--signal)] text-white" : "text-[var(--ink-muted)]"
                    )}
                  >
                    Control
                  </Link>
                </div>
              </div>
            )}

            <nav className="flex-1 overflow-y-auto p-4 space-y-5">
              <div className="space-y-1">
                {activeNav.map((item) => {
                  const active = item.match(pathname);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "flex items-center px-3 h-10 rounded-lg text-sm font-medium transition-colors",
                        active
                          ? "bg-[var(--signal-wash)] text-[var(--signal-ink)]"
                          : "text-[var(--ink-secondary)] hover:bg-[var(--sheet-hover)]"
                      )}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              {isControlRoute && isAdmin && (
                <div className="space-y-1 pt-4 border-t border-[var(--rule)]">
                  <div className="px-3 mb-2 text-[11px] font-medium text-[var(--ink-muted)]">
                    Quick Sections
                  </div>
                  {CONTROL_SUBNAV.flatMap((g) => g.items).map((item) => {
                    const active = item.match(pathname);
                    return (
                      <Link
                        key={item.to}
                        to={item.to}
                        className={cn(
                          "flex items-center px-3 h-9 rounded-lg text-xs font-medium transition-colors",
                          active
                            ? "text-[var(--signal-ink)] bg-[var(--signal-wash)]"
                            : "text-[var(--ink-secondary)] hover:bg-[var(--sheet-hover)]"
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </nav>

            <div className="p-4 border-t border-[var(--rule)] flex items-center gap-3">
              {safeImageUrl(user?.avatar_url, "") ? (
                <img
                  src={safeImageUrl(user?.avatar_url, "")}
                  alt={user?.username || "Operator"}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover border border-[var(--rule-strong)] shrink-0"
                />
              ) : (
                <span className="w-8 h-8 rounded-lg inline-flex items-center justify-center border border-[var(--rule-strong)] bg-[var(--sheet-alt)] text-[var(--ink)] font-bold text-xs shrink-0">
                  {(user?.username || "U").slice(0, 2).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold truncate">{user?.username}</div>
                <div className="text-[11px] text-[var(--ink-muted)] truncate capitalize">
                  {user?.role || "member"} · {panelVersion}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Centered Floating Workspace Canvas — lets full-screen background video shine around and behind panels */}
      <div className="flex-1 w-full max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col min-w-0">
        {subNav && (
          <div className="mb-4 px-surface border border-[var(--rule)] rounded-xl px-2 py-1.5 flex items-center gap-1 overflow-x-auto shrink-0">
            {subNav.items.map((item) => {
              const active = item.match(pathname);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "h-8 px-3.5 rounded-lg inline-flex items-center text-xs font-medium whitespace-nowrap shrink-0 transition-colors",
                    active
                      ? "bg-[var(--signal)] text-white"
                      : "text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
        )}

        <main className="flex-1 min-w-0 flex flex-col rounded-2xl border border-[var(--rule)] px-surface overflow-hidden">
          {children}
        </main>

        {/* Quiet Single-Line Footer */}
        <footer className="mt-4 px-1 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[var(--ink-muted)]">
          <div className="flex items-center gap-2">
            <span>{brandName}</span>
            <span aria-hidden="true">·</span>
            <span>{user?.username}</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/profile" className="hover:text-[var(--ink)] transition-colors">
              Identity
            </Link>
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hover:text-[var(--ink)] transition-colors cursor-pointer"
            >
              Quick jump
            </button>
          </div>
        </footer>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}
