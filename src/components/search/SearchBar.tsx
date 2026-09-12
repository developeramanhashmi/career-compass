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
  /** Shows field labels above each input (used on the landing hero). */
  withLabels?: boolean;
  className?: string;
}

export function SearchBar({
  keyword,
  location,
  onKeywordChange,
  onLocationChange,
  onSubmit,
  size = "md",
  withLabels = false,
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
        "flex flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-card transition-shadow duration-200 focus-within:shadow-card-hover sm:flex-row sm:items-center",
        withLabels && "sm:items-end sm:gap-0 sm:p-2.5",
        className,
      )}
    >
      <div
        className={cn(
          "flex min-w-0 flex-1 gap-2 rounded-xl px-3",
          withLabels ? "flex-col" : "items-center",
        )}
      >
        {withLabels && (
          <label
            htmlFor="search-keyword"
            className="pt-1.5 text-xs font-medium text-muted-foreground"
          >
            What are you looking for?
          </label>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <Search className="h-4.5 w-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            id={withLabels ? "search-keyword" : undefined}
            type="search"
            value={keyword}
            onChange={(e) => onKeywordChange(e.target.value)}
            placeholder="Job title, skills or keywords"
            aria-label="Job title, skills or keywords"
            className={cn(
              "w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground",
              big ? "py-3 text-base" : "py-2.5 text-sm",
              withLabels && "pb-2 pt-0",
            )}
          />
        </div>
      </div>

      <span aria-hidden="true" className="hidden h-10 w-px bg-border sm:block" />

      <div
        className={cn(
          "flex min-w-0 flex-1 gap-2 rounded-xl px-3 sm:max-w-[36%]",
          withLabels ? "flex-col" : "items-center",
        )}
      >
        {withLabels && (
          <label
            htmlFor="search-location"
            className="pt-1.5 text-xs font-medium text-muted-foreground"
          >
            Where?
          </label>
        )}
        <div className="flex min-w-0 items-center gap-2">
          <MapPin className="h-4.5 w-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            id={withLabels ? "search-location" : undefined}
            type="text"
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="City, country or Remote"
            aria-label="Location"
            className={cn(
              "w-full min-w-0 bg-transparent text-foreground outline-none placeholder:text-muted-foreground",
              big ? "py-3 text-base" : "py-2.5 text-sm",
              withLabels && "pb-2 pt-0",
            )}
          />
        </div>
      </div>

      <Button
        type="submit"
        size={big ? "lg" : "default"}
        className={cn("shrink-0 sm:w-auto", withLabels && "sm:ml-2")}
      >
        Search Jobs
      </Button>
    </form>
  );
}
