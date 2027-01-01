import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, setCsrfToken } from "../lib/api";
import type { BootstrapPayload, SiteSettings, User } from "../lib/types";
import { useRealtimeSocket, type SocketConnectionState } from "../lib/socket";
import type { Socket } from "socket.io-client";

declare global {
  interface Window {
    __PX_BOOTSTRAP__?: BootstrapPayload;
  }
}

export type ThemeMode = "dark" | "light";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: "ok" | "error" | "info" | "warn";
}

export interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface AppContextValue {
  user: User | null;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  settings: SiteSettings;
  setSettings: React.Dispatch<React.SetStateAction<SiteSettings>>;
  allowRegistration: boolean;
  setupLocked: boolean;
  panelVersion: string;
  bootReady: boolean;
  refreshAuth: () => Promise<User | null>;
  refreshSettings: () => Promise<void>;
  theme: ThemeMode;
  toggleTheme: () => void;
  toast: (title: string, opts?: { description?: string; tone?: ToastItem["tone"] }) => void;
  toasts: ToastItem[];
  dismissToast: (id: string) => void;
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
  confirmState: (ConfirmOptions & { resolve: (val: boolean) => void }) | null;
  socket: Socket | null;
  socketState: SocketConnectionState;
}

const AppContext = createContext<AppContextValue | null>(null);

const THEME_STORAGE_KEY = "px.theme.v3";

function readInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {}
  return "dark";
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const boot = typeof window !== "undefined" ? window.__PX_BOOTSTRAP__ : undefined;

  if (boot?.csrfToken) {
    setCsrfToken(boot.csrfToken);
  }

  const [user, setUser] = useState<User | null>(boot?.user ?? null);
  const [settings, setSettings] = useState<SiteSettings>(boot?.settings ?? {});
  const [setupLocked, setSetupLocked] = useState<boolean>(boot?.setupLocked ?? true);
  const [panelVersion] = useState<string>(boot?.panelVersion ?? "v3.1");
  const [bootReady, setBootReady] = useState<boolean>(Boolean(boot));
  const [theme, setTheme] = useState<ThemeMode>(readInitialTheme);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<(ConfirmOptions & { resolve: (val: boolean) => void }) | null>(null);

  const allowRegistration =
    settings.allow_registration === "1" ||
    settings.allow_registration === true ||
    settings.allow_registration === "true";

  const { socket, state: socketState } = useRealtimeSocket(Boolean(user));

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {}
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (title: string, opts?: { description?: string; tone?: ToastItem["tone"] }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const item: ToastItem = {
        id,
        title,
        description: opts?.description,
        tone: opts?.tone || "info",
      };
      setToasts((prev) => [...prev.slice(-3), item]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const confirm = useCallback((opts: ConfirmOptions): Promise<boolean> => {
    return new Promise((resolve) => {
      setConfirmState({
        ...opts,
        resolve: (val: boolean) => {
          setConfirmState(null);
          resolve(val);
        },
      });
    });
  }, []);

  const refreshSettings = useCallback(async () => {
    try {
      const data = await api.get<{ settings: SiteSettings }>("/api/settings");
      if (data?.settings) setSettings(data.settings);
    } catch {}
  }, []);

  const refreshAuth = useCallback(async (): Promise<User | null> => {
    try {
      const data = await api.get<{ user: User; csrfToken?: string }>("/api/auth/me");
      if (data?.csrfToken) setCsrfToken(data.csrfToken);
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    if (!boot) {
      Promise.allSettled([
        refreshSettings(),
        api.get<{ setup_completed: boolean }>("/api/setup/status").then((r) => setSetupLocked(Boolean(r.setup_completed))),
        refreshAuth(),
      ]).finally(() => setBootReady(true));
    }
  }, [boot, refreshAuth, refreshSettings]);

  useEffect(() => {
    if (!socket) return;
    const onSettingsUpdated = (payload: { settings?: SiteSettings }) => {
      if (payload?.settings) setSettings(payload.settings);
    };
    socket.on("settings:updated", onSettingsUpdated);
    return () => {
      socket.off("settings:updated", onSettingsUpdated);
    };
  }, [socket]);

  useEffect(() => {
    if (settings.site_name) {
      document.title = settings.site_name;
    }
  }, [settings.site_name]);

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        settings,
        setSettings,
        allowRegistration,
        setupLocked,
        panelVersion,
        bootReady,
        refreshAuth,
        refreshSettings,
        theme,
        toggleTheme,
        toast,
        toasts,
        dismissToast,
        confirm,
        confirmState,
        socket,
        socketState,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
