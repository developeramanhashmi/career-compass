import { MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SearchBarProps {
  keyword: string;
  location: string;
  onKeywordChange: (v: string) => void;
  onLocationChange: (v: string) => void;
  onSubmit: () => void;
  size?: "lg" | "md";
  className?: string;
}

export function SearchBar({
  keyword,
  location,
  onKeywordChange,
  onLocationChange,
  onSubmit,
  size = "md",
  className,
}: SearchBarProps) {
  const big = size === "lg";
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className={cn(
        "flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-card sm:flex-row sm:items-center",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3">
        <Search className="h-4.5 w-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="search"
          value={keyword}
          onChange={(e) => onKeywordChange(e.target.value)}
          placeholder="Job title, skills, or keywords"
          aria-label="Job title, skills, or keywords"
          className={cn(
            "w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground",
            big ? "py-3.5 text-base" : "py-2.5 text-sm",
          )}
        />
      </div>

      <span aria-hidden="true" className="hidden h-8 w-px bg-border sm:block" />

      <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-3 sm:max-w-[38%]">
        <MapPin className="h-4.5 w-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <input
          type="text"
          value={location}
          onChange={(e) => onLocationChange(e.target.value)}
          placeholder="City, state, country or Remote"
          aria-label="Location"
          className={cn(
            "w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground",
            big ? "py-3.5 text-base" : "py-2.5 text-sm",
          )}
        />
      </div>

      <Button type="submit" size={big ? "lg" : "default"} className="shrink-0 sm:w-auto">
        Search Jobs
      </Button>
    </form>
  );
}
