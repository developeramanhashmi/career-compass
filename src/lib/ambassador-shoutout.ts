/**
 * Weekly "Top Campus Ambassadors" shout-out image for WhatsApp, Telegram,
 * Instagram and LinkedIn. Drawn on a <canvas> in the browser: no server,
 * no image API, nothing uploaded. Only first name + college are shown,
 * the same details as the public leaderboard.
 */
import {
  CARD_SIZES,
  FONT,
  PALETTES,
  emblem,
  fit,
  rr,
  spacing,
  type CardSize,
  type CardStyle,
} from "@/lib/social-card";

export interface ShoutoutPerson {
  first_name: string;
  college: string;
  visitors: number;
}

export interface ShoutoutOptions {
  style: CardStyle;
  size: CardSize;
  /** "top" = this week's top ambassadors, "recruit" = "we are looking for ambassadors". */
  mode: "top" | "recruit";
  people: ShoutoutPerson[];
  /** e.g. "24 – 30 Dec" */
  weekLabel: string;
  showCollege: boolean;
  /** Short perk lines for recruit mode. */
  perks: [string, string][];
}

const MEDALS: [string, string, string][] = [
  ["#fde68a", "#f59e0b", "#451a03"], // gold
  ["#e2e8f0", "#94a3b8", "#0f172a"], // silver
  ["#fed7aa", "#ea580c", "#431407"], // bronze
];

export function drawShoutout(canvas: HTMLCanvasElement, o: ShoutoutOptions) {
  const { w, h } = CARD_SIZES[o.size];
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const p = PALETTES[o.style];
  const light = p.light;
  const story = o.size === "story";
  const square = o.size === "square";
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
  glow(0, h * 0.55, 560, p.glows[1]);
  glow(w * 0.85, h, 640, p.glows[2]);
  ctx.fillStyle = p.dots;
  for (let gy = 36; gy < h * 0.4; gy += 36)
    for (let gx = 36; gx < w; gx += 36) {
      ctx.globalAlpha = 1 - gy / (h * 0.4);
      ctx.beginPath();
      ctx.arc(gx, gy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  ctx.globalAlpha = 1;
  ctx.save();
  ctx.strokeStyle = p.ring;
  ctx.lineWidth = 46;
  ctx.beginPath();
  ctx.arc(w - 30, story ? 520 : 330, 260, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  /* header: logo + pill */
  let y = story ? 150 : square ? 64 : 76;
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
  ctx.fillStyle = p.brand;
  ctx.fillText("Scope", pad + 98 + jw, y + 28);
  spacing(ctx, 0);
  ctx.font = `500 21px ${FONT}`;
  ctx.fillStyle = p.muted;
  ctx.fillText("jobsscope.in", pad + 99, y + 60);

  const pill = o.mode === "top" ? "WEEKLY SHOUT-OUT" : "NOW SELECTING";
  ctx.font = `800 19px ${FONT}`;
  spacing(ctx, 2);
  const pw = ctx.measureText(pill).width + 44;
  const pg = ctx.createLinearGradient(w - pad - pw, 0, w - pad, 0);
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

  /* eyebrow + headline */
  y += story ? 220 : square ? 150 : 175;
  ctx.font = `800 22px ${FONT}`;
  spacing(ctx, 3);
  ctx.fillStyle = p.accentA;
  ctx.fillText(
    o.mode === "top"
      ? fit(ctx, `CAMPUS AMBASSADORS · ${o.weekLabel.toUpperCase()}`, w - pad * 2)
      : "FOR COLLEGE STUDENTS IN INDIA",
    pad,
    y,
  );
  spacing(ctx, -1.5);
  const line2 = o.mode === "top" ? "top ambassadors" : "Campus Ambassador";
  let hs = story ? 104 : square ? 82 : 94;
  ctx.font = `800 ${hs}px ${FONT}`;
  while (hs > 56 && ctx.measureText(line2).width > w - pad * 2) {
    hs -= 2;
    ctx.font = `800 ${hs}px ${FONT}`;
  }
  ctx.fillStyle = p.ink;
  y += hs * 0.95;
  ctx.fillText(o.mode === "top" ? "This week's" : "Become a", pad, y);
  y += hs * 1.02;
  const hg = ctx.createLinearGradient(pad, 0, pad + 860, 0);
  hg.addColorStop(0, p.accentA);
  hg.addColorStop(1, p.accentB);
  ctx.fillStyle = hg;
  ctx.fillText(line2, pad, y);
  spacing(ctx, 0);

  /* rows */
  y += story ? 90 : square ? 58 : 74;
  const rowsTop = y;
  const footerH = story ? 250 : square ? 170 : 200;
  let footerY = story ? h - footerH - 210 : h - footerH - (square ? 56 : 70);
  const people = o.people.slice(0, 5);
  const count = o.mode === "top" ? Math.max(people.length, 1) : o.perks.length;
  const gap = story ? 22 : 16;
  const avail = footerY - rowsTop - (story ? 60 : 36);
  const rowH = Math.min(story ? 170 : 140, (avail - gap * (count - 1)) / count);
  // Stories are tall: keep the CTA right under the list instead of far below it.
  if (story) footerY = Math.min(footerY, rowsTop + count * rowH + gap * (count - 1) + 90);

  const card = (top: number, hgt: number) => {
    ctx.save();
    if (p.solidCards) {
      ctx.shadowColor = p.cardShadow;
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
    }
    ctx.fillStyle = p.card;
    rr(ctx, pad, top, w - pad * 2, hgt, 28);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = p.cardBorder;
    ctx.lineWidth = 2;
    rr(ctx, pad, top, w - pad * 2, hgt, 28);
    ctx.stroke();
  };

  if (o.mode === "top") {
    people.forEach((person, i) => {
      const top = rowsTop + i * (rowH + gap);
      card(top, rowH);
      const cy = top + rowH / 2;
      const r = Math.min(40, rowH * 0.32);
      const cx = pad + 34 + r;
      const m = MEDALS[i];
      if (m) {
        const mg = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        mg.addColorStop(0, m[0]);
        mg.addColorStop(1, m[1]);
        ctx.fillStyle = mg;
      } else ctx.fillStyle = p.chipBg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = m ? m[2] : p.chipInk;
      ctx.textAlign = "center";
      ctx.font = `800 ${Math.round(r * 0.95)}px ${FONT}`;
      ctx.fillText(String(i + 1), cx, cy + 2);
      ctx.textAlign = "left";

      // visitors on the right
      const right = w - pad - 32;
      ctx.textAlign = "right";
      ctx.fillStyle = p.title;
      ctx.font = `800 ${Math.round(Math.min(46, rowH * 0.34))}px ${FONT}`;
      const num = new Intl.NumberFormat("en-IN").format(person.visitors);
      ctx.fillText(num, right, cy - (o.showCollege ? 12 : 10));
      const numW = ctx.measureText(num).width;
      ctx.fillStyle = p.meta;
      ctx.font = `600 ${Math.round(Math.min(21, rowH * 0.16))}px ${FONT}`;
      ctx.fillText("visitors", right, cy + Math.min(28, rowH * 0.22));
      const visW = Math.max(numW, ctx.measureText("visitors").width);
      ctx.textAlign = "left";

      const tx = cx + r + 28;
      const tw = right - visW - 28 - tx;
      ctx.fillStyle = p.title;
      ctx.font = `800 ${Math.round(Math.min(40, rowH * 0.3))}px ${FONT}`;
      ctx.fillText(fit(ctx, person.first_name, tw), tx, o.showCollege ? cy - 16 : cy);
      if (o.showCollege) {
        ctx.fillStyle = p.meta;
        ctx.font = `500 ${Math.round(Math.min(24, rowH * 0.18))}px ${FONT}`;
        ctx.fillText(fit(ctx, person.college, tw), tx, cy + 22);
      }
    });
    if (!people.length) {
      card(rowsTop, rowH);
      ctx.fillStyle = p.title;
      ctx.font = `700 30px ${FONT}`;
      ctx.fillText("Your name could be here next week", pad + 40, rowsTop + rowH / 2);
    }
  } else {
    o.perks.forEach(([t, s], i) => {
      const top = rowsTop + i * (rowH + gap);
      card(top, rowH);
      const cx = pad + 56;
      const cy = top + rowH / 2;
      ctx.fillStyle = p.chipBg;
      ctx.beginPath();
      ctx.arc(cx, cy, 26, 0, Math.PI * 2);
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
      const tw = w - pad * 2 - 140;
      ctx.fillStyle = p.title;
      ctx.font = `700 ${Math.round(Math.min(32, rowH * 0.28))}px ${FONT}`;
      ctx.fillText(fit(ctx, t, tw), pad + 106, cy - Math.min(17, rowH * 0.14));
      ctx.fillStyle = p.meta;
      ctx.font = `500 ${Math.round(Math.min(24, rowH * 0.19))}px ${FONT}`;
      ctx.fillText(fit(ctx, s, tw), pad + 106, cy + Math.min(21, rowH * 0.17));
    });
  }

  /* footer CTA panel */
  ctx.save();
  ctx.fillStyle = light ? "#0f172a" : p.panel;
  rr(ctx, pad, footerY, w - pad * 2, footerH, 34);
  ctx.fill();
  ctx.restore();
  if (!light) {
    ctx.strokeStyle = p.panelBorder;
    ctx.lineWidth = 2;
    rr(ctx, pad, footerY, w - pad * 2, footerH, 34);
    ctx.stroke();
  }
  const fx = pad + 40;
  // Bold has a yellow panel, so its footer text must be dark.
  const boldPanel = o.style === "bold";
  const fInk = light ? "#ffffff" : boldPanel ? "#0a0a0a" : p.ink;
  const fMuted = light ? "rgba(226,232,240,0.8)" : boldPanel ? "rgba(10,10,10,0.72)" : p.muted;
  ctx.fillStyle = fInk;
  ctx.font = `800 ${story ? 40 : square ? 32 : 36}px ${FONT}`;
  ctx.fillText(
    o.mode === "top" ? "Want your name here?" : "Free · Remote · Certificate",
    fx,
    footerY + footerH * 0.32,
  );
  ctx.fillStyle = fMuted;
  ctx.font = `500 ${story ? 27 : 24}px ${FONT}`;
  ctx.fillText(
    fit(ctx, "Apply in 1 minute, work from your phone", w - pad * 2 - 80),
    fx,
    footerY + footerH * 0.55,
  );
  const url = "jobsscope.in/campus-ambassador";
  ctx.font = `800 ${story ? 28 : 25}px ${FONT}`;
  const uw = Math.min(ctx.measureText(url).width + 48, w - pad * 2 - 80);
  const cg = ctx.createLinearGradient(fx, 0, fx + uw, 0);
  cg.addColorStop(0, p.cta[0]);
  cg.addColorStop(1, p.cta[1]);
  ctx.fillStyle = cg;
  const by = footerY + footerH * 0.7;
  rr(ctx, fx, by, uw, story ? 56 : 50, 25);
  ctx.fill();
  ctx.fillStyle = o.style === "bold" ? "#ffffff" : "#04241a";
  ctx.fillText(fit(ctx, url, uw - 40), fx + 24, by + (story ? 29 : 26));

  if (story) {
    ctx.textAlign = "center";
    ctx.fillStyle = p.muted;
    ctx.font = `600 26px ${FONT}`;
    ctx.fillText("Tap the link sticker to apply", w / 2, footerY + footerH + 90);
    ctx.textAlign = "left";
  }
}
