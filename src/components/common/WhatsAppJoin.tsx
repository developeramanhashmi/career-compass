import { ArrowRight } from "lucide-react";
import { CONTACT } from "@/config/contact";
import { cn } from "@/lib/utils";

/** Official WhatsApp glyph (single path, inherits currentColor). */
export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.08c.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.08 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35ZM12.05 21.5h-.01a9.4 9.4 0 0 1-4.8-1.32l-.34-.2-3.57.94.95-3.48-.22-.36a9.43 9.43 0 1 1 7.99 4.42Zm8.02-17.45A11.27 11.27 0 0 0 12.05.75C5.8.75.72 5.83.72 12.08c0 2 .52 3.95 1.52 5.66L.62 23.25l5.64-1.48a11.3 11.3 0 0 0 5.79 1.48h.01c6.25 0 11.33-5.08 11.33-11.33 0-3.03-1.18-5.87-3.32-8.01v.14Z" />
    </svg>
  );
}

const WA_GREEN = "bg-[#25D366]";
const TG_BLUE = "bg-[#229ED9]";

/** Telegram paper-plane glyph (inherits currentColor). */
export function TelegramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="currentColor">
      <path d="M21.94 4.3 18.7 19.6c-.24 1.08-.88 1.35-1.79.84l-4.94-3.64-2.38 2.3c-.26.26-.48.48-.99.48l.35-5.03 9.15-8.27c.4-.35-.09-.55-.62-.2L6.17 13.2l-4.87-1.52c-1.06-.33-1.08-1.06.22-1.57L20.55 2.8c.88-.32 1.65.2 1.39 1.5Z" />
    </svg>
  );
}

/** Big homepage band inviting visitors to follow the channel. */
export function WhatsAppChannelBanner({
  className,
  stacked = false,
}: {
  className?: string;
  /** Always stack text above the button (for half-width placements). */
  stacked?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border border-[#25D366]/25 bg-gradient-to-br from-[#e9fbef] via-white to-[#e6f7f4] p-6 shadow-card sm:p-8",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#25D366]/15 blur-3xl"
      />
      <div
        className={cn(
          "relative flex h-full flex-col gap-5",
          stacked ? "justify-center" : "sm:flex-row sm:items-center sm:justify-between",
        )}
      >
        <div className="flex items-start gap-4">
          <span
            className={cn(
              "grid h-14 w-14 shrink-0 place-items-center rounded-2xl text-white shadow-lg shadow-[#25D366]/30",
              WA_GREEN,
            )}
          >
            <WhatsAppIcon className="h-7 w-7" />
          </span>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#128C7E]">
              Free daily job alerts
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-foreground sm:text-2xl">
              Get new jobs on WhatsApp or Telegram
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Follow the free JobsScope channels for fresh openings from real company career pages.
              No spam, no calls, and your number stays private.
            </p>
          </div>
        </div>
        <div
          className={cn("flex shrink-0 flex-col gap-2.5 sm:flex-row", stacked && "sm:self-start")}
        >
          <a
            href={CONTACT.whatsappChannel}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-lg shadow-[#25D366]/30 transition-all hover:gap-3 hover:brightness-95 active:scale-[0.98]",
              stacked && "w-full sm:w-auto",
              WA_GREEN,
            )}
          >
            <WhatsAppIcon className="h-5 w-5" />
            WhatsApp
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href={CONTACT.telegramChannel}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(
              "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white shadow-lg shadow-[#229ED9]/30 transition-all hover:gap-3 hover:brightness-95 active:scale-[0.98]",
              stacked && "w-full sm:w-auto",
              TG_BLUE,
            )}
          >
            <TelegramIcon className="h-5 w-5" />
            Join Telegram
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </a>
        </div>
      </div>
    </div>
  );
}

/** Small card for the job page sidebar and the mobile menu. */
export function WhatsAppChannelCompact({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={CONTACT.whatsappChannel}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border border-[#25D366]/30 bg-[#25D366]/[0.07] p-3 transition-colors hover:bg-[#25D366]/[0.12] active:scale-[0.99]",
        className,
      )}
    >
      <span
        className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white", WA_GREEN)}
      >
        <WhatsAppIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">Daily jobs on WhatsApp</span>
        <span className="block text-xs text-muted-foreground">
          Follow the free JobsScope channel
        </span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-[#128C7E] transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </a>
  );
}

/** Small Telegram card, shown under the WhatsApp one. */
export function TelegramChannelCompact({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  return (
    <a
      href={CONTACT.telegramChannel}
      target="_blank"
      rel="noopener noreferrer"
      onClick={onClick}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border border-[#229ED9]/30 bg-[#229ED9]/[0.07] p-3 transition-colors hover:bg-[#229ED9]/[0.12] active:scale-[0.99]",
        className,
      )}
    >
      <span
        className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white", TG_BLUE)}
      >
        <TelegramIcon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold text-foreground">New jobs on Telegram</span>
        <span className="block text-xs text-muted-foreground">Join the free JobsScope channel</span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-[#229ED9] transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </a>
  );
}
