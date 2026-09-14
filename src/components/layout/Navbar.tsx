import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/** Accounts are a planned feature; searching never requires signing in. */
const announceAccounts = () =>
  toast("Accounts are coming soon", {
    description: "Job search, filters and saved jobs work without an account.",
  });

const links = [
  { to: "/jobs", label: "Jobs" },
  { to: "/companies", label: "Companies" },
  { to: "/how-it-works", label: "How It Works" },
  { to: "/about", label: "About" },
] as const;

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "grid h-8 w-8 shrink-0 place-items-center rounded-[0.7rem] bg-primary text-primary-foreground",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" opacity="0.5" />
        <path
          d="M8 16L11 11L16 8L13 13L8 16Z"
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <Link
      to="/"
      className={cn("flex shrink-0 items-center gap-2.5", className)}
      aria-label="JobScope home"
    >
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">JobScope</span>
    </Link>
  );
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { savedIds } = useSavedJobs();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-4 sm:pt-4">
      <nav
        aria-label="Main"
        className={cn(
          "mx-auto flex h-14 w-full max-w-[1200px] items-center gap-3 rounded-full border px-3 transition-all duration-300 sm:h-16 sm:px-5",
          scrolled
            ? "border-border bg-background/85 shadow-card-hover backdrop-blur-xl"
            : "border-border/60 bg-background/60 shadow-card backdrop-blur-md",
        )}
      >
        <Logo className="pl-1" />

        <ul className="ml-4 hidden items-center gap-0.5 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className="rounded-full px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors duration-200 hover:bg-secondary hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          <Button
            asChild
            variant="ghost"
            size="sm"
            className="hidden rounded-full sm:inline-flex"
          >
            <Link to="/saved-jobs">
              <Bookmark className="h-4 w-4" aria-hidden="true" />
              Saved
              {savedIds.length > 0 && (
                <span className="ml-0.5 rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-semibold text-primary-foreground">
                  {savedIds.length}
                </span>
              )}
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="hidden rounded-full lg:inline-flex"
            onClick={announceAccounts}
          >
            Sign In
          </Button>
          <Button asChild size="sm" className="hidden rounded-full px-4 sm:inline-flex">
            <Link to="/jobs" search={{ q: "", loc: "" }}>
              Get Started
            </Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                className="rounded-full md:hidden"
                aria-label="Open menu"
              >
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-[88vw] max-w-sm p-6">
              <SheetTitle className="mb-6 flex items-center gap-2.5 text-left">
                <LogoMark />
                JobScope
              </SheetTitle>
              <ul className="flex flex-col gap-1">
                {[
                  ...links,
                  { to: "/saved-jobs", label: "Saved Jobs" } as const,
                  { to: "/profile", label: "Profile" } as const,
                ].map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      onClick={() => setOpen(false)}
                      className="block rounded-xl px-4 py-3.5 text-base font-medium text-foreground transition-colors hover:bg-secondary"
                      activeProps={{ className: "bg-secondary" }}
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-col gap-2 border-t border-border pt-6">
                <Button
                  variant="outline"
                  size="lg"
                  className="w-full"
                  onClick={announceAccounts}
                >
                  Sign In
                </Button>
                <Button asChild size="lg" className="w-full">
                  <Link to="/jobs" search={{ q: "", loc: "" }} onClick={() => setOpen(false)}>
                    Get Started
                  </Link>
                </Button>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
