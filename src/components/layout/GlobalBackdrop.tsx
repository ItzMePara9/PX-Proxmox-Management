import { useEffect } from "react";
import { useApp } from "../../context/AppContext";
import { safeImageUrl } from "../../lib/format";

/**
 * Full-viewport ambient backdrop layer rendered at the application root so
 * configured background videos or images span 100% of the viewport behind
 * navigation bars, side panels, content surfaces, and authentication views.
 */
export function GlobalBackdrop() {
  const { settings, theme } = useApp();
  const bgType = settings.site_bg_type || "none";
  const bgUrl = safeImageUrl(settings.site_bg_url, "");
  const enabled = (bgType === "video" || bgType === "image") && Boolean(bgUrl);

  const rawOpacity = Number(settings.site_bg_opacity ?? 55);
  const opacity = Number.isFinite(rawOpacity)
    ? Math.min(100, Math.max(0, rawOpacity)) / 100
    : 0.55;
  const rawBlur = Number(settings.site_bg_blur ?? 0);
  const blurPx = Number.isFinite(rawBlur) ? Math.min(30, Math.max(0, rawBlur)) : 0;

  useEffect(() => {
    const root = document.documentElement;
    if (enabled) {
      root.setAttribute("data-has-bg", "true");
    } else {
      root.removeAttribute("data-has-bg");
    }
    return () => {
      root.removeAttribute("data-has-bg");
    };
  }, [enabled]);

  if (!enabled) return null;

  const mediaStyle: React.CSSProperties = {
    opacity,
    filter: blurPx > 0 ? `blur(${blurPx}px) saturate(1.1)` : undefined,
    transform: blurPx > 0 ? "scale(1.06)" : undefined,
  };

  return (
    <div
      className="fixed inset-0 w-screen h-screen overflow-hidden pointer-events-none select-none z-0"
      aria-hidden="true"
    >
      {bgType === "video" ? (
        <video
          key={bgUrl}
          src={bgUrl}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          className="absolute inset-0 w-full h-full min-w-full min-h-full object-cover"
          style={mediaStyle}
        />
      ) : (
        <img
          key={bgUrl}
          src={bgUrl}
          alt=""
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full min-w-full min-h-full object-cover"
          style={mediaStyle}
        />
      )}

      {/* Measured contrast scrim so typography remains crisp over bright or dark frames */}
      <div
        className="absolute inset-0"
        style={{
          background:
            theme === "dark"
              ? "radial-gradient(circle at 50% 0%, rgba(11, 13, 16, 0.22) 0%, rgba(11, 13, 16, 0.62) 100%)"
              : "radial-gradient(circle at 50% 0%, rgba(243, 245, 247, 0.25) 0%, rgba(243, 245, 247, 0.65) 100%)",
        }}
      />
    </div>
  );
}
