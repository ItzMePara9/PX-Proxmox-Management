import { useMemo, useState } from "react";
import { formatDateTime } from "../../lib/format";

export interface ChartPoint {
  time?: number;
  value: number;
}

export function RrdChart({
  title,
  unit = "%",
  data,
  color = "var(--signal)",
  formatValue,
  height = 156,
}: {
  title: string;
  unit?: string;
  data: ChartPoint[];
  color?: string;
  formatValue?: (v: number) => string;
  height?: number;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 560;
  const padL = 4;
  const padR = 4;
  const padT = 10;
  const padB = 8;

  const clean = useMemo(() => data.filter((p) => Number.isFinite(p.value)), [data]);

  const stats = useMemo(() => {
    if (clean.length === 0) return { min: 0, max: 1, avg: 0, latest: 0 };
    const vals = clean.map((d) => d.value);
    const maxVal = Math.max(...vals);
    const minVal = Math.min(...vals);
    const sum = vals.reduce((a, b) => a + b, 0);
    return {
      min: minVal,
      max: maxVal > 0 ? maxVal * 1.15 : 1,
      avg: sum / vals.length,
      latest: vals[vals.length - 1],
    };
  }, [clean]);

  const path = useMemo(() => {
    if (clean.length < 2) return { line: "", area: "", pts: [] as Array<{ x: number; y: number }> };
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;
    const pts = clean.map((d, i) => {
      const x = padL + (i / (clean.length - 1)) * innerW;
      const y = padT + innerH - Math.min(1, Math.max(0, d.value / stats.max)) * innerH;
      return { x, y };
    });
    const line = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
    const baseY = (padT + innerH).toFixed(1);
    const area = `${line} L${pts[pts.length - 1].x.toFixed(1)},${baseY} L${pts[0].x.toFixed(1)},${baseY} Z`;
    return { line, area, pts };
  }, [clean, stats.max, height]);

  const fmt = (v: number) => (formatValue ? formatValue(v) : `${v.toFixed(1)}${unit}`);
  const activePoint = hoverIdx !== null && clean[hoverIdx] ? clean[hoverIdx] : null;
  const activeCoord = hoverIdx !== null && path.pts[hoverIdx] ? path.pts[hoverIdx] : null;

  return (
    <div className="bg-[var(--sheet)] p-4 min-w-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 mb-2 border-b border-[var(--rule)]">
        <span className="font-mono text-[11px] font-medium text-[var(--ink-secondary)]">{title}</span>
        <div className="flex items-baseline gap-3 font-mono text-[11px] tabular-nums">
          <span className="text-[var(--ink-muted)]">
            {activePoint?.time ? formatDateTime(activePoint.time) : `avg ${fmt(stats.avg)} · max ${fmt(stats.max / 1.15)}`}
          </span>
          <span className="text-xs font-semibold text-[var(--ink)]">
            {fmt(activePoint ? activePoint.value : stats.latest)}
          </span>
        </div>
      </div>

      {clean.length < 2 ? (
        <div
          className="flex items-center justify-center rounded-md text-[11px] text-[var(--ink-muted)] font-mono border border-dashed border-[var(--rule)]"
          style={{ height }}
        >
          Awaiting Proxmox RRD samples
        </div>
      ) : (
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full overflow-visible select-none"
          style={{ height }}
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
            setHoverIdx(Math.round(ratio * (clean.length - 1)));
          }}
        >
          {[0.25, 0.5, 0.75].map((frac) => {
            const y = padT + (height - padT - padB) * frac;
            return (
              <line
                key={frac}
                x1={padL}
                x2={width - padR}
                y1={y}
                y2={y}
                stroke="var(--rule)"
                strokeWidth="1"
              />
            );
          })}
          <path d={path.area} fill={color} fillOpacity="0.1" />
          <path d={path.line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
          {activeCoord && (
            <>
              <line
                x1={activeCoord.x}
                x2={activeCoord.x}
                y1={padT}
                y2={height - padB}
                stroke={color}
                strokeOpacity="0.5"
                strokeWidth="1"
              />
              <circle
                cx={activeCoord.x}
                cy={activeCoord.y}
                r="4"
                fill={color}
                stroke="var(--sheet)"
                strokeWidth="1.5"
              />
            </>
          )}
        </svg>
      )}
    </div>
  );
}
