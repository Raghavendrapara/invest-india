const inr = new Intl.NumberFormat("en-IN");
export const rupees = (n) => "₹" + inr.format(Math.round(n));
export const num = (n) => inr.format(Math.round(n));

/** Compact Indian units: 1,23,45,678 → "1.23 crore". */
export function compactINR(n) {
  const a = Math.abs(n);
  if (a >= 1e7) return "₹" + (n / 1e7).toFixed(a >= 1e9 ? 0 : 2) + " crore";
  if (a >= 1e5) return "₹" + (n / 1e5).toFixed(2) + " lakh";
  return rupees(n);
}
export function compactNum(n) {
  const a = Math.abs(n);
  if (a >= 1e7) return (n / 1e7).toFixed(2) + " crore";
  if (a >= 1e5) return (n / 1e5).toFixed(2) + " lakh";
  return num(n);
}

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/** Tagged template that escapes interpolations unless wrapped with raw(). */
export function html(strings, ...vals) {
  return strings.reduce((out, s, i) => {
    if (i === 0) return s;
    const v = vals[i - 1];
    const str = v && v.__raw ? v.s : Array.isArray(v) ? v.map(x => (x && x.__raw ? x.s : esc(x))).join("") : esc(v);
    return out + str + s;
  }, "");
}
export const raw = (s) => ({ __raw: true, s });

export function bar(value, max, label) {
  const pct = max > 0 ? Math.max(0.5, (value / max) * 100) : 0;
  return raw(`<div class="bar" role="img" aria-label="${esc(label)}"><span style="width:${pct.toFixed(2)}%"></span></div>`);
}

export function errorBox(e) {
  return html`<div class="alert error" role="alert">${e.message || String(e)}</div>`;
}

export function newKey() {
  try { return crypto.randomUUID(); } catch { return "k-" + Date.now() + "-" + Math.random().toString(36).slice(2); }
}

export function setTitle(t) {
  document.title = t ? `${t} · Pehla Nivesh (sandbox)` : "Pehla Nivesh: a first investment for every Indian child (sandbox)";
}
