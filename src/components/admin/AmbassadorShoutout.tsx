import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Copy, Download, Loader2, Megaphone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { CardStylePicker } from "@/components/admin/CardStylePicker";
import { SITE, TOP_PERFORMER_REWARD } from "@/config/ambassador";
import { fetchAdminAmbassadors } from "@/services/ambassadors";
import { drawShoutout, type ShoutoutPerson } from "@/lib/ambassador-shoutout";
import { downloadCanvas, ensureCardFonts, type CardSize, type CardStyle } from "@/lib/social-card";
import { cn } from "@/lib/utils";

type Channel = "whatsapp" | "telegram" | "linkedin";
type Mode = "top" | "recruit";

const CHANNELS: { id: Channel; label: string; ref: string }[] = [
  { id: "whatsapp", label: "WhatsApp", ref: "shoutout-wa" },
  { id: "telegram", label: "Telegram", ref: "shoutout-tg" },
  { id: "linkedin", label: "LinkedIn", ref: "shoutout-li" },
];

const SIZES: { id: CardSize; label: string }[] = [
  { id: "post", label: "Post 4:5" },
  { id: "square", label: "Square" },
  { id: "story", label: "Story" },
];

const PERKS: [string, string][] = [
  ["Certificate + LinkedIn recommendation", "Proof of real marketing work for your resume"],
  ["Monthly top performer reward", TOP_PERFORMER_REWARD],
  ["Work from your phone", "Share real jobs in your college groups"],
];

const nf = new Intl.NumberFormat("en-IN");

function weekLabel(now: Date) {
  const start = new Date(now.getTime() - 6 * 86_400_000);
  const f = (d: Date, month: boolean) =>
    d.toLocaleDateString("en-IN", month ? { day: "numeric", month: "short" } : { day: "numeric" });
  return start.getMonth() === now.getMonth()
    ? `${f(start, false)} – ${f(now, true)}`
    : `${f(start, true)} – ${f(now, true)}`;
}

const medal = (i: number) => ["🥇", "🥈", "🥉"][i] ?? `${i + 1}.`;

function buildCaption(o: {
  channel: Channel;
  mode: Mode;
  people: ShoutoutPerson[];
  week: string;
  showCollege: boolean;
}) {
  const ref = CHANNELS.find((c) => c.id === o.channel)!.ref;
  const link = `${SITE}/campus-ambassador?ref=${ref}`;
  const list = o.people.map(
    (p, i) =>
      `${medal(i)} ${p.first_name}${o.showCollege && p.college ? ` (${p.college})` : ""} · ${nf.format(p.visitors)} visitors`,
  );

  if (o.mode === "top" && o.people.length) {
    if (o.channel === "linkedin") {
      return [
        `A big shout-out to this week's top JobsScope Campus Ambassadors (${o.week}) 👏`,
        "",
        ...list,
        "",
        "They shared real fresher jobs and internships from company career pages with their classmates, so more students could apply directly on the employer's website, without agents or fees.",
        "",
        "Are you a college student who wants real marketing experience, a certificate and a LinkedIn recommendation? The program is free and remote.",
        "",
        `Apply in 1 minute: ${link}`,
        "",
        "#CampusAmbassador #CampusAmbassadorProgram #StudentLeaders #Internship #Freshers #JobsScope",
      ].join("\n");
    }
    return [
      `🏆 *Is hafte ke Top Campus Ambassadors* (${o.week})`,
      "",
      ...list,
      "",
      "Inhone apne college me real jobs share ki, taaki doston ko seedha company website par apply karne ka mauka mile. Shabaash! 👏",
      "",
      "🎓 *Aap bhi ambassador bano:* free hai, phone se hota hai, certificate + LinkedIn recommendation milta hai.",
      "",
      `👉 ${link}`,
    ].join("\n");
  }

  if (o.channel === "linkedin") {
    return [
      "We are selecting Campus Ambassadors for JobsScope 🎓",
      "",
      "JobsScope lists fresher jobs and internships straight from company career pages in India. Students apply on the employer's own website, free.",
      "",
      "As a Campus Ambassador you will:",
      "✅ Share real jobs in your college groups (from your phone)",
      "✅ Get a certificate and a LinkedIn recommendation",
      `✅ Compete for the monthly top performer reward (${TOP_PERFORMER_REWARD})`,
      "",
      "Open to students of any year and any course. No fee.",
      "",
      `Apply in 1 minute: ${link}`,
      "",
      "#CampusAmbassador #CampusAmbassadorProgram #Internship #CollegeStudents #JobsScope",
    ].join("\n");
  }
  return [
    "🎓 *Campus Ambassador ban-na hai?*",
    "",
    "JobsScope har college se students chun raha hai jo apne groups me real jobs share karein.",
    "",
    "✅ Certificate + LinkedIn recommendation",
    `✅ Monthly top performer reward (${TOP_PERFORMER_REWARD})`,
    "✅ Phone se kaam, koi fee nahi",
    "",
    `Apply (1 minute): ${link}`,
  ].join("\n");
}

export function AmbassadorShoutout() {
  const today = useMemo(() => new Date(), []);
  const week = useMemo(() => weekLabel(today), [today]);

  // Shares the cache with the leaderboard when "7 days" is selected there.
  const weekQ = useQuery({
    queryKey: ["admin-ambassadors", 7],
    queryFn: () => fetchAdminAmbassadors(7),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: false,
  });

  const [howMany, setHowMany] = useState<3 | 5>(3);
  const [size, setSize] = useState<CardSize>("post");
  const [style, setStyle] = useState<CardStyle>("midnight");
  const [showCollege, setShowCollege] = useState(true);
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [modeChoice, setModeChoice] = useState<Mode | null>(null);
  const [edited, setEdited] = useState<string | null>(null);
  const [image, setImage] = useState("");
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const limit = size === "square" ? 3 : howMany;
  const people = useMemo<ShoutoutPerson[]>(
    () =>
      (weekQ.data ?? [])
        .filter((a) => a.status === "approved" && a.visitors > 0)
        .sort((x, y) => y.visitors - x.visitors)
        .slice(0, limit)
        .map((a) => ({
          first_name: a.full_name.trim().split(/\s+/)[0] ?? a.full_name,
          college: a.college.trim(),
          visitors: a.visitors,
        })),
    [weekQ.data, limit],
  );
  const mode: Mode = modeChoice ?? (people.length ? "top" : "recruit");

  const generated = useMemo(
    () => buildCaption({ channel, mode, people, week, showCollege }),
    [channel, mode, people, week, showCollege],
  );
  const text = edited ?? generated;
  useEffect(() => setEdited(null), [generated]);

  useEffect(() => {
    if (weekQ.isPending) return;
    let cancelled = false;
    void ensureCardFonts().then(() => {
      if (cancelled) return;
      const canvas = canvasRef.current ?? document.createElement("canvas");
      canvasRef.current = canvas;
      drawShoutout(canvas, {
        style,
        size,
        mode,
        people,
        weekLabel: week,
        showCollege,
        perks: PERKS,
      });
      setImage(canvas.toDataURL("image/png"));
    });
    return () => {
      cancelled = true;
    };
  }, [weekQ.isPending, style, size, mode, people, week, showCollege]);

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Caption copied");
      return true;
    } catch {
      toast.error("Could not copy. Select the text and copy it.");
      return false;
    }
  };

  const open = async () => {
    await copyText();
    const url =
      channel === "whatsapp"
        ? `https://wa.me/?text=${encodeURIComponent(text)}`
        : channel === "telegram"
          ? `https://t.me/share/url?url=${encodeURIComponent(`${SITE}/campus-ambassador?ref=shoutout-tg`)}&text=${encodeURIComponent(text)}`
          : `https://www.linkedin.com/feed/?shareActive=true&text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const download = () => {
    const c = canvasRef.current;
    if (!c) return;
    downloadCanvas(
      c,
      `jobsscope-ambassador-${mode === "top" ? "shoutout" : "recruit"}-${today.toISOString().slice(0, 10)}.png`,
      () => toast.success("Image downloaded. Attach it to your post."),
    );
  };

  const chip = (active: boolean) =>
    cn(
      "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
      active
        ? "bg-primary text-primary-foreground"
        : "bg-secondary text-muted-foreground hover:text-foreground",
    );

  return (
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      <div className="relative overflow-hidden bg-gradient-to-br from-amber-500 via-orange-500 to-rose-500 p-4 text-white sm:p-5">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-white/15 blur-3xl"
        />
        <div className="relative flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/95 text-orange-600 shadow-lg">
            <Megaphone className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight">Weekly ambassador post</h3>
            <p className="mt-0.5 text-xs text-white/85 sm:text-sm">
              Top ambassadors of the last 7 days ({week}). Post it every week on WhatsApp, Telegram
              and LinkedIn so more students apply.
            </p>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 p-4 sm:p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 space-y-3">
          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            <button
              type="button"
              className={chip(mode === "top")}
              onClick={() => setModeChoice("top")}
            >
              🏆 Top ambassadors
            </button>
            <button
              type="button"
              className={chip(mode === "recruit")}
              onClick={() => setModeChoice("recruit")}
            >
              🎓 We're selecting
            </button>
          </div>
          {mode === "top" && !weekQ.isPending && people.length === 0 && (
            <p className="rounded-xl bg-amber-50 p-2.5 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              No approved ambassador has visitors in the last 7 days yet. Use "We're selecting" this
              week instead.
            </p>
          )}

          <div className="relative overflow-hidden rounded-xl border border-border bg-surface">
            {image ? (
              <img
                src={image}
                alt="Preview of the weekly ambassador post image"
                className="mx-auto block max-h-[440px] w-auto"
              />
            ) : (
              <div className="grid h-64 place-items-center">
                <Loader2
                  className="h-5 w-5 animate-spin text-muted-foreground"
                  aria-hidden="true"
                />
              </div>
            )}
          </div>
          <Button
            variant="outline"
            className="w-full rounded-full"
            onClick={download}
            disabled={!image}
          >
            <Download className="h-4 w-4" aria-hidden="true" /> Download image
          </Button>
        </div>

        <div className="min-w-0 space-y-3">
          <CardStylePicker value={style} onChange={setStyle} stacked />
          <div>
            <p className="mb-1.5 text-xs font-semibold text-foreground">Size</p>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {SIZES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={chip(size === s.id)}
                  onClick={() => setSize(s.id)}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          {mode === "top" && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="flex items-center gap-1">
                <span className="mr-1 text-xs font-semibold text-foreground">Show</span>
                {([3, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    className={chip(limit === n)}
                    onClick={() => setHowMany(n)}
                    disabled={size === "square" && n === 5}
                  >
                    Top {n}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-foreground">
                <input
                  type="checkbox"
                  checked={showCollege}
                  onChange={(e) => setShowCollege(e.target.checked)}
                  className="h-4 w-4 accent-emerald-600"
                />
                College name
              </label>
            </div>
          )}

          <div>
            <p className="mb-1.5 text-xs font-semibold text-foreground">Caption for</p>
            <div className="no-scrollbar flex gap-1 overflow-x-auto">
              {CHANNELS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className={chip(channel === c.id)}
                  onClick={() => setChannel(c.id)}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>
          <Textarea
            rows={9}
            value={text}
            onChange={(e) => setEdited(e.target.value)}
            className="text-sm"
          />
          <div className="grid gap-2 sm:grid-cols-2">
            <Button
              onClick={() => void open()}
              className={cn(
                "rounded-full text-white",
                channel === "whatsapp" && "bg-[#25D366] hover:bg-[#1fb857]",
                channel === "telegram" && "bg-[#229ED9] hover:bg-[#1b8cc2]",
                channel === "linkedin" && "bg-[#0A66C2] hover:bg-[#0958a8]",
              )}
            >
              {channel === "whatsapp" ? (
                <WhatsAppIcon className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              Open {CHANNELS.find((c) => c.id === channel)!.label}
            </Button>
            <Button variant="outline" className="rounded-full" onClick={() => void copyText()}>
              <Copy className="h-4 w-4" aria-hidden="true" /> Copy caption
            </Button>
          </div>
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Only first name and college are shown, like the public leaderboard. Ask an ambassador
            before posting if they prefer not to be named. Links are tagged (
            <span className="font-mono">?ref=shoutout-…</span>) so Analytics shows which channel
            brought applicants.
          </p>
        </div>
      </div>
    </section>
  );
}
