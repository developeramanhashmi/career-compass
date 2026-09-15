import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

type AnimatedStatProps = {
  target?: number | undefined;
  format?: ((value: number) => string) | undefined;
  text?: string | undefined;
  className?: string | undefined;
};

export function AnimatedStat({ target, format, text, className }: AnimatedStatProps) {
  const ref = useRef<HTMLElement>(null);
  const [value, setValue] = useState(target === undefined ? text ?? "" : format?.(0) ?? "0");

  useEffect(() => {
    const node = ref.current;
    if (!node || target === undefined) return;

    const finalValue = format?.(target) ?? String(target);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(finalValue);
      return;
    }

    let frame = 0;
    let hasRun = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || hasRun) return;
        hasRun = true;
        observer.disconnect();
        const startedAt = performance.now();
        const duration = 1100;
        const tick = (now: number) => {
          const progress = Math.min((now - startedAt) / duration, 1);
          const eased = 1 - Math.pow(1 - progress, 3);
          const current = Math.round(target * eased);
          setValue(format?.(current) ?? String(current));
          if (progress < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.35 },
    );

    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [format, target]);

  return (
    <dd
      ref={ref}
      className={cn(
        "min-w-[5ch] text-3xl font-semibold tabular-nums tracking-tight text-foreground sm:text-4xl",
        target === undefined && "animate-fade-in motion-reduce:animate-none",
        className,
      )}
    >
      {value}
    </dd>
  );
}