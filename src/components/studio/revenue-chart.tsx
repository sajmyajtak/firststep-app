"use client";

import { useId, useState } from "react";

type Point = { label: string; fullLabel: string; value: number; count: number };

const fmt = new Intl.NumberFormat("cs-CZ", { style: "currency", currency: "CZK", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("cs-CZ", { notation: "compact", maximumFractionDigits: 1 });

function niceMax(v: number) {
  if (v <= 0) return 1000;
  const exp = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / exp;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * exp;
}

/** Single-series monthly column chart (values in CZK, whole crowns). */
export function RevenueChart({ data, title }: { data: Point[]; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const id = useId();
  const W = 720;
  const H = 240;
  const pad = { top: 24, right: 8, bottom: 28, left: 52 };
  const innerW = W - pad.left - pad.right;
  const innerH = H - pad.top - pad.bottom;
  const max = niceMax(Math.max(...data.map((d) => d.value)) * 1.08);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * max);
  const band = innerW / data.length;
  const barW = Math.min(24, band * 0.56);
  const y = (v: number) => pad.top + innerH - (v / max) * innerH;
  const tickLabel = (v: number) => (max >= 10000 ? compact.format(v) : new Intl.NumberFormat("cs-CZ").format(v));
  const last = data.length - 1;

  const active = hover ?? null;
  const tip = active != null ? data[active] : null;

  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full overflow-visible"
        role="img"
        aria-labelledby={`${id}-t`}
        onPointerLeave={() => setHover(null)}
      >
        <title id={`${id}-t`}>{title}</title>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.left} x2={W - pad.right} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth={1} />
            <text
              x={pad.left - 10}
              y={y(t)}
              dy="0.32em"
              textAnchor="end"
              className="fill-muted-fg text-[11px] tabular-nums"
            >
              {tickLabel(t)}
            </text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = pad.left + band * i + band / 2;
          const h = Math.max(0, (d.value / max) * innerH);
          const top = pad.top + innerH - h;
          const r = Math.min(4, h);
          const x0 = cx - barW / 2;
          const path =
            h <= 0
              ? ""
              : `M${x0},${pad.top + innerH} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x0 + barW - r} Q${x0 + barW},${top} ${x0 + barW},${top + r} V${pad.top + innerH} Z`;
          return (
            <g key={d.fullLabel}>
              <path
                d={path}
                fill="var(--brand)"
                opacity={active == null || active === i ? 1 : 0.45}
                className="transition-opacity duration-150"
              />
              <text x={cx} y={H - 8} textAnchor="middle" className="fill-muted-fg text-[11px]">
                {d.label}
              </text>
              {i === last && h > 0 && (
                <text x={cx} y={top - 8} textAnchor="middle" className="fill-fg text-[11px] font-semibold tabular-nums">
                  {compact.format(d.value)}
                </text>
              )}
              <rect
                x={pad.left + band * i}
                y={pad.top}
                width={band}
                height={innerH}
                fill="transparent"
                tabIndex={0}
                role="button"
                aria-label={`${d.fullLabel}: ${fmt.format(d.value)}, ${d.count} plateb`}
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onBlur={() => setHover(null)}
                className="cursor-default outline-none"
              />
            </g>
          );
        })}
      </svg>
      {tip && active != null && (
        <div
          className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-xl border border-border bg-card px-3 py-2 text-xs shadow-[var(--shadow-lift)]"
          style={{
            left: `${((pad.left + band * active + band / 2) / W) * 100}%`,
          }}
        >
          <p className="text-sm font-semibold tabular-nums">{fmt.format(tip.value)}</p>
          <p className="mt-0.5 flex items-center gap-1.5 whitespace-nowrap text-muted-fg">
            <span className="inline-block h-0.5 w-3 rounded-full bg-brand" />
            {tip.fullLabel} · {tip.count} plateb
          </p>
        </div>
      )}
      <table className="sr-only">
        <caption>{title}</caption>
        <thead>
          <tr>
            <th>Měsíc</th>
            <th>Čistý příjem</th>
            <th>Počet plateb</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.fullLabel}>
              <td>{d.fullLabel}</td>
              <td>{fmt.format(d.value)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
