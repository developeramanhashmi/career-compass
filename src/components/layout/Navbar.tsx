import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useRouter, useRouterState } from "@tanstack/react-router";
import {
  ArrowLeft,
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
  X,
  School,
} from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { HERO_GRADIENT } from "@/components/layout/PageHero";
import { useSavedJobs } from "@/hooks/useSavedJobs";
import { displayName, useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { JobScopeLogo } from "@/components/brand/JobScopeLogo";
import { TelegramIcon, WhatsAppIcon } from "@/components/common/WhatsAppJoin";
import { CONTACT } from "@/config/contact";
import { ResumeMatchMenuCard } from "@/components/resume/ResumeMatchPromo";

const links = [
  { to: "/jobs", label: "Jobs", icon: Briefcase },
  { to: "/companies", label: "Companies", icon: Building2 },
  { to: "/how-it-works", label: "How It Works", icon: Sparkles },
  { to: "/about", label: "About", icon: Info },
] as const;

const mobileExtra = [
  { to: "/saved-jobs", label: "Saved Jobs", icon: Bookmark },
  { to: "/profile", label: "Profile", icon: UserRound },
  { to: "/for-colleges", label: "For Colleges", icon: School },
] as const;

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { savedIds } = useSavedJobs();
  const { user, profile } = useAuth();
  const name = displayName(user, profile);
  const initial = (name[0] ?? "?").toUpperCase();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const router = useRouter();
  const navigate = useNavigate();
  const [menuQuery, setMenuQuery] = useState("");

  /** Back: previous page when there is one in this tab, otherwise home. */
  const goBack = () => {
    setOpen(false);
    if (typeof window !== "undefined" && window.history.length > 1) router.history.back();
    else navigate({ to: "/" });
  };

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    setOpen(false);
    navigate({ to: "/jobs", search: { q: menuQuery.trim(), loc: "" } });
    setMenuQuery("");
  };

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
      <nav
        aria-label="Main"
        className="mx-auto flex h-16 w-full max-w-7xl items-center gap-2 px-4 sm:px-6 lg:px-8"
      >
        <JobScopeLogo tone={dark ? "light" : "default"} />

        {/* desktop links in a pill */}
        <ul
          className={cn(
            "ml-8 hidden items-center gap-0.5 rounded-full p-1 transition-colors md:flex",
            dark
              ? "border border-white/10 bg-white/[0.06]"
              : "border border-border bg-secondary/60",
          )}
        >
          {links.map((l) => (
            <li key={l.to}>
              <Link
                to={l.to}
                className={cn(
                  "block rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200",
                  dark
                    ? "text-white/70 hover:text-white"
                    : "text-muted-foreground hover:text-foreground",
                )}
                activeProps={{
                  className: dark
                    ? "bg-white/15 !text-white"
                    : "bg-background !text-foreground shadow-sm",
                }}
              >
                {l.label}
              </Link>
            </li>
          ))}
          <li className="hidden lg:block">
            <Link
              to="/tools/resume-checker"
              className={cn(
                "flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors duration-200",
                dark
                  ? "text-white/70 hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
              activeProps={{
                className: dark
                  ? "bg-white/15 !text-white"
                  : "bg-background !text-foreground shadow-sm",
              }}
            >
              Resume Match
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[oklch(0.72_0.14_188)] to-[oklch(0.62_0.17_280)]"
              />
            </Link>
          </li>
        </ul>

        <div className="ml-auto flex items-center gap-1.5">
          <Link
            to="/jobs"
            search={{}}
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
              dark
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-muted-foreground hover:bg-secondary hover:text-foreground",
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
          {user ? (
            <Link
              to="/profile"
              aria-label="Your profile"
              title={name}
              className={cn(
                "hidden h-10 items-center gap-2 rounded-full pl-1 pr-3.5 text-sm font-semibold transition-colors lg:inline-flex",
                dark ? "text-white/90 hover:bg-white/10" : "text-foreground hover:bg-secondary",
              )}
            >
              <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-[oklch(0.42_0.14_258)] to-[oklch(0.55_0.12_190)] text-sm font-bold text-white">
                {initial}
              </span>
              <span className="max-w-[7rem] truncate">{name.split(" ")[0]}</span>
            </Link>
          ) : (
            <Link
              to="/login"
              search={{ mode: "signin", next: "/profile" }}
              className={cn(
                "hidden h-10 rounded-full px-3.5 text-sm font-semibold transition-colors lg:inline-flex lg:items-center",
                dark
                  ? "text-white/80 hover:bg-white/10 hover:text-white"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground",
              )}
            >
              Sign in
            </Link>
          )}
          <Link
            to="/jobs"
            search={{}}
            className={cn(
              "group hidden h-10 items-center gap-1.5 rounded-full px-5 text-sm font-bold transition-all sm:inline-flex",
              dark
                ? "bg-white text-[oklch(0.25_0.08_260)] hover:bg-white/90"
                : "bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-white shadow-md shadow-primary/25",
            )}
          >
            Get started
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                aria-label="Open menu"
                className={cn(
                  "relative grid h-10 w-10 place-items-center rounded-full border transition-colors md:hidden",
                  dark
                    ? "border-white/20 text-white hover:bg-white/10"
                    : "border-border text-foreground hover:bg-secondary",
                )}
              >
                <Menu className="h-5 w-5" />
                {savedIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[oklch(0.64_0.12_188)] ring-2 ring-background" />
                )}
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              hideClose
              aria-describedby={undefined}
              className="flex w-[80vw] max-w-[300px] flex-col gap-0 overflow-y-auto overscroll-contain border-l-0 bg-background p-0 sm:max-w-[300px]"
            >
              {/* Header: back + close, brand and quick search */}
              <div
                className="relative shrink-0 overflow-hidden px-3.5 pb-3.5 pt-3 text-white"
                style={{ backgroundImage: HERO_GRADIENT }}
              >
                <div
                  aria-hidden="true"
                  className="absolute -right-16 -top-20 h-52 w-52 rounded-full bg-[oklch(0.62_0.13_188)] opacity-40 blur-3xl"
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-[oklch(0.55_0.2_290)] opacity-30 blur-3xl"
                />

                <div className="relative flex items-center gap-2">
                  <SheetTitle className="min-w-0 flex-1 text-left">
                    <JobScopeLogo linked={false} tone="light" markClassName="h-9 w-9" />
                  </SheetTitle>
                  <button
                    type="button"
                    onClick={goBack}
                    aria-label="Go back"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 active:scale-[0.95]"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <SheetClose asChild>
                    <button
                      type="button"
                      aria-label="Close menu"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur transition-colors hover:bg-white/20 active:scale-[0.95]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </SheetClose>
                </div>

                <form onSubmit={submitSearch} role="search" className="relative mt-3">
                  <Search
                    className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/60"
                    aria-hidden="true"
                  />
                  <input
                    value={menuQuery}
                    onChange={(e) => setMenuQuery(e.target.value)}
                    placeholder="Search role, skill or company"
                    aria-label="Search jobs"
                    enterKeyHint="search"
                    className="h-11 w-full rounded-xl border border-white/15 bg-white/10 pl-10 pr-3 text-[15px] text-white placeholder:text-white/55 backdrop-blur focus:border-white/40 focus:bg-white/15 focus:outline-none"
                  />
                </form>
              </div>

              <div className="shrink-0 px-2.5 pt-3">
                <ResumeMatchMenuCard onNavigate={() => setOpen(false)} />
              </div>

              <nav aria-label="Mobile" className="shrink-0 px-2.5 pb-1 pt-2">
                <p className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Explore
                </p>
                <ul className="flex flex-col gap-0.5">
                  {[...links, ...mobileExtra].map((l) => {
                    const active = pathname === l.to || pathname.startsWith(`${l.to}/`);
                    return (
                      <li key={l.to}>
                        <Link
                          to={l.to}
                          onClick={() => setOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group flex items-center gap-3 rounded-xl px-2 py-1.5 text-[15px] font-semibold transition-all active:scale-[0.98]",
                            active
                              ? "bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-white shadow-md shadow-primary/20"
                              : "text-foreground hover:bg-secondary",
                          )}
                        >
                          <span
                            className={cn(
                              "grid h-9 w-9 place-items-center rounded-lg transition-colors",
                              active
                                ? "bg-white/15 text-white"
                                : "bg-secondary text-primary group-hover:bg-background",
                            )}
                          >
                            <l.icon className="h-[18px] w-[18px]" aria-hidden="true" />
                          </span>
                          <span className="flex-1">{l.label}</span>
                          {l.to === "/saved-jobs" && savedIds.length > 0 && (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-bold",
                                active
                                  ? "bg-white text-primary"
                                  : "bg-[oklch(0.64_0.12_188)] text-white",
                              )}
                            >
                              {savedIds.length}
                            </span>
                          )}
                          <ChevronRight
                            className={cn(
                              "h-4 w-4 transition-transform group-hover:translate-x-0.5",
                              active ? "text-white/80" : "text-muted-foreground",
                            )}
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </nav>

              <div className="mt-auto shrink-0 space-y-2.5 border-t border-border/70 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
                <p className="px-1 text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">
                  Free daily job alerts
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href={CONTACT.whatsappChannel}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#25D366]/30 bg-[#25D366]/10 text-sm font-bold text-[#128C7E] transition-colors hover:bg-[#25D366]/15 active:scale-[0.98]"
                  >
                    <WhatsAppIcon className="h-4 w-4" />
                    WhatsApp
                  </a>
                  <a
                    href={CONTACT.telegramChannel}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-[#229ED9]/30 bg-[#229ED9]/10 text-sm font-bold text-[#1A7FB0] transition-colors hover:bg-[#229ED9]/15 active:scale-[0.98]"
                  >
                    <TelegramIcon className="h-4 w-4" />
                    Telegram
                  </a>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {user ? (
                    <Link
                      to="/profile"
                      onClick={() => setOpen(false)}
                      className="flex h-11 min-w-0 items-center gap-2 rounded-full border border-border pl-1 pr-3 text-sm font-bold text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
                    >
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-[oklch(0.42_0.14_258)] to-[oklch(0.55_0.12_190)] text-sm text-white">
                        {initial}
                      </span>
                      <span className="truncate">{name.split(" ")[0]}</span>
                    </Link>
                  ) : (
                    <Link
                      to="/login"
                      search={{ mode: "signin", next: "/profile" }}
                      onClick={() => setOpen(false)}
                      className="grid h-11 place-items-center whitespace-nowrap rounded-full border border-border text-sm font-bold text-foreground transition-colors hover:bg-secondary active:scale-[0.98]"
                    >
                      Sign in
                    </Link>
                  )}
                  <Link
                    to="/jobs"
                    search={{}}
                    onClick={() => setOpen(false)}
                    className="grid h-11 place-items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[oklch(0.42_0.14_258)] to-[oklch(0.52_0.12_200)] text-sm font-bold text-white shadow-md shadow-primary/25 active:scale-[0.98]"
                  >
                    Browse jobs
                  </Link>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
