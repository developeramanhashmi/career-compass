import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  Building2,
  ChevronRight,
  Info,
  Menu,
  Search,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";

/** Accounts are a planned feature; searching never requires signing in. */
const announceAccounts = () =>
  toast("Accounts are coming soon", {
    description: "Job search, filters and saved jobs work without an account.",
  });

const links = [
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/how-it-works", label: "How It Works", icon: Sparkles },
  { to: "/about", label: "About", icon: Info },
] as const;

const mobileExtra = [
  { to: "/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { to: "/profile", label: "Profile", icon: UserRound },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { savedIds } = useSavedJobs();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /** On the homepage the bar sits on the dark hero until the user scrolls. */
  const dark = pathname === "/" && !scrolled;

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        dark
          ? "border-b border-transparent bg-transparent"
          : "border-b border-border/70 bg-background/80 shadow-[0_10px_30px_-18px_oklch(0.3_0.1_258/0.35)] backdrop-blur-xl",
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <JobScopeLogo tone={dark ? "light" : "default"} />

        {/* desktop links in a pill */}
        <ul
          className={cn(
            "ml-8 hidden items-center gap-0.5 rounded-full p-1 transition-colors md:flex",
            dark ? "border border-white/10 bg-white/[0.06]" : "border border-border bg-secondary/60",
          )}
        >
          {links.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className={cn(
                  "block rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200",
                  dark ? "text-white/70 hover:text-white" : "text-muted-foreground hover:text-foreground",
                )}
                activeProps={{
                  className: dark ? "bg-white/15 !text-white" : "bg-background !text-foreground shadow-sm",
                }}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            to="/jobs"
            search={{ q: "", loc: "" }}
            aria-label="Search jobs"
            className={cn(
              "grid h-10 w-10 place-items-center rounded-full transition-colors md:hidden",
              dark ? "text-white hover:bg-white/10" : "text-foreground hover:bg-secondary",
            )}
          >
            <Search className="h-5 w-5" />
          </Link>

          <Link
            to="/saved-jobs"
            className={cn(
              "hidden h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition-colors sm:inline-flex",
              dark ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            <Bookmark className="h-4 w-4" aria-hidden="true" />
            Saved
            {savedIds.length > 0 && (
              <span className="rounded-full bg-[oklch(0.64_0.12_188)] px-1.5 py-0.5 text-[11px] font-bold text-white">
                {savedIds.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={announceAccounts}
            className={cn(
              "hidden h-10 rounded-full px-3.5 text-sm font-semibold transition-colors lg:inline-flex lg:items-center",
              dark ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-muted-foreground hover:bg-secondary hover:text-foreground",
            )}
          >
            Sign in
          </button>
          <Link
            to="/jobs"
            search={{ q: "", loc: "" }}
            className={cn(
              "group hidden h-10 items-center gap-1.5 rounded-full px-5 text-sm font-bold transition-all sm:inline-flex",
              dark
                ? "bg-white text-[oklch(0.25_0.08_260)] hover:bg-white/90"
                : "bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-white shadow-md shadow-primary/25",
            )}
          >
            Get started
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className={cn(
                  "relative grid h-10 w-10 place-items-center rounded-full border transition-colors md:hidden",
                  dark ? "border-white/20 text-white hover:bg-white/10" : "border-border text-foreground hover:bg-secondary",
                )}
              >
                <Menu className="h-5 w-5" />
                {savedIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[oklch(0.64_0.12_188)] ring-2 ring-background" />
                )}
              </button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[88vw] max-w-sm flex-col border-l-0 p-0">
              <div className="relative overflow-hidden bg-[oklch(0.17_0.05_262)] p-6 text-white">
                <div aria-hidden="true" className="absolute -right-16 -top-16 h-48 w-48 rounded-full bg-[oklch(0.62_0.13_188)] opacity-40 blur-3xl" />
                <SheetTitle className="relative text-left">
                  <JobScopeLogo linked={false} tone="light" />
                </SheetTitle>
                <p className="relative mt-4 text-sm text-white/70">Jobs from verified employers. Free for job seekers.</p>
              </div>

              <ul className="flex flex-col gap-1 p-4">
                {[...links, ...mobileExtra].map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-3 rounded-2xl px-3 py-3 text-base font-semibold text-foreground transition-colors hover:bg-secondary"
                      activeProps={{ className: "bg-secondary" }}
                    >
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent text-accent-foreground">
                        <l.icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="flex-1">{l.label}</span>
                      {l.to === "/saved-jobs" && savedIds.length > 0 && (
                        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                          {savedIds.length}
                        </span>
                      )}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="mt-auto flex flex-col gap-2 border-t border-border p-4">
                <button
                  type="button"
                  onClick={announceAccounts}
                  className="h-12 w-full rounded-full border border-border text-sm font-bold text-foreground hover:bg-secondary"
                >
                  Sign in
                </button>
                <Link
                  to="/jobs"
                  search={{ q: "", loc: "" }}
                  onClick={() => setOpen(false)}
                  className="grid h-12 w-full place-items-center rounded-full bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-sm font-bold text-white"
                >
                  Get started
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
