import { useEffect, useRef, useState } from "react";
import { Download, Image as ImageIcon, Loader2, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CardStylePicker } from "@/components/admin/CardStylePicker";
import { downloadCanvas, ensureCardFonts, type CardStyle } from "@/lib/social-card";
import { drawAmbassadorPoster, type PosterSize } from "@/lib/ambassador-poster";
import { cn } from "@/lib/utils";

export default function PosterMaker({
  link,
  name,
  college,
  code,
}: {
  link: string;
  name: string;
  college: string;
  code: string;
}) {
  const [style, setStyle] = useState<CardStyle>("midnight");
  const [size, setSize] = useState<PosterSize>("post");
  const [src, setSrc] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    setSrc(null);
    void (async () => {
      await ensureCardFonts();
      const c = canvas.current ?? document.createElement("canvas");
      canvas.current = c;
      await drawAmbassadorPoster(c, { style, size, link, name, college });
      if (!cancelled) setSrc(c.toDataURL("image/png"));
    })();
    return () => {
      cancelled = true;
    };
  }, [style, size, link, name, college]);

  return (
    <div className="grid min-w-0 gap-4 sm:grid-cols-[1fr_12rem]">
      <div className="min-w-0 space-y-3">
        <p className="text-xs leading-relaxed text-muted-foreground">
          Your own poster with a QR code of your link. Put it on WhatsApp status, Instagram story,
          or print it for the notice board. Every scan counts for you.
        </p>
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-secondary p-1">
          {(
            [
              { v: "post", label: "Post 4:5", icon: ImageIcon },
              { v: "story", label: "Status / Story", icon: Smartphone },
            ] as const
          ).map((o) => (
            <button
              key={o.v}
              type="button"
              onClick={() => setSize(o.v)}
              className={cn(
                "flex min-w-0 items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition-colors",
                size === o.v
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <o.icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{o.label}</span>
            </button>
          ))}
        </div>
        <CardStylePicker value={style} onChange={setStyle} stacked />
        <Button
          className="w-full rounded-full"
          disabled={!src}
          onClick={() =>
            canvas.current && downloadCanvas(canvas.current, `jobsscope-ambassador-${code}.png`)
          }
        >
          <Download className="h-4 w-4" aria-hidden="true" /> Download poster
        </Button>
      </div>
      <div className="mx-auto w-40 sm:w-full">
        <div
          className={cn(
            "overflow-hidden rounded-2xl border border-border bg-secondary shadow-card",
            size === "story" ? "aspect-[9/16]" : "aspect-[4/5]",
          )}
        >
          {src ? (
            <img src={src} alt="Your ambassador poster" className="h-full w-full object-cover" />
          ) : (
            <div className="grid h-full place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" aria-hidden="true" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
