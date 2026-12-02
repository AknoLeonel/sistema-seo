/** Elementos visuais da marca: gotas "derretendo", logo e ilustrações */

type DripSpec = [x: number, width: number, depth: number];

const DEFAULT_DRIPS: DripSpec[] = [
  [40, 70, 55], [150, 50, 30], [250, 90, 85], [400, 60, 40], [520, 80, 70], [660, 45, 28],
  [760, 100, 95], [930, 60, 45], [1050, 85, 65], [1190, 50, 32], [1290, 90, 80], [1400, 40, 25],
];

function dripPath(drips: DripSpec[], base: number, width = 1440) {
  let d = `M0,0 H${width} V${base}`;
  for (const [x, w, depth] of [...drips].sort((a, b) => b[0] - a[0])) {
    const y = base + depth;
    d += ` L${x + w},${base} C${x + w},${base + depth * 0.25} ${x + w},${y} ${x + w / 2},${y} C${x},${y} ${x},${base + depth * 0.25} ${x},${base}`;
  }
  return `${d} L0,${base} Z`;
}

/** Faixa com gotas escorrendo (coloque no topo de uma seção; a cor vem de `className` via fill) */
export function Drip({ className = "", drips = DEFAULT_DRIPS, base = 20, flip = false }: { className?: string; drips?: DripSpec[]; base?: number; flip?: boolean }) {
  const h = base + Math.max(...drips.map((d) => d[2])) + 4;
  return (
    <svg
      viewBox={`0 0 1440 ${h}`}
      preserveAspectRatio="none"
      className={`block w-full ${flip ? "rotate-180" : ""} ${className}`}
      style={{ height: `clamp(40px, ${(h / 1440) * 100}vw, ${h}px)` }}
      aria-hidden
    >
      <path d={dripPath(drips, base)} fill="currentColor" />
    </svg>
  );
}

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="relative grid h-10 w-10 rotate-[-6deg] place-items-center rounded-xl bg-pink shadow-[3px_3px_0_0] shadow-sun">
        <span className="display text-lg text-white">SEO</span>
      </div>
      <div className="leading-none">
        <div className={`display text-2xl ${light ? "text-white" : "text-navy"}`}>
          Sistema <span className="text-pink">SEO</span>
        </div>
        <div className={`mt-0.5 text-[11px] font-semibold uppercase tracking-wider ${light ? "text-white/60" : "text-navy/50"}`}>Auditoria • Tráfego • Resultado</div>
      </div>
    </div>
  );
}

/** Alvo 3D com flecha (ilustração do hero) */
export function TargetArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" className={className} aria-hidden>
      <defs>
        <radialGradient id="tg-pink" cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ff6fb7" />
          <stop offset="100%" stopColor="#c80f72" />
        </radialGradient>
        <linearGradient id="tg-gold" x1="0" x2="1">
          <stop offset="0%" stopColor="#ffd75e" />
          <stop offset="100%" stopColor="#e5a200" />
        </linearGradient>
      </defs>
      <ellipse cx="120" cy="222" rx="70" ry="10" fill="#141838" opacity=".18" />
      <circle cx="120" cy="120" r="96" fill="url(#tg-pink)" />
      <circle cx="120" cy="120" r="74" fill="#fff" />
      <circle cx="120" cy="120" r="54" fill="url(#tg-pink)" />
      <circle cx="120" cy="120" r="34" fill="#fff" />
      <circle cx="120" cy="120" r="16" fill="url(#tg-pink)" />
      <g transform="rotate(-38 120 120)">
        <rect x="118" y="6" width="6" height="100" rx="3" fill="url(#tg-gold)" />
        <path d="M121 124 l-13 -26 h26z" fill="#141838" />
        <path d="M112 2 l9 16 l9 -16 v-12 l-9 8 l-9 -8z" fill="url(#tg-gold)" />
      </g>
      <circle cx="84" cy="80" r="10" fill="#fff" opacity=".35" />
    </svg>
  );
}

/** Foguete estilizado (ilustração secundária) */
export function RocketArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={className} aria-hidden>
      <defs>
        <linearGradient id="rk-body" x1="0" x2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#ffd1e8" />
        </linearGradient>
        <linearGradient id="rk-fire" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fdb913" />
          <stop offset="100%" stopColor="#ec1e8c" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform="rotate(35 100 100)">
        <path d="M100 150 q-14 30 0 48 q14 -18 0 -48z" fill="url(#rk-fire)" />
        <path d="M100 18 c26 22 34 62 26 112 h-52 c-8 -50 0 -90 26 -112z" fill="url(#rk-body)" stroke="#141838" strokeWidth="4" />
        <circle cx="100" cy="72" r="14" fill="#141838" />
        <circle cx="100" cy="72" r="8" fill="#ec1e8c" />
        <path d="M74 112 l-20 30 h24z M126 112 l20 30 h-24z" fill="#ec1e8c" stroke="#141838" strokeWidth="4" strokeLinejoin="round" />
        <path d="M86 130 h28 v16 h-28z" fill="#141838" />
      </g>
    </svg>
  );
}

/** Selo amarelo com check (como nos cards da referência) */
export function CheckBadge({ className = "", tone = "sun" }: { className?: string; tone?: "sun" | "pink" }) {
  const color = tone === "pink" ? "bg-pink text-white" : "bg-sun text-navy";
  return <span className={`grid h-7 w-7 place-items-center rounded-full text-sm font-bold shadow ${color} ${className}`}>✓</span>;
}
