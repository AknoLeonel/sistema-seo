import type { CheckStatus } from "@/lib/seo/types";

export function scoreColor(score: number) {
  if (score >= 80) return { text: "text-emerald-600", bar: "bg-emerald-500", stroke: "#10b981", bg: "bg-emerald-50" };
  if (score >= 50) return { text: "text-amber-600", bar: "bg-amber-500", stroke: "#f59e0b", bg: "bg-amber-50" };
  return { text: "text-red-600", bar: "bg-red-500", stroke: "#ef4444", bg: "bg-red-50" };
}

export const STATUS_STYLE: Record<CheckStatus, { label: string; dot: string; badge: string; icon: string }> = {
  fail: { label: "Erro", dot: "bg-red-500", badge: "bg-red-50 text-red-700", icon: "✕" },
  warning: { label: "Atenção", dot: "bg-amber-500", badge: "bg-amber-50 text-amber-700", icon: "!" },
  pass: { label: "OK", dot: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700", icon: "✓" },
  info: { label: "Info", dot: "bg-slate-400", badge: "bg-slate-100 text-slate-600", icon: "i" },
};

export function Gauge({ score, size = 144, dark = false }: { score: number; size?: number; dark?: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  const color = scoreColor(score);
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" stroke={dark ? "rgb(255 255 255 / 0.12)" : "#eee5d6"} strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke={color.stroke} strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (score / 100) * c} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className={`display ${dark ? "text-white" : color.text}`} style={{ fontSize: size / 3 }}>
            {score}
          </div>
          <div className={`text-xs ${dark ? "text-white/60" : "text-slate-500"}`}>de 100</div>
        </div>
      </div>
    </div>
  );
}

export function Card({ title, subtitle, children, className = "", action }: { title?: string; subtitle?: string; children: React.ReactNode; className?: string; action?: React.ReactNode }) {
  return (
    <section className={`break-inside-avoid rounded-3xl border border-navy/5 bg-white p-6 shadow-[0_10px_30px_-15px_rgb(20_24_56/0.35)] ${className}`}>
      {(title || action) && (
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h3 className="display text-2xl text-navy">{title}</h3>}
            {subtitle && <p className="mt-1 text-sm text-navy/55">{subtitle}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Bar({ value }: { value: number }) {
  const color = scoreColor(value);
  return (
    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
      <div className={`h-full rounded-full ${color.bar}`} style={{ width: `${Math.max(2, value)}%` }} />
    </div>
  );
}

export function Pill({ ok, children }: { ok: boolean | null; children: React.ReactNode }) {
  const cls = ok === null ? "bg-slate-100 text-slate-500" : ok ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700";
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function Spinner({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-3 py-6 text-sm text-slate-500">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-pink border-t-transparent" />
      {label}
    </div>
  );
}

export function Btn({ children, onClick, disabled, variant = "primary", type = "button" }: { children: React.ReactNode; onClick?: () => void; disabled?: boolean; variant?: "primary" | "ghost"; type?: "button" | "submit" }) {
  const cls =
    variant === "primary"
      ? "bg-pink text-white hover:bg-pink-dark"
      : "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50";
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={`rounded-xl px-4 py-2 text-sm font-medium transition disabled:opacity-50 ${cls}`}>
      {children}
    </button>
  );
}

export function downloadFile(name: string, content: string, type = "text/csv;charset=utf-8") {
  const blob = new Blob(["﻿" + content], { type });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

export function toCsv(rows: (string | number)[][]): string {
  return rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";")).join("\n");
}
