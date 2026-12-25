/**
 * Premium social media image templates (Instagram, LinkedIn, Facebook),
 * drawn on a <canvas> in the browser. No server, no image API, no cost.
 */

export type CardStyle = "midnight" | "emerald" | "daylight";
export type CardSize = "post" | "square" | "story";

export const CARD_SIZES: Record<CardSize, { w: number; h: number; label: string }> = {
  post: { w: 1080, h: 1350, label: "Portrait 4:5" },
  square: { w: 1080, h: 1080, label: "Square 1:1" },
  story: { w: 1080, h: 1920, label: "Story 9:16" },
};

export const CARD_STYLES: { value: CardStyle; label: string; swatch: string }[] = [
  { value: "midnight", label: "Midnight", swatch: "linear-gradient(135deg,#0b1424,#12304a)" },
  { value: "emerald", label: "Emerald", swatch: "linear-gradient(135deg,#0f9f6e,#0e5163)" },
  { value: "daylight", label: "Daylight", swatch: "linear-gradient(135deg,#f6f8fb,#dff5ec)" },
];

export interface CardJob {
  title: string;
  company: string;
  location: string;
  /** Short chip on the right, e.g. "Remote", "Internship". */
  tag?: string | undefined;
}

export interface CardOptions {
  size: CardSize;
  style: CardStyle;
  /** Two headline lines; the second one gets the accent colour. */
  headline: [string, string];
  eyebrow: string;
  sub: string;
  jobs: CardJob[];
  dateLabel: string;
  /** Small text under the CTA, e.g. "Link in bio" or "Link in comments". */
  ctaNote: string;
}

interface Palette {
  bg: [string, string, string];
  glows: [string, string, string];
  dots: string;
  ink: string;
  muted: string;
  accentA: string;
  accentB: string;
  card: string;
  cardBorder: string;
  cardShadow: string;
  title: string;
  meta: string;
  chipBg: string;
  chipInk: string;
  panel: string;
  panelBorder: string;
  pillInk: string;
  ring: string;
}

export const PALETTES: Record<CardStyle, Palette> = {
  midnight: {
    bg: ["#070d1a", "#0b1a2e", "#0d2a3a"],
    glows: ["rgba(16,185,129,0.30)", "rgba(56,189,248,0.22)", "rgba(99,102,241,0.22)"],
    dots: "rgba(255,255,255,0.06)",
    ink: "#ffffff",
    muted: "rgba(226,232,240,0.72)",
    accentA: "#34d399",
    accentB: "#22d3ee",
    card: "rgba(255,255,255,0.065)",
    cardBorder: "rgba(255,255,255,0.12)",
    cardShadow: "rgba(0,0,0,0.25)",
    title: "#ffffff",
    meta: "rgba(203,213,225,0.82)",
    chipBg: "rgba(52,211,153,0.14)",
    chipInk: "#6ee7b7",
    panel: "rgba(255,255,255,0.06)",
    panelBorder: "rgba(255,255,255,0.12)",
    pillInk: "#04241a",
    ring: "rgba(52,211,153,0.10)",
  },
  emerald: {
    bg: ["#0c8f64", "#0b6d63", "#0d3b52"],
    glows: ["rgba(167,243,208,0.35)", "rgba(34,211,238,0.25)", "rgba(15,23,42,0.35)"],
    dots: "rgba(255,255,255,0.08)",
    ink: "#ffffff",
    muted: "rgba(236,253,245,0.82)",
    accentA: "#d1fae5",
    accentB: "#a5f3fc",
    card: "rgba(255,255,255,0.97)",
    cardBorder: "rgba(255,255,255,0.6)",
    cardShadow: "rgba(4,47,46,0.25)",
    title: "#0f172a",
    meta: "#475569",
    chipBg: "#ecfdf5",
    chipInk: "#047857",
    panel: "rgba(4,47,46,0.28)",
    panelBorder: "rgba(255,255,255,0.18)",
    pillInk: "#064e3b",
    ring: "rgba(255,255,255,0.08)",
  },
  daylight: {
    bg: ["#f8fafc", "#f1f5f9", "#e6f6ef"],
    glows: ["rgba(16,185,129,0.20)", "rgba(56,189,248,0.16)", "rgba(99,102,241,0.10)"],
    dots: "rgba(15,23,42,0.06)",
    ink: "#0f172a",
    muted: "#475569",
    accentA: "#059669",
    accentB: "#0891b2",
    card: "#ffffff",
    cardBorder: "rgba(15,23,42,0.07)",
    cardShadow: "rgba(15,23,42,0.08)",
    title: "#0f172a",
    meta: "#64748b",
    chipBg: "#ecfdf5",
    chipInk: "#047857",
    panel: "#0f172a",
    panelBorder: "rgba(15,23,42,0.1)",
    pillInk: "#04241a",
    ring: "rgba(16,185,129,0.09)",
  },
};

const FONT_NAME = '"Plus Jakarta Sans"';
export const FONT = `${FONT_NAME}, "Segoe UI", Roboto, "Helvetica Neue", Arial, system-ui, sans-serif`;

/** Waits (max 1.5s) for the site font so the first image doesn't use a fallback font. */
export async function ensureCardFonts() {
  if (typeof document === "undefined" || !document.fonts) return;
  const loads = ["500", "600", "700", "800"].map((w) =>
    document.fonts.load(`${w} 40px ${FONT_NAME}`).catch(() => []),
  );
  await Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, 1500))]);
}

/* --------------------------------------------------------------- helpers */

export function rr(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

export function fit(ctx: CanvasRenderingContext2D, text: string, max: number) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(`${t}…`).width > max) t = t.slice(0, -1);
  return `${t.trimEnd()}…`;
}

export function spacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx)
    (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
}

function hashHue(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h % 360;
}

function initials(name: string) {
  const words = name
    .replace(/[^A-Za-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "•";
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return (words[0]![0]! + words[1]![0]!).toUpperCase();
}

/** Compass-ring emblem, inspired by the JobsScope logo. */
export function emblem(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  ring: string,
  needle: string,
  letter: string,
) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.strokeStyle = ring;
  ctx.lineWidth = r * 0.13;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, -Math.PI * 0.95, Math.PI * 0.45);
  ctx.stroke();
  ctx.strokeStyle = letter;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.78, Math.PI * 0.55, Math.PI * 1.0);
  ctx.stroke();
  // crosshair ticks
  ctx.lineWidth = r * 0.09;
  ctx.strokeStyle = ring;
  for (const a of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9);
    ctx.lineTo(cx + Math.cos(a) * r * 1.08, cy + Math.sin(a) * r * 1.08);
    ctx.stroke();
  }
  // needle
  ctx.fillStyle = needle;
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.42, cy - r * 0.42);
  ctx.lineTo(cx + r * 0.08, cy + r * 0.0);
  ctx.lineTo(cx - r * 0.0, cy - r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = letter;
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.42);
  ctx.lineTo(cx - r * 0.08, cy + r * 0.0);
  ctx.lineTo(cx + r * 0.0, cy + r * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ------------------------------------------------------------------ draw */

export function drawSocialCard(canvas: HTMLCanvasElement, o: CardOptions) {
  const { w, h } = CARD_SIZES[o.size];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const p = PALETTES[o.style];
  const story = o.size === "story";
  const square = o.size === "square";
  const light = o.style === "daylight";
  const pad = 72;

  /* background */
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, p.bg[0]);
  bg.addColorStop(0.55, p.bg[1]);
  bg.addColorStop(1, p.bg[2]);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  const glow = (x: number, y: number, r: number, c: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  glow(w * 0.92, h * 0.04, 620, p.glows[0]);
  glow(w * 0.02, h * 0.55, 560, p.glows[1]);
  glow(w * 0.8, h * 1.02, 620, p.glows[2]);

  // dot grid, fading to the bottom
  ctx.fillStyle = p.dots;
  for (let gy = 36; gy < h * 0.5; gy += 36) {
    for (let gx = 36; gx < w; gx += 36) {
      ctx.globalAlpha = 1 - gy / (h * 0.5);
      ctx.beginPath();
      ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;

  // giant faint ring in the corner
  ctx.save();
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(w - 60, story ? 520 : 330, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(w - 60, story ? 520 : 330, 360, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  /* header */
  let y = story ? 150 : 68;
  const logoBox = 72;
  ctx.fillStyle = light ? "#0f172a" : "#ffffff";
  rr(ctx, pad, y, logoBox, logoBox, 22);
  ctx.fill();
  emblem(
    ctx,
    pad + logoBox / 2,
    y + logoBox / 2,
    25,
    "#10b981",
    "#10b981",
    light ? "#ffffff" : "#0f2236",
  );

  ctx.textBaseline = "middle";
  ctx.font = `800 38px ${FONT}`;
  spacing(ctx, -0.5);
  ctx.fillStyle = p.ink;
  ctx.fillText("Jobs", pad + logoBox + 20, y + 26);
  const jw = ctx.measureText("Jobs").width;
  ctx.fillStyle = light ? "#059669" : o.style === "emerald" ? "#a7f3d0" : "#34d399";
  ctx.fillText("Scope", pad + logoBox + 20 + jw, y + 26);
  spacing(ctx, 0);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = p.muted;
  ctx.fillText("Jobs from official career pages", pad + logoBox + 20, y + 56);

  // date pill
  ctx.font = `700 20px ${FONT}`;
  spacing(ctx, 1.5);
  const dl = o.dateLabel.toUpperCase();
  const dw = ctx.measureText(dl).width + 56;
  ctx.fillStyle = light ? "rgba(15,23,42,0.06)" : "rgba(255,255,255,0.1)";
  rr(ctx, w - pad - dw, y + 15, dw, 44, 22);
  ctx.fill();
  ctx.strokeStyle = light ? "rgba(15,23,42,0.08)" : "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = light ? "#10b981" : p.accentA;
  ctx.beginPath();
  ctx.arc(w - pad - dw + 24, y + 37, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.ink;
  ctx.fillText(dl, w - pad - dw + 38, y + 38);
  spacing(ctx, 0);

  /* eyebrow + headline */
  y += logoBox + (story ? 110 : square ? 52 : 70);
  ctx.font = `800 21px ${FONT}`;
  spacing(ctx, 2.5);
  const eb = o.eyebrow.toUpperCase();
  const ew = ctx.measureText(eb).width + 48;
  ctx.fillStyle = light ? "#ecfdf5" : "rgba(255,255,255,0.1)";
  rr(ctx, pad, y, ew, 42, 21);
  ctx.fill();
  ctx.fillStyle = light ? "#047857" : p.accentA;
  ctx.fillText(eb, pad + 24, y + 22);
  spacing(ctx, 0);

  const hs = story ? 96 : square ? 72 : 86;
  y += 42 + (square ? 18 : 26);
  ctx.textBaseline = "top";
  ctx.font = `800 ${hs}px ${FONT}`;
  spacing(ctx, -1.5);
  ctx.fillStyle = p.ink;
  ctx.fillText(fit(ctx, o.headline[0], w - pad * 2), pad, y);
  y += hs * 1.04;
  const line2 = fit(ctx, o.headline[1], w - pad * 2);
  const l2w = ctx.measureText(line2).width;
  const tg = ctx.createLinearGradient(pad, 0, pad + Math.max(l2w, 1), 0);
  tg.addColorStop(0, p.accentA);
  tg.addColorStop(1, p.accentB);
  ctx.fillStyle = tg;
  ctx.fillText(line2, pad, y);
  spacing(ctx, 0);
  y += hs * 1.12;

  if (!square) {
    ctx.font = `500 ${story ? 30 : 27}px ${FONT}`;
    ctx.fillStyle = p.muted;
    ctx.fillText(fit(ctx, o.sub, w - pad * 2), pad, y);
    y += story ? 70 : 58;
  } else {
    y += 8;
  }

  /* job cards */
  const footerH = story ? 330 : square ? 150 : 196;
  const listBottom = h - footerH;
  const rows = o.jobs;
  const gap = story ? 20 : 14;
  const maxCard = story ? 148 : 124;
  const cardH = Math.min(
    maxCard,
    (listBottom - y - gap * (rows.length - 1)) / Math.max(rows.length, 1),
  );
  const used = rows.length * cardH + gap * (rows.length - 1);
  let cy = y + Math.max(0, (listBottom - y - used) / 2 - 6);
  const small = cardH < 108;

  for (const j of rows) {
    // card
    ctx.save();
    ctx.shadowColor = p.cardShadow;
    ctx.shadowBlur = light || o.style === "emerald" ? 30 : 0;
    ctx.shadowOffsetY = light || o.style === "emerald" ? 10 : 0;
    ctx.fillStyle = p.card;
    rr(ctx, pad, cy, w - pad * 2, cardH, 28);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 1.5;
    rr(ctx, pad + 0.75, cy + 0.75, w - pad * 2 - 1.5, cardH - 1.5, 28);
    ctx.stroke();

    // company avatar
    const av = small ? 62 : 72;
    const ax = pad + 26;
    const ay = cy + (cardH - av) / 2;
    const hue = hashHue(j.company);
    const ag = ctx.createLinearGradient(ax, ay, ax + av, ay + av);
    ag.addColorStop(0, `hsl(${hue} 72% 56%)`);
    ag.addColorStop(1, `hsl(${(hue + 38) % 360} 70% 42%)`);
    ctx.fillStyle = ag;
    rr(ctx, ax, ay, av, av, 20);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.18)";
    rr(ctx, ax, ay, av, av / 2, 20);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = `800 ${small ? 24 : 27}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials(j.company), ax + av / 2, ay + av / 2 + 1);
    ctx.textAlign = "left";

    // arrow button
    const ab = small ? 46 : 52;
    const abx = w - pad - 24 - ab;
    const aby = cy + (cardH - ab) / 2;
    ctx.fillStyle = light || o.style === "emerald" ? "#0f172a" : "rgba(255,255,255,0.1)";
    rr(ctx, abx, aby, ab, ab, ab / 2);
    ctx.fill();
    ctx.strokeStyle = light || o.style === "emerald" ? "#ffffff" : p.accentA;
    ctx.lineWidth = 3.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const ac = { x: abx + ab / 2, y: aby + ab / 2 };
    ctx.beginPath();
    ctx.moveTo(ac.x - 7, ac.y + 7);
    ctx.lineTo(ac.x + 7, ac.y - 7);
    ctx.moveTo(ac.x - 4, ac.y - 7);
    ctx.lineTo(ac.x + 7, ac.y - 7);
    ctx.lineTo(ac.x + 7, ac.y + 4);
    ctx.stroke();

    // chip
    const right = abx - 18;
    if (j.tag) {
      ctx.font = `700 ${small ? 18 : 20}px ${FONT}`;
      const tw = ctx.measureText(j.tag).width + 30;
      const th = small ? 34 : 38;
      ctx.fillStyle = p.chipBg;
      rr(ctx, right - tw, cy + 22, tw, th, th / 2);
      ctx.fill();
      ctx.fillStyle = p.chipInk;
      ctx.fillText(j.tag, right - tw + 15, cy + 22 + th / 2 + 1);
      // chip only blocks the title row
    }

    // text
    const tx = ax + av + 24;
    const titleMax = right - tx - (j.tag ? ctx.measureText(j.tag).width + 44 : 0);
    ctx.textBaseline = "alphabetic";
    ctx.font = `800 ${small ? 28 : 32}px ${FONT}`;
    spacing(ctx, -0.4);
    ctx.fillStyle = p.title;
    const mid = cy + cardH / 2;
    ctx.fillText(fit(ctx, j.title, titleMax), tx, mid - (small ? 4 : 6));
    spacing(ctx, 0);
    ctx.font = `600 ${small ? 21 : 23}px ${FONT}`;
    ctx.fillStyle = p.meta;
    const meta = [j.company, j.location].filter(Boolean).join("  •  ");
    ctx.fillText(fit(ctx, meta, right - tx), tx, mid + (small ? 30 : 34));
    cy += cardH + gap;
  }

  /* footer panel */
  const fh = square ? 112 : 128;
  const fy = h - footerH + (story ? 40 : square ? 18 : 34);
  ctx.fillStyle = p.panel;
  rr(ctx, pad, fy, w - pad * 2, fh, 32);
  ctx.fill();
  ctx.strokeStyle = p.panelBorder;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const panelInk = light ? "#ffffff" : p.ink;
  const panelMuted = light ? "rgba(226,232,240,0.78)" : p.muted;
  ctx.textBaseline = "middle";
  ctx.font = `800 ${square ? 26 : 28}px ${FONT}`;
  ctx.fillStyle = panelInk;
  ctx.fillText("Apply on the company's own site", pad + 34, fy + fh / 2 - 18);
  ctx.font = `600 ${square ? 19 : 21}px ${FONT}`;
  ctx.fillStyle = panelMuted;
  ctx.fillText("✓ Free   ✓ No agents   ✓ Never pay for a job", pad + 34, fy + fh / 2 + 20);

  // CTA pill
  ctx.font = `800 ${square ? 25 : 27}px ${FONT}`;
  const cta = "jobsscope.in";
  const pw = ctx.measureText(cta).width + 96;
  const ph = square ? 60 : 66;
  const px = w - pad - 30 - pw;
  const py = fy + (fh - ph) / 2 - 8;
  const pg = ctx.createLinearGradient(px, py, px + pw, py + ph);
  pg.addColorStop(0, "#6ee7b7");
  pg.addColorStop(1, "#5eead4");
  ctx.fillStyle = pg;
  rr(ctx, px, py, pw, ph, ph / 2);
  ctx.fill();
  ctx.fillStyle = p.pillInk;
  ctx.fillText(cta, px + 30, py + ph / 2 + 1);
  // arrow inside pill
  ctx.strokeStyle = p.pillInk;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  const ax2 = px + pw - 40;
  const ay2 = py + ph / 2;
  ctx.beginPath();
  ctx.moveTo(ax2 - 9, ay2);
  ctx.lineTo(ax2 + 9, ay2);
  ctx.moveTo(ax2 + 2, ay2 - 7);
  ctx.lineTo(ax2 + 9, ay2);
  ctx.lineTo(ax2 + 2, ay2 + 7);
  ctx.stroke();
  ctx.font = `700 17px ${FONT}`;
  spacing(ctx, 1.5);
  ctx.fillStyle = panelMuted;
  ctx.textAlign = "center";
  ctx.fillText(o.ctaNote.toUpperCase(), px + pw / 2, py + ph + 20);
  ctx.textAlign = "left";
  spacing(ctx, 0);

  if (story) {
    ctx.font = `600 24px ${FONT}`;
    ctx.fillStyle = p.muted;
    ctx.textAlign = "center";
    ctx.fillText("New jobs every day · Save & share with a friend", w / 2, h - 78);
    ctx.textAlign = "left";
  }
}

/** Picks a short right-side chip for a job. */
export function jobTag(j: {
  job_type?: string | null;
  work_mode?: string | null;
  experience?: string | null;
  title?: string;
}): string | undefined {
  if (j.job_type === "Internship" || /\bintern(ship)?\b/i.test(j.title ?? "")) return "Internship";
  if (j.work_mode === "Remote") return "Remote";
  if (j.work_mode === "Hybrid") return "Hybrid";
  if (j.experience === "Fresher" || j.experience === "0-1 years") return "Fresher";
  return undefined;
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string, done?: () => void) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    done?.();
  }, "image/png");
}
