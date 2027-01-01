import React from "react";
import { Moon, Sun } from "lucide-react";
import { useApp } from "../../context/AppContext";
import { BrandMark } from "../../components/ui/Primitives";

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  const { settings, panelVersion, theme, toggleTheme } = useApp();
  const siteName = settings.site_name || "PX Cloud";

  return (
    <div className="min-h-screen flex flex-col bg-transparent text-[var(--ink)] relative">
      {/* Slim Frosted Top Bar */}
      <header className="h-14 px-5 lg:px-8 border-b border-[var(--rule)] px-topbar flex items-center justify-between gap-3 relative z-10">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandMark src={settings.site_icon} alt={siteName} size={26} />
          <span className="font-display font-bold text-[15px] text-[var(--ink)] truncate">{siteName}</span>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink)] hover:bg-[var(--sheet-hover)] cursor-pointer transition-colors"
        >
          {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* Centered Frosted Access Card */}
      <main className="flex-1 flex items-center justify-center px-4 py-12 relative z-10">
        <div className="w-full max-w-[430px] px-surface border border-[var(--rule-strong)] rounded-2xl overflow-hidden shadow-2xl">
          <div className="px-7 py-6 border-b border-[var(--rule)] px-surface-alt">
            <h1 className="font-display text-2xl font-bold text-[var(--ink)]">{title}</h1>
            <p className="text-[13px] text-[var(--ink-secondary)] mt-1">{subtitle}</p>
          </div>

          <div className="px-7 py-6">{children}</div>

          {footer && (
            <div className="px-7 py-4 border-t border-[var(--rule)] px-surface-alt text-xs text-[var(--ink-muted)]">
              {footer}
            </div>
          )}
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="h-10 px-5 lg:px-8 border-t border-[var(--rule)] px-topbar flex items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)] relative z-10">
        <span className="truncate">{siteName}</span>
        <span className="font-mono shrink-0">{panelVersion}</span>
      </footer>
    </div>
  );
}
