import { cn } from "@/lib/utils";
import { CARD_STYLES, type CardStyle } from "@/lib/social-card";

export function CardStylePicker({
  value,
  onChange,
  className,
  stacked = false,
}: {
  value: CardStyle;
  onChange: (v: CardStyle) => void;
  className?: string;
  /** Always show the swatch above the name (for narrow columns). */
  stacked?: boolean;
}) {
  return (
    <div className={className}>
      <p className="mb-1.5 text-xs font-semibold text-foreground">Design</p>
      <div className="grid grid-cols-3 gap-2">
        {CARD_STYLES.map((st) => (
          <button
            key={st.value}
            type="button"
            onClick={() => onChange(st.value)}
            aria-pressed={value === st.value}
            className={cn(
              "flex min-w-0 flex-col items-center gap-1 rounded-xl border p-1.5 text-center text-xs font-semibold transition-all",
              !stacked && "sm:flex-row sm:gap-2 sm:pr-2 sm:text-left",
              value === st.value
                ? "border-foreground/70 ring-2 ring-foreground/10"
                : "border-border hover:border-foreground/30",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-8 w-full shrink-0 rounded-lg border border-black/5",
                !stacked && "sm:w-8",
              )}
              style={{ background: st.swatch }}
            />
            <span className="truncate">{st.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
