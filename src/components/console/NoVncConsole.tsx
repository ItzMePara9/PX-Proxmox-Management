import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCw } from "lucide-react";
import { api } from "../../lib/api";
import { StatusCode } from "../ui/Primitives";

export function NoVncConsole({
  title,
  sessionEndpoint,
  heightClass = "h-[560px]",
}: {
  title: string;
  sessionEndpoint: string;
  heightClass?: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rfbRef = useRef<any>(null);
  const [status, setStatus] = useState<"idle" | "connecting" | "connected" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [typeText, setTypeText] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const connect = async () => {
      if (!mountRef.current) return;
      setStatus("connecting");
      setErrorMsg("");
      try {
        const resp = await api.post<{ sessionId: string; password: string }>(sessionEndpoint, {});
        if (cancelled) return;
        const rfbModuleUrl = "/novnc/core/rfb.js";
        const mod: any = await import(/* @vite-ignore */ rfbModuleUrl);
        if (cancelled) return;
        const RFB = mod.default || mod.RFB;
        if (!RFB) throw new Error("noVNC module unavailable.");
        mountRef.current.innerHTML = "";
        const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
        const wsUrl = `${proto}//${window.location.host}/ws/vnc?session=${encodeURIComponent(resp.sessionId)}`;
        const rfb = new RFB(mountRef.current, wsUrl, { credentials: { password: resp.password } });
        rfbRef.current = rfb;
        rfb.scaleViewport = true;
        rfb.resizeSession = true;
        rfb.showDotCursor = true;
        rfb.addEventListener("connect", () => !cancelled && setStatus("connected"));
        rfb.addEventListener("disconnect", () => !cancelled && setStatus((p) => (p === "error" ? p : "idle")));
        rfb.addEventListener("securityfailure", (e: any) => {
          if (!cancelled) {
            setStatus("error");
            setErrorMsg(e?.detail?.reason || "VNC authentication failed.");
          }
        });
      } catch (err: any) {
        if (!cancelled) {
          setStatus("error");
          setErrorMsg(err?.message || "Unable to open graphical VNC console.");
        }
      }
    };
    connect();
    return () => {
      cancelled = true;
      try { rfbRef.current?.disconnect(); } catch {}
      rfbRef.current = null;
    };
  }, [sessionEndpoint, nonce]);

  const sendString = () => {
    const rfb = rfbRef.current;
    if (!rfb || !typeText) return;
    for (const ch of typeText) {
      const code = ch.charCodeAt(0);
      try {
        rfb.sendKey(code, null, true);
        rfb.sendKey(code, null, false);
      } catch {}
    }
    setTypeText("");
  };

  const tone = status === "connected" ? "ok" : status === "connecting" ? "warn" : status === "error" ? "danger" : "muted";
  const label = status === "connected" ? "OPEN" : status === "connecting" ? "LINKING" : status === "error" ? "ERR" : "CLOSED";

  return (
    <div
      className={
        fullscreen
          ? "fixed inset-2 z-[70] flex flex-col rounded-lg overflow-hidden border border-[var(--rule-strong)] bg-black"
          : `flex flex-col rounded-lg overflow-hidden border border-[var(--rule-strong)] bg-black ${heightClass}`
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 bg-[#0f1622] border-b border-[#1e293b] shrink-0 font-mono text-[11px]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="text-[#f1f5f9] truncate">{title}</span>
          <StatusCode tone={tone} label={label} />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={() => rfbRef.current?.sendCtrlAltDel()}
            className="px-2.5 h-6 rounded border border-[#334155] text-[#cbd5e1] hover:text-white cursor-pointer"
          >
            Ctrl+Alt+Del
          </button>
          <form
            className="flex items-center"
            onSubmit={(e) => {
              e.preventDefault();
              sendString();
            }}
          >
            <input
              value={typeText}
              onChange={(e) => setTypeText(e.target.value)}
              placeholder="Send text…"
              className="h-6 w-28 px-2 rounded-l bg-[#090d14] border border-[#334155] text-white placeholder:text-[#7c8da6] outline-none"
            />
            <button type="submit" className="h-6 px-2.5 rounded-r border border-l-0 border-[#334155] text-[#f1f5f9] hover:bg-white/10 cursor-pointer">
              Type
            </button>
          </form>
          <button
            type="button"
            onClick={() => setNonce((n) => n + 1)}
            className="p-1 text-[#b6b2a7] hover:text-white cursor-pointer"
            title="Reconnect"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            className="p-1 text-[#b6b2a7] hover:text-white cursor-pointer"
            title="Fullscreen"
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
      <div ref={mountRef} className="px-vnc-mount flex-1 min-h-0 flex items-center justify-center bg-black overflow-hidden" />
    </div>
  );
}
