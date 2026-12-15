import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, NativeSelect, isHttpUrl, slugify } from "@/components/admin/fields";
import {
  saveCompany,
  type AdminCompany,
  type AtsProvider,
  type CompanyInput,
} from "@/services/adminData";

const EMPTY: CompanyInput = {
  id: "",
  name: "",
  logo: "",
  industry: "",
  description: "",
  headquarters: "",
  website: "",
  linkedin: "",
  career_page: "",
  is_active: true,
  ats_provider: null,
  ats_board: null,
  crawl_enabled: false,
};

const ATS_OPTIONS = [
  { value: "greenhouse", label: "Greenhouse (boards.greenhouse.io/…)" },
  { value: "lever", label: "Lever (jobs.lever.co/…)" },
  { value: "ashby", label: "Ashby (jobs.ashbyhq.com/…)" },
  { value: "smartrecruiters", label: "SmartRecruiters (jobs.smartrecruiters.com/…)" },
  {
    value: "workday",
    label: "Workday (tenant.wd5.myworkdayjobs.com/Site) – board: tenant.wd5.Site",
  },
];

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

export function CompanyFormDialog({
  open,
  company,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  company: AdminCompany | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const isNew = company === null;
  const [form, setForm] = useState<CompanyInput>(EMPTY);
  const [idTouched, setIdTouched] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (company) {
      const {
        is_demo: _demo,
        last_crawled_at: _a,
        last_crawl_status: _b,
        last_crawl_count: _c,
        ...rest
      } = company;
      setForm(rest);
    } else {
      setForm(EMPTY);
    }
    setIdTouched(false);
  }, [open, company]);

  const set = <K extends keyof CompanyInput>(key: K, value: CompanyInput[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onNameChange = (name: string) =>
    setForm((f) => ({
      ...f,
      name,
      id: isNew && !idTouched ? slugify(name) : f.id,
      logo: isNew && (!f.logo || f.logo === initials(f.name)) ? initials(name) : f.logo,
    }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean: CompanyInput = {
      ...form,
      id: slugify(form.id),
      name: form.name.trim(),
      logo: form.logo.trim() || initials(form.name),
      ats_board: form.ats_board?.trim() || null,
    };
    if (!clean.ats_provider) {
      clean.ats_board = null;
      clean.crawl_enabled = false;
    }
    if (clean.ats_provider && !clean.ats_board) {
      toast.error("Enter the job board name, or choose “No automatic jobs”");
      return;
    }
    if (clean.ats_board && !/^[A-Za-z0-9._-]{1,100}$/.test(clean.ats_board)) {
      toast.error("Job board name can only have letters, numbers, - _ and .");
      return;
    }
    if (!clean.name) {
      toast.error("Company name is required");
      return;
    }
    if (!clean.id) {
      toast.error("Company ID is required");
      return;
    }
    for (const [label, url] of [
      ["Website", clean.website],
      ["Career page", clean.career_page],
      ["LinkedIn", clean.linkedin],
    ] as const) {
      if (url && !isHttpUrl(url)) {
        toast.error(`${label} must start with https://`);
        return;
      }
    }
    setSaving(true);
    try {
      await saveCompany(clean, isNew);
      toast.success(isNew ? "Company added" : "Company updated");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save company");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "Add company" : `Edit ${company?.name}`}</DialogTitle>
          <DialogDescription>
            Only add direct employers. Jobs are linked to a company.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Company name *" htmlFor="c-name">
            <Input id="c-name" value={form.name} onChange={(e) => onNameChange(e.target.value)} />
          </Field>
          <Field
            label="Company ID *"
            htmlFor="c-id"
            hint={isNew ? "Used in the page link, e.g. /companies/tata-motors" : "Can't be changed"}
          >
            <Input
              id="c-id"
              value={form.id}
              disabled={!isNew}
              onChange={(e) => {
                setIdTouched(true);
                set("id", e.target.value);
              }}
            />
          </Field>
          <Field label="Logo" htmlFor="c-logo" hint="Short initials (e.g. TM) or an image URL">
            <Input id="c-logo" value={form.logo} onChange={(e) => set("logo", e.target.value)} />
          </Field>
          <Field label="Industry" htmlFor="c-industry">
            <Input
              id="c-industry"
              value={form.industry}
              onChange={(e) => set("industry", e.target.value)}
              placeholder="Software & Cloud"
            />
          </Field>
          <Field label="Headquarters" htmlFor="c-hq">
            <Input
              id="c-hq"
              value={form.headquarters}
              onChange={(e) => set("headquarters", e.target.value)}
              placeholder="Bengaluru, India"
            />
          </Field>
          <Field label="Website" htmlFor="c-web">
            <Input
              id="c-web"
              value={form.website}
              onChange={(e) => set("website", e.target.value)}
              placeholder="https://"
            />
          </Field>
          <Field label="Career page" htmlFor="c-career">
            <Input
              id="c-career"
              value={form.career_page}
              onChange={(e) => set("career_page", e.target.value)}
              placeholder="https://"
            />
          </Field>
          <Field label="LinkedIn" htmlFor="c-li">
            <Input
              id="c-li"
              value={form.linkedin}
              onChange={(e) => set("linkedin", e.target.value)}
              placeholder="https://www.linkedin.com/company/…"
            />
          </Field>
          <Field label="About the company" htmlFor="c-desc" className="sm:col-span-2">
            <Textarea
              id="c-desc"
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
            />
          </Field>
          <div className="rounded-xl border border-border bg-surface p-4 sm:col-span-2">
            <p className="text-sm font-semibold">Automatic jobs</p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              If the company's career page runs on Greenhouse, Lever or Ashby, JobsScope can pick up
              its jobs in India every day.
            </p>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <Field label="Job board" htmlFor="c-ats">
                <NativeSelect
                  id="c-ats"
                  value={form.ats_provider ?? ""}
                  onChange={(v) =>
                    setForm((f) => ({
                      ...f,
                      ats_provider: (v || null) as AtsProvider | null,
                      crawl_enabled: Boolean(v),
                    }))
                  }
                  options={ATS_OPTIONS}
                  placeholder="No automatic jobs"
                />
              </Field>
              <Field
                label="Board name"
                htmlFor="c-board"
                hint="The last part of the board link, e.g. jobs.lever.co/meesho → meesho"
              >
                <Input
                  id="c-board"
                  value={form.ats_board ?? ""}
                  disabled={!form.ats_provider}
                  onChange={(e) => set("ats_board", e.target.value)}
                />
              </Field>
            </div>
            <label className="mt-3 flex items-center gap-3">
              <Switch
                checked={form.crawl_enabled}
                disabled={!form.ats_provider}
                onCheckedChange={(v) => set("crawl_enabled", v)}
              />
              <span className="text-sm">Fetch this company's jobs automatically</span>
            </label>
          </div>
          <label className="flex items-center gap-3 sm:col-span-2">
            <Switch checked={form.is_active} onCheckedChange={(v) => set("is_active", v)} />
            <span className="text-sm">Show this company and its jobs on the website</span>
          </label>
          <DialogFooter className="sm:col-span-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : isNew ? "Add company" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
