import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Link2, Send, Share2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { cn } from "@/lib/utils";
import { SITE_URL, jobPath } from "@/lib/job-seo";
import type { Job } from "@/types";

type ShareJob = Pick<Job, "id" | "title" | "companyName" | "location">;

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64z" />
    </svg>
  );
}

/** Small round share icon: WhatsApp, Telegram, LinkedIn, X or copy link. */
export function ShareJobButton({
  job,
  className,
  tone = "light",
}: {
  job: ShareJob;
  className?: string;
  /** "dark" for use on the dark job-page header */
  tone?: "light" | "dark";
}) {
  const [canNative, setCanNative] = useState(false);
  useEffect(() => {
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  const url = `${SITE_URL}${jobPath(job)}?ref=share`;
  const text = `${job.title} at ${job.companyName}${job.location ? ` (${job.location})` : ""}`;
  const message = `${text}\nApply on the company website via JobsScope:`;
  const enc = encodeURIComponent;

  const open = (href: string) => window.open(href, "_blank", "noopener,noreferrer");

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied", { description: job.title });
    } catch {
      toast("Couldn't copy the link");
    }
  };

  const item = "gap-2.5 text-[13px]";

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          aria-label={`Share ${job.title}`}
          title="Share"
          className={cn(
            "relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full border transition-all duration-150 active:scale-90",
            tone === "dark"
              ? "border-white/20 bg-white/10 text-white/85 hover:bg-white/20 hover:text-white"
              : "border-border text-muted-foreground hover:border-primary/30 hover:text-primary",
            className,
          )}
        >
          <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44" onClick={(e) => e.stopPropagation()}>
        <DropdownMenuItem
          className={item}
          onSelect={() => open(`https://wa.me/?text=${enc(`${message} ${url}`)}`)}
        >
          <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
          WhatsApp
        </DropdownMenuItem>
        <DropdownMenuItem
          className={item}
          onSelect={() => open(`https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`)}
        >
          <Send className="h-4 w-4 text-[#229ED9]" aria-hidden="true" />
          Telegram
        </DropdownMenuItem>
        <DropdownMenuItem
          className={item}
          onSelect={() => open(`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`)}
        >
          <LinkedInIcon className="h-4 w-4 text-[#0A66C2]" />
          LinkedIn
        </DropdownMenuItem>
        <DropdownMenuItem
          className={item}
          onSelect={() =>
            open(`https://twitter.com/intent/tweet?text=${enc(text)}&url=${enc(url)}`)
          }
        >
          <XIcon className="h-3.5 w-3.5" />X
        </DropdownMenuItem>
        <DropdownMenuItem className={item} onSelect={copy}>
          <Link2 className="h-4 w-4" aria-hidden="true" />
          Copy link
        </DropdownMenuItem>
        {canNative && (
          <DropdownMenuItem
            className={item}
            onSelect={() => {
              navigator.share({ title: text, text: message, url }).catch(() => undefined);
            }}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            More apps…
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
