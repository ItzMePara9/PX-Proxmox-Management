import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCw } from "lucide-react";
import { api } from "../../lib/api";
import { StatusCode } from "../ui/Primitives";

declare global {
  interface Window {
    Terminal?: any;
    FitAddon?: { FitAddon?: any };
  }
}

function loadScriptOnce(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      if ((existing as HTMLScriptElement).dataset.loaded === "true") return resolve();
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error(`Failed to load ${src}`)), { once: true });
      return;
    }
    const el = document.createElement("script");
    el.src = src;
    el.async = true;
    el.onload = () => {
      el.dataset.loaded = "true";
      resolve();
    };
    el.onerror = () => reject(new Error(`Failed to load ${src}`));
    document.head.appendChild(el);
  });
}

export function XtermConsole({
  title,
  sessionEndpoint,
  wsPath,
  body,
  heightClass = "h-[560px]",
}: {
  title: string;
  sessionEndpoint: string;
  wsPath: "/ws/console" | "/ws/node-shell";
  body?: Record<string, unknown>;
  heightClass?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const termRef = useRef<any>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let resizeObs: ResizeObserver | null = null;
    let pingTimer: number | null = null;

    const connect = async () => {
      if (!mountRef.current) return;
      setStatus("connecting");
      setErrorMsg("");

      try {
        await loadScriptOnce("/xterm/lib/xterm.js");
        await loadScriptOnce("/xterm-addon-fit/lib/xterm-addon-fit.js");
        if (cancelled) return;

        const resp = await api.post<{ sessionId: string }>(sessionEndpoint, body || {});
        if (cancelled) return;

        const TermCtor = window.Terminal;
        const FitCtor = window.FitAddon?.FitAddon;
        if (!TermCtor) throw new Error("Terminal runtime unavailable.");

        mountRef.current.innerHTML = "";
        const term = new TermCtor({
          cursorBlink: true,
          fontSize: 13,
          fontFamily: '"IBM Plex Mono", ui-monospace, monospace',
          theme: {
            background: "#090d14",
            foreground: "#e2e8f0",
            cursor: "#38bdf8",
            selectionBackground: "rgba(14,165,233,0.28)",
          },
        });
        termRef.current = term;

        const fit = FitCtor ? new FitCtor() : null;
        if (fit) term.loadAddon(fit);
        term.open(mountRef.current);
        if (fit) fit.fit();

        const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const ws = new WebSocket(`${proto}//${window.location.host}${wsPath}?session=${encodeURIComponent(resp.sessionId)}`);
        wsRef.current = ws;

        const sendResize = () => {
          if (fit) {
            try { fit.fit(); } catch {}
          }
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: "resize", cols: term.cols, rows: term.rows }));
          }
        };

        ws.onopen = () => {
          sendResize();
          pingTimer = window.setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "ping" }));
          }, 15000);
        };

        ws.onmessage = (evt) => {
          try {
            const msg = JSON.parse(String(evt.data));
            if (msg.type === "status") {
              if (msg.status === "connected") {
                setStatus("connected");
                sendResize();
              } else if (msg.status === "disconnected") setStatus("idle");
            } else if (msg.type === "data" && typeof msg.data === "string") {
              term.write(msg.data);
            } else if (msg.type === "error") {
              setStatus("error");
              setErrorMsg(msg.message || "Console error.");
            }
          } catch {}
        };

        ws.onerror = () => {
          if (!cancelled) {
            setStatus("error");
            setErrorMsg("WebSocket connection failed.");
          }
        };
        ws.onclose = () => {
          if (!cancelled) setStatus((prev) => (prev === "error" ? prev : "idle"));
        };
        term.onData((data: string) => {
          if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ type: "input", data }));
        });

        resizeObs = new ResizeObserver(sendResize);
        resizeObs.observe(mountRef.current);
      } catch (err: any) {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err?.message || "Unable to open terminal session.");
        }
      }
    };

    connect();
    return () => {
      cancelled = true;
      if (pingTimer) window.clearInterval(pingTimer);
      if (resizeObs) resizeObs.disconnect();
      try { wsRef.current?.close(); } catch {}
      try { termRef.current?.dispose(); } catch {}
      wsRef.current = null;
      termRef.current = null;
    };
  }, [sessionEndpoint, wsPath, nonce]);

  const tone = status === "connected" ? "ok" : status === "connecting" ? "warn" : status === "error" ? "danger" : "muted";
  const label = status === "connected" ? "OPEN" : status === "connecting" ? "LINKING" : status === "error" ? "ERR" : "CLOSED";

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-2 z-[70] flex flex-col rounded-lg overflow-hidden border border-[var(--rule-strong)] bg-[#090d14]"
          : `flex flex-col rounded-lg overflow-hidden border border-[var(--rule-strong)] bg-[#090d14] ${heightClass}`
      }
    >
      <div className="flex items-center justify-between gap-2 px-3.5 h-10 bg-[#0f1622] border-b border-[#1e293b] shrink-0">
        <div className="flex items-center gap-3 min-w-0 font-mono text-[11px]">
          <span className="text-[#f1f5f9] truncate">{title}</span>
          <StatusCode tone={tone} label={label} />
        </div>
        <div className="flex items-center gap-2 shrink-0 font-mono text-[11px]">
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 px-2.5 h-6 rounded border border-[#334155] text-[#cbd5e1] hover:text-white cursor-pointer"
          >
            <RotateCw className="w-3 h-3" />
            <span>Reconnect</span>
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label="Toggle fullscreen"
            className="p-1 text-[#b6b2a7] hover:text-white cursor-pointer"
          >
            {fullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      {errorMsg && (
        <div className="px-3.5 py-2 bg-[#2a1212] border-b border-[#5c2020] font-mono text-[11px] text-[#f87171]">
          {errorMsg}
        </div>
      )}
      <div ref={mountRef} className="px-console-mount flex-1 min-h-0 p-2 overflow-hidden" />
    </div>
  );
}
