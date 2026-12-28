import { useState } from "react";
import { Check, Copy, Linkedin, Mail, MessageSquareText, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { cn } from "@/lib/utils";

interface Props {
  name: string;
  city: string;
  /** Page link with ?ref= so visits count for this college. */
  link: string;
  /** /for-colleges link with this college filled in. */
  widgetLink: string;
  nearTotal: number;
  entryTotal: number;
  internships: number;
}

type Key = "students" | "tpo" | "linkedin";

const TABS: { key: Key; label: string; icon: typeof Users; hint: string }[] = [
  {
    key: "students",
    label: "Student groups",
    icon: Users,
    hint: "WhatsApp / Telegram class groups",
  },
  { key: "tpo", label: "Placement cell", icon: Mail, hint: "Email or message to the TPO" },
  { key: "linkedin", label: "LinkedIn", icon: Linkedin, hint: "Post on your profile" },
];

const nf = (n: number) => n.toLocaleString("en-IN");

function build(k: Key, p: Props) {
  const near = p.nearTotal > 0 ? `${nf(p.nearTotal)} in ${p.city}, ` : "";
  if (k === "students")
    return {
      text: [
        `📢 *${p.name}* ke students ke liye!`,
        "",
        `Roz nayi fresher jobs aur internships, seedha company career pages se 🎯`,
        `Abhi: ${near}${nf(p.entryTotal)} across India, ${nf(p.internships)} internships.`,
        "",
        "✅ Free, koi sign-up nahi",
        "✅ Apply seedha company ki site par",
        "✅ Resume upload karo, matching jobs pao",
        "",
        `👉 ${p.link}`,
        "",
        "Apne batchmates ke saath share karo 🙌",
      ].join("\n"),
    };
  if (k === "tpo")
    return {
      subject: `Free daily job board for ${p.name} students`,
      text: [
        "Dear Sir/Madam,",
        "",
        `JobsScope has a free page for ${p.name} students with fresher jobs and internships, updated every day from official company career pages:`,
        p.link,
        "",
        `Right now it lists ${near}${nf(p.entryTotal)} fresher roles across India and ${nf(p.internships)} internships. Students apply directly on the company's own website; there is no fee and no sign-up.`,
        "",
        "You can also add a free, auto-updating jobs list to the college website (one line of code):",
        p.widgetLink,
        "",
        "It would help if this could be shared with final-year and pre-final-year students.",
        "",
        "Thank you,",
        "Team JobsScope",
      ].join("\n"),
    };
  return {
    text: [
      `🎓 ${p.name} students: here's a free board of fresher jobs & internships, updated daily.`,
      "",
      `${near ? `${nf(p.nearTotal)} roles in ${p.city}, ` : ""}${nf(p.entryTotal)} across India, all from official company career pages. No sign-up, you apply on the company's own site.`,
      "",
      `👉 ${p.link}`,
      "",
      "#Freshers #Internships #Placements #JobsScope",
    ].join("\n"),
  };
}

/** Ready-to-send messages so students and the placement cell can spread the college page. */
export function CollegeShareTemplates(p: Props) {
  const [tab, setTab] = useState<Key>("students");
  const [copied, setCopied] = useState(false);
  const t = build(tab, p);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(t.subject ? `${t.subject}\n\n${t.text}` : t.text);
      setCopied(true);
      toast.success("Message copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy");
    }
  };

  const wa = `https://wa.me/?text=${encodeURIComponent(t.text)}`;
  const tg = `https://t.me/share/url?url=${encodeURIComponent(p.link)}&text=${encodeURIComponent(
    t.text.replace(p.link, "").trim(),
  )}`;
  const mail = `mailto:?subject=${encodeURIComponent(t.subject ?? `Jobs for ${p.name} students`)}&body=${encodeURIComponent(t.text)}`;
  const li = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(p.link)}`;

  return (
    <section
      id="share"
      aria-labelledby="share-title"
      className="scroll-mt-24 overflow-hidden rounded-3xl border border-border bg-card shadow-card"
    >
      <div className="flex flex-col gap-1 border-b border-border bg-gradient-to-r from-primary/[0.06] via-transparent to-[oklch(0.72_0.14_190)]/[0.08] px-4 py-4 sm:px-5">
        <h2
          id="share-title"
          className="flex items-center gap-2 text-base font-bold text-foreground sm:text-lg"
        >
          <MessageSquareText className="h-4 w-4 text-primary" aria-hidden="true" />
          Share this page with your college
        </h2>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Ready messages with live job counts. Copy, or send in one tap.
        </p>
      </div>

      <div className="p-4 sm:p-5">
        <div role="tablist" className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1">
          {TABS.map((x) => (
            <button
              key={x.key}
              role="tab"
              type="button"
              aria-selected={tab === x.key}
              onClick={() => setTab(x.key)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                tab === x.key
                  ? "bg-foreground text-background"
                  : "bg-secondary text-muted-foreground hover:text-foreground",
              )}
            >
              <x.icon className="h-3.5 w-3.5" aria-hidden="true" />
              {x.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-muted-foreground">
          {TABS.find((x) => x.key === tab)?.hint}
        </p>

        <div className="relative mt-3 rounded-2xl bg-surface p-3.5">
          {t.subject && (
            <p className="mb-2 border-b border-border pb-2 text-xs">
              <span className="text-muted-foreground">Subject: </span>
              <span className="font-semibold text-foreground">{t.subject}</span>
            </p>
          )}
          <pre className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed text-foreground/90">
            {t.text}
          </pre>
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copy()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-foreground px-4 text-xs font-bold text-background transition-opacity hover:opacity-90"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy message"}
          </button>
          {tab !== "linkedin" && (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-bold text-white hover:bg-[#1fb857]"
            >
              <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
            </a>
          )}
          {tab === "students" && (
            <a
              href={tg}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#229ED9] px-4 text-xs font-bold text-white hover:bg-[#1c8cc2]"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" /> Telegram
            </a>
          )}
          {tab === "tpo" && (
            <a
              href={mail}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-foreground hover:bg-secondary"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" /> Email
            </a>
          )}
          {tab === "linkedin" && (
            <a
              href={li}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0A66C2] px-4 text-xs font-bold text-white hover:bg-[#0958a8]"
            >
              <Linkedin className="h-3.5 w-3.5" aria-hidden="true" /> Open LinkedIn
            </a>
          )}
        </div>
        {tab === "linkedin" && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            Copy the message first, then paste it into the LinkedIn post.
          </p>
        )}
      </div>
    </section>
  );
}
