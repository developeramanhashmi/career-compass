import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ALL_SKILLS, DOMAINS, EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES } from "@/data/jobs";

export interface Filters {
  experience: string[];
  jobType: string[];
  workMode: string[];
  domain: string[];
  skills: string[];
  datePosted: "today" | "3d" | "7d" | "30d" | null;
}

export const emptyFilters: Filters = {
  experience: [],
  jobType: [],
  workMode: [],
  domain: [],
  skills: [],
  datePosted: null,
};

export const countActiveFilters = (f: Filters) =>
  f.experience.length +
  f.jobType.length +
  f.workMode.length +
  f.domain.length +
  f.skills.length +
  (f.datePosted ? 1 : 0);

const DATE_OPTIONS = [
  { value: "today", label: "Today" },
  { value: "3d", label: "Last 3 days" },
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
] as const;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t border-border py-5 first:border-t-0 first:pt-0">
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <div className="mt-3 space-y-2.5">{children}</div>
    </section>
  );
}

function CheckList({
  name,
  options,
  selected,
  onToggle,
  scroll,
}: {
  name: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  scroll?: boolean;
}) {
  return (
    <div className={scroll ? "max-h-56 space-y-2.5 overflow-y-auto pr-1" : "space-y-2.5"}>
      {options.map((option) => {
        const id = `${name}-${option}`.replace(/\s+/g, "-").toLowerCase();
        return (
          <div key={option} className="flex items-center gap-2.5">
            <Checkbox
              id={id}
              checked={selected.includes(option)}
              onCheckedChange={() => onToggle(option)}
            />
            <Label htmlFor={id} className="cursor-pointer text-sm font-normal">
              {option}
            </Label>
          </div>
        );
      })}
    </div>
  );
}

interface FilterSidebarProps {
  filters: Filters;
  onChange: (next: Filters) => void;
  location: string;
  onLocationChange: (v: string) => void;
  onApply?: () => void;
  onClear: () => void;
}

export function FilterSidebar({
  filters,
  onChange,
  location,
  onLocationChange,
  onApply,
  onClear,
}: FilterSidebarProps) {
  const toggle = (key: keyof Omit<Filters, "datePosted">) => (value: string) => {
    const current = filters[key];
    onChange({
      ...filters,
      [key]: current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value],
    });
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-1">
        <Group title="Experience">
          <CheckList
            name="exp"
            options={EXPERIENCE_LEVELS}
            selected={filters.experience}
            onToggle={toggle("experience")}
          />
        </Group>

        <Group title="Job Type">
          <CheckList
            name="type"
            options={JOB_TYPES}
            selected={filters.jobType}
            onToggle={toggle("jobType")}
          />
        </Group>

        <Group title="Work Mode">
          <CheckList
            name="mode"
            options={WORK_MODES}
            selected={filters.workMode}
            onToggle={toggle("workMode")}
          />
        </Group>

        <Group title="Location">
          <Input
            value={location}
            onChange={(e) => onLocationChange(e.target.value)}
            placeholder="City, country or Remote"
            aria-label="Filter by location"
          />
        </Group>

        <Group title="Domain">
          <CheckList
            name="domain"
            options={DOMAINS}
            selected={filters.domain}
            onToggle={toggle("domain")}
            scroll
          />
        </Group>

        <Group title="Skills">
          <CheckList
            name="skill"
            options={ALL_SKILLS}
            selected={filters.skills}
            onToggle={toggle("skills")}
            scroll
          />
        </Group>

        <Group title="Date Posted">
          <div className="flex flex-wrap gap-2">
            {DATE_OPTIONS.map((opt) => {
              const active = filters.datePosted === opt.value;
              return (
                <Button
                  key={opt.value}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  aria-pressed={active}
                  onClick={() =>
                    onChange({ ...filters, datePosted: active ? null : opt.value })
                  }
                >
                  {opt.label}
                </Button>
              );
            })}
          </div>
        </Group>
      </div>

      <div className="flex gap-2 border-t border-border pt-4">
        <Button className="flex-1" onClick={onApply}>
          Apply Filters
        </Button>
        <Button variant="outline" onClick={onClear}>
          Clear All
        </Button>
      </div>
    </div>
  );
}
