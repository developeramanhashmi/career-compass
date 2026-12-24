import { useState } from "react";
import { Check, Link2, Linkedin } from "lucide-react";
import { toast } from "sonner";
import { TelegramIcon, WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { cn } from "@/lib/utils";

/** Small row of share buttons for free tools and pages (WhatsApp, Telegram, LinkedIn, copy). */
export function ShareRow({
  text,
  url,
  className,
}: {
  text: string;
  url: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  const items = [
    {
      label: "WhatsApp",
      href: `https://wa.me/?text=${enc(`${text} ${url}`)}`,
      icon: <WhatsAppIcon className="h-4 w-4" />,
      cls: "bg-[#25D366] text-white hover:bg-[#1ebe5b]",
    },
    {
      label: "Telegram",
      href: `https://t.me/share/url?url=${enc(url)}&text=${enc(text)}`,
      icon: <TelegramIcon className="h-4 w-4" />,
      cls: "bg-[#229ED9] text-white hover:bg-[#1b8cc2]",
    },
    {
      label: "LinkedIn",
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`,
      icon: <Linkedin className="h-4 w-4" aria-hidden="true" />,
      cls: "bg-[#0A66C2] text-white hover:bg-[#004182]",
    },
  ];
  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <span className="mr-1 text-xs font-semibold text-muted-foreground">Share with friends:</span>
      {items.map((i) => (
        <a
          key={i.label}
          href={i.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Share on ${i.label}`}
          className={cn("grid h-8 w-8 place-items-center rounded-full transition-colors", i.cls)}
        >
          {i.icon}
        </a>
      ))}
      <button
        type="button"
        aria-label="Copy link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            toast.success("Link copied");
            setTimeout(() => setCopied(false), 2000);
          } catch {
            toast.error("Could not copy the link");
          }
        }}
        className="grid h-8 w-8 place-items-center rounded-full border border-border bg-background text-foreground transition-colors hover:border-primary/50"
      >
        {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Link2 className="h-4 w-4" />}
      </button>
    </div>
  );
}
