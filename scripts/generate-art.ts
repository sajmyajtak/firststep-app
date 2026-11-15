/**
 * Generates the abstract SVG artwork used by the demo seed data
 * (covers, avatars and post images) into public/seed.
 * Deterministic: the same seed always produces the same files.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT = path.resolve("public/seed");
mkdirSync(OUT, { recursive: true });

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Palette = [string, string, string, string, string];

export const PALETTES: Record<string, Palette> = {
  rose: ["#2a0f22", "#ff5c8a", "#ffb3c7", "#ffd166", "#7c3aed"],
  amber: ["#1f1606", "#f5b700", "#ff7a45", "#fff1c1", "#c2410c"],
  orange: ["#2b1205", "#ff7a45", "#ffd0a8", "#ef4444", "#facc15"],
  green: ["#06170d", "#22c55e", "#a3e635", "#0ea5e9", "#ecfccb"],
  sky: ["#04131f", "#0ea5e9", "#7dd3fc", "#f0f9ff", "#6366f1"],
  indigo: ["#0b0b24", "#6366f1", "#a5b4fc", "#f472b6", "#e0e7ff"],
  violet: ["#120a24", "#7c5cff", "#c4b5fd", "#ff5c8a", "#fde68a"],
  teal: ["#03171a", "#14b8a6", "#5eead4", "#f0abfc", "#0f766e"],
  crimson: ["#1f0610", "#e11d48", "#fda4af", "#fb923c", "#ffe4e6"],
  ink: ["#0a0a0f", "#a3a3ff", "#38bdf8", "#22d3ee", "#e5e7eb"],
};

const svg = (w: number, h: number, body: string, defs = "") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}"><defs>${defs}</defs>${body}</svg>`;

function blobs(w: number, h: number, p: Palette, r: () => number) {
  const circles = Array.from({ length: 7 }, (_, i) => {
    const c = p[1 + (i % 4)];
    const rad = (0.25 + r() * 0.35) * Math.max(w, h) * 0.5;
    return `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${rad.toFixed(0)}" fill="${c}" opacity="${(0.55 + r() * 0.4).toFixed(2)}"/>`;
  }).join("");
  return svg(
    w,
    h,
    `<rect width="100%" height="100%" fill="${p[0]}"/><g filter="url(#b)">${circles}</g><rect width="100%" height="100%" filter="url(#n)" opacity="0.18"/>`,
    `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${Math.round(Math.max(w, h) / 12)}"/></filter><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.6 0"/></filter>`,
  );
}

function sunset(w: number, h: number, p: Palette, r: () => number) {
  const layers = Array.from({ length: 4 }, (_, i) => {
    const base = h * (0.55 + i * 0.11);
    let d = `M0 ${h} L0 ${base.toFixed(0)}`;
    const steps = 14;
    for (let s = 1; s <= steps; s++) {
      const x = (w / steps) * s;
      const y = base - r() * h * (0.18 - i * 0.03);
      d += ` L${x.toFixed(0)} ${y.toFixed(0)}`;
    }
    d += ` L${w} ${h} Z`;
    const op = 0.45 + i * 0.18;
    return `<path d="${d}" fill="${p[0]}" opacity="${op.toFixed(2)}"/>`;
  }).join("");
  return svg(
    w,
    h,
    `<rect width="100%" height="100%" fill="url(#sky)"/><circle cx="${(w * (0.3 + r() * 0.4)).toFixed(0)}" cy="${(h * 0.5).toFixed(0)}" r="${(h * 0.22).toFixed(0)}" fill="${p[3]}" opacity="0.95"/>${layers}`,
    `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p[4]}"/><stop offset="0.6" stop-color="${p[1]}"/><stop offset="1" stop-color="${p[2]}"/></linearGradient>`,
  );
}

function bauhaus(w: number, h: number, p: Palette, r: () => number) {
  const cell = Math.round(Math.min(w, h) / 4);
  let body = `<rect width="100%" height="100%" fill="${p[0]}"/>`;
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      const c = p[1 + Math.floor(r() * 4)];
      const k = Math.floor(r() * 4);
      if (k === 0) body += `<circle cx="${x + cell / 2}" cy="${y + cell / 2}" r="${cell * 0.42}" fill="${c}"/>`;
      else if (k === 1) body += `<path d="M${x} ${y} h${cell} v${cell} A${cell} ${cell} 0 0 1 ${x} ${y}Z" fill="${c}"/>`;
      else if (k === 2) body += `<rect x="${x + cell * 0.1}" y="${y + cell * 0.1}" width="${cell * 0.8}" height="${cell * 0.8}" rx="${cell * 0.2}" fill="${c}"/>`;
      else body += `<path d="M${x} ${y + cell} L${x + cell / 2} ${y} L${x + cell} ${y + cell}Z" fill="${c}"/>`;
    }
  }
  return svg(w, h, body);
}

function waves(w: number, h: number, p: Palette, r: () => number) {
  let body = `<rect width="100%" height="100%" fill="${p[0]}"/>`;
  const n = 7;
  for (let i = 0; i < n; i++) {
    const y0 = (h / n) * i + h * 0.08;
    const amp = h * (0.04 + r() * 0.06);
    const freq = 1 + r() * 2;
    let d = `M0 ${y0}`;
    for (let x = 0; x <= w; x += w / 40) {
      d += ` L${x.toFixed(0)} ${(y0 + Math.sin((x / w) * Math.PI * 2 * freq + i) * amp).toFixed(1)}`;
    }
    d += ` L${w} ${h} L0 ${h} Z`;
    body += `<path d="${d}" fill="${p[1 + (i % 4)]}" opacity="${(0.55 + (i / n) * 0.45).toFixed(2)}"/>`;
  }
  return svg(w, h, body);
}

function rings(w: number, h: number, p: Palette, r: () => number) {
  const cx = w * (0.3 + r() * 0.4);
  const cy = h * (0.3 + r() * 0.4);
  let body = `<rect width="100%" height="100%" fill="${p[0]}"/>`;
  const max = Math.hypot(w, h);
  for (let i = 18; i > 0; i--) {
    body += `<circle cx="${cx.toFixed(0)}" cy="${cy.toFixed(0)}" r="${((max / 18) * i * 0.7).toFixed(0)}" fill="${p[1 + (i % 4)]}" opacity="${(0.35 + (i % 3) * 0.2).toFixed(2)}"/>`;
  }
  return svg(w, h, body);
}

function avatar(initials: string, p: Palette, r: () => number) {
  const s = 400;
  const shapes = Array.from({ length: 3 }, (_, i) => {
    return `<circle cx="${(r() * s).toFixed(0)}" cy="${(r() * s).toFixed(0)}" r="${(80 + r() * 120).toFixed(0)}" fill="${p[2 + i]}" opacity="0.55"/>`;
  }).join("");
  return svg(
    s,
    s,
    `<rect width="100%" height="100%" fill="${p[1]}"/><g filter="url(#b)">${shapes}</g><text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="ui-sans-serif, system-ui, -apple-system, Segoe UI, Helvetica, Arial" font-weight="700" font-size="150" fill="#fff" letter-spacing="-6">${initials}</text>`,
    `<filter id="b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>`,
  );
}

const STYLES = [blobs, sunset, bauhaus, waves, rings];

export const ART_CREATORS = [
  { key: "anna", initials: "AK", palette: "rose" },
  { key: "tomas", initials: "TH", palette: "amber" },
  { key: "lucie", initials: "LB", palette: "orange" },
  { key: "jakub", initials: "JN", palette: "green" },
  { key: "klara", initials: "KS", palette: "sky" },
  { key: "martin", initials: "MD", palette: "indigo" },
  { key: "eliska", initials: "EČ", palette: "violet" },
  { key: "ondrej", initials: "OP", palette: "teal" },
  { key: "petra", initials: "PV", palette: "crimson" },
  { key: "david", initials: "DK", palette: "ink" },
] as const;

let count = 0;
ART_CREATORS.forEach((c, ci) => {
  const p = PALETTES[c.palette]!;
  const r = rng(1000 + ci * 97);
  writeFileSync(path.join(OUT, `${c.key}-cover.svg`), STYLES[ci % STYLES.length]!(1800, 600, p, r));
  writeFileSync(path.join(OUT, `${c.key}-avatar.svg`), avatar(c.initials, p, r));
  for (let i = 0; i < 4; i++) {
    const style = STYLES[(ci + i + 1) % STYLES.length]!;
    writeFileSync(path.join(OUT, `${c.key}-post-${i + 1}.svg`), style(1200, 800, p, rng(5000 + ci * 31 + i)));
  }
  count += 6;
});
console.log(`✓ Vygenerováno ${count} ilustrací do public/seed`);
