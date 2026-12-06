import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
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
import { Button } from "@/components/ui/button";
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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full border-b transition-all duration-300",
        scrolled
          ? "border-border bg-background/85 shadow-[0_8px_30px_-12px_oklch(0.3_0.1_258/0.25)] backdrop-blur-xl"
          : "border-transparent bg-background/70 backdrop-blur-md",
      )}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8">
        <JobScopeLogo />

        <ul className="ml-8 hidden items-center gap-1 md:flex">
          {links.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className="relative rounded-full px-3.5 py-2 text-sm font-semibold text-muted-foreground transition-colors duration-200 hover:text-foreground"
                activeProps={{
                  className:
                    "text-foreground after:absolute after:inset-x-3.5 after:-bottom-[13px] after:h-[3px] after:rounded-full after:bg-gradient-to-r after:from-primary after:to-[oklch(0.64_0.12_188)]",
                }}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          {/* mobile quick search */}
          <Button asChild variant="ghost" size="icon" className="rounded-full md:hidden" aria-label="Search jobs">
            <Link to="/jobs" search={{ q: "", loc: "" }}>
              <Search className="h-5 w-5" />
            </Link>
          </Button>

          <Button asChild variant="ghost" size="sm" className="relative hidden rounded-full sm:inline-flex">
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
          <Button variant="ghost" size="sm" className="hidden rounded-full font-semibold lg:inline-flex" onClick={announceAccounts}>
            Sign In
          </Button>
          <Button
            asChild
            size="sm"
            className="hidden rounded-full bg-gradient-to-r from-primary to-[oklch(0.5_0.12_200)] px-5 font-bold shadow-md shadow-primary/25 sm:inline-flex"
          >
            <Link to="/jobs" search={{ q: "", loc: "" }}>
              Get Started
            </Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative rounded-full md:hidden" aria-label="Open menu">
                <Menu className="h-5 w-5" />
                {savedIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-primary ring-2 ring-background" />
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="flex w-[88vw] max-w-sm flex-col p-0">
              <div className="bg-gradient-to-br from-[oklch(0.27_0.09_259)] to-[oklch(0.2_0.06_262)] p-6 text-white">
                <SheetTitle className="text-left">
                  <span className="inline-block rounded-xl bg-white px-2 py-1">
                    <JobScopeLogo linked={false} />
                  </span>
                </SheetTitle>
                <p className="mt-4 text-sm text-white/75">Jobs from verified employers. Free for job seekers.</p>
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
                <Button variant="outline" size="lg" className="w-full rounded-full" onClick={announceAccounts}>
                  Sign In
                </Button>
                <Button asChild size="lg" className="w-full rounded-full font-bold">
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
