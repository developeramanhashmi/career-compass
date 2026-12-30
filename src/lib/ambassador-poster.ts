/**
 * Personal campus poster for ambassadors: JobsScope pitch + a QR code of
 * their own link. Drawn in the browser, nothing is uploaded.
 */
import { FONT, PALETTES, emblem, fit, rr, spacing, type CardStyle } from "@/lib/social-card";

export type PosterSize = "post" | "story";

export interface PosterOptions {
  style: CardStyle;
  size: PosterSize;
  link: string;
  /** Shown as "Shared by …". */
  name: string;
  college: string;
}

const SIZES: Record<PosterSize, { w: number; h: number }> = {
  post: { w: 1080, h: 1350 },
  story: { w: 1080, h: 1920 },
};

async function qrCanvas(text: string, size: number) {
  const QR = await import("qrcode");
  const c = document.createElement("canvas");
  await QR.toCanvas(c, text, {
    width: size,
    margin: 0,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });
  return c;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number) {
  const words = text.split(" ");
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > max && line) {
      lines.push(line);
      line = w;
    } else line = t;
  }
  if (line) lines.push(line);
  return lines;
}

export async function drawAmbassadorPoster(canvas: HTMLCanvasElement, o: PosterOptions) {
  const { w, h } = SIZES[o.size];
  const story = o.size === "story";
  const p = PALETTES[o.style];
  const light = p.light;
  const qrSize = story ? 340 : 300;
  const qr = await qrCanvas(o.link, qrSize);

  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pad = 80;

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
  glow(w * 0.95, h * 0.05, 640, p.glows[0]);
  glow(0, h * 0.5, 560, p.glows[1]);
  glow(w * 0.85, h, 640, p.glows[2]);
  ctx.fillStyle = p.dots;
  for (let gy = 36; gy < h * 0.45; gy += 36)
    for (let gx = 36; gx < w; gx += 36) {
      ctx.globalAlpha = 1 - gy / (h * 0.45);
      ctx.beginPath();
      ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(w - 40, story ? 560 : 360, 270, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  /* header: brand + ambassador pill */
  let y = story ? 150 : 76;
  ctx.fillStyle = light ? "#0f172a" : "#ffffff";
  rr(ctx, pad, y, 76, 76, 22);
  ctx.fill();
  emblem(ctx, pad + 38, y + 38, 26, "#10b981", "#10b981", light ? "#ffffff" : "#0f2236");
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  spacing(ctx, -0.5);
  ctx.font = `800 40px ${FONT}`;
  ctx.fillStyle = p.ink;
  ctx.fillText("Jobs", pad + 98, y + 28);
  const jw = ctx.measureText("Jobs").width;
  ctx.fillStyle = p.accentA;
  ctx.fillText("Scope", pad + 98 + jw, y + 28);
  spacing(ctx, 0);
  ctx.font = `500 21px ${FONT}`;
  ctx.fillStyle = p.muted;
  ctx.fillText("jobsscope.in", pad + 99, y + 60);

  const pill = "CAMPUS AMBASSADOR";
  ctx.font = `800 19px ${FONT}`;
  spacing(ctx, 2);
  const pw = ctx.measureText(pill).width + 44;
  const pg = ctx.createLinearGradient(w - pad - pw, 0, w - pad, 0);
  // Bold's accent is the same yellow as its ink, so it uses the dark CTA colours.
  const pillCols = o.style === "bold" ? p.cta : [p.accentA, p.accentB];
  pg.addColorStop(0, pillCols[0]!);
  pg.addColorStop(1, pillCols[1]!);
  ctx.fillStyle = pg;
  rr(ctx, w - pad - pw, y + 18, pw, 42, 21);
  ctx.fill();
  ctx.fillStyle = p.pillInk;
  ctx.textAlign = "center";
  ctx.fillText(pill, w - pad - pw / 2, y + 40);
  spacing(ctx, 0);
  ctx.textAlign = "left";

  /* college eyebrow + headline */
  y += story ? 230 : 170;
  ctx.font = `800 22px ${FONT}`;
  spacing(ctx, 3);
  ctx.fillStyle = p.accentA;
  ctx.fillText(fit(ctx, `FOR ${o.college.toUpperCase()}`, w - pad * 2), pad, y);
  spacing(ctx, -1.5);
  const hs = story ? 100 : 92;
  ctx.font = `800 ${hs}px ${FONT}`;
  ctx.fillStyle = p.ink;
  y += hs * 0.95;
  ctx.fillText("Real jobs.", pad, y);
  y += hs * 1.02;
  const hg = ctx.createLinearGradient(pad, 0, pad + 800, 0);
  hg.addColorStop(0, p.accentA);
  hg.addColorStop(1, p.accentB);
  ctx.fillStyle = hg;
  ctx.fillText("Zero fees.", pad, y);
  spacing(ctx, 0);
  ctx.font = `500 ${story ? 34 : 31}px ${FONT}`;
  ctx.fillStyle = p.muted;
  y += story ? 92 : 82;
  for (const l of wrap(
    ctx,
    "Fresher jobs and internships straight from company career pages. Apply on the company's own website.",
    w - pad * 2,
  )) {
    ctx.fillText(l, pad, y);
    y += story ? 46 : 42;
  }

  /* feature rows */
  y += story ? 40 : 18;
  const feats = [
    ["Fresher jobs & internships", "New openings added every day"],
    ["Free ATS resume checker", "See your score in 30 seconds"],
    ["No agents, no sign-up", "Never pay anyone for a job"],
  ];
  const rowH = story ? 112 : 96;
  for (const [t, s] of feats) {
    ctx.fillStyle = p.card;
    rr(ctx, pad, y, w - pad * 2, rowH - 16, 24);
    ctx.fill();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 2;
    ctx.stroke();
    const cx = pad + 46;
    const cy = y + (rowH - 16) / 2;
    ctx.fillStyle = p.chipBg;
    ctx.beginPath();
    ctx.arc(cx, cy, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = p.chipInk;
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy + 1);
    ctx.lineTo(cx - 3, cy + 8);
    ctx.lineTo(cx + 11, cy - 7);
    ctx.stroke();
    ctx.fillStyle = p.title;
    ctx.font = `700 ${story ? 32 : 29}px ${FONT}`;
    ctx.fillText(t!, pad + 92, cy - (story ? 16 : 14));
    ctx.fillStyle = p.meta;
    ctx.font = `500 ${story ? 24 : 22}px ${FONT}`;
    ctx.fillText(s!, pad + 92, cy + (story ? 20 : 18));
    y += rowH;
  }

  /* QR panel */
  const panelH = qrSize + 80;
  const py = story ? y + 90 : h - panelH - 70;
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = "#ffffff";
  rr(ctx, pad, py, w - pad * 2, panelH, 36);
  ctx.fill();
  ctx.restore();
  ctx.drawImage(qr, pad + 40, py + 40, qrSize, qrSize);
  const tx = pad + qrSize + 80;
  const tw = w - pad - 40 - tx;
  let ty = py + 70;
  ctx.fillStyle = "#059669";
  ctx.font = `800 20px ${FONT}`;
  spacing(ctx, 2.5);
  ctx.fillText("SCAN ME", tx, ty);
  spacing(ctx, -0.5);
  ctx.fillStyle = "#0f172a";
  ctx.font = `800 ${story ? 44 : 40}px ${FONT}`;
  ty += story ? 60 : 54;
  for (const l of wrap(ctx, "See today's jobs", tw)) {
    ctx.fillText(l, tx, ty);
    ty += story ? 50 : 46;
  }
  spacing(ctx, 0);
  ctx.fillStyle = "#64748b";
  ctx.font = `500 23px ${FONT}`;
  ty += 6;
  ctx.fillText("or open jobsscope.in", tx, ty);
  ty += story ? 64 : 56;
  ctx.fillStyle = "#ecfdf5";
  rr(ctx, tx, ty - 26, tw, 52, 26);
  ctx.fill();
  ctx.fillStyle = "#047857";
  ctx.font = `700 21px ${FONT}`;
  ctx.fillText(fit(ctx, `Shared by ${o.name}`, tw - 36), tx + 18, ty);

  if (story) {
    ctx.textAlign = "center";
    ctx.fillStyle = p.muted;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText("Tap the link sticker or scan the code", w / 2, py + panelH + 90);
    ctx.textAlign = "left";
  }
}
