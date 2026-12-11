import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, NativeSelect, isHttpUrl, toLines, toList } from "@/components/admin/fields";
import { DOMAINS, EXPERIENCE_LEVELS, JOB_TYPES, WORK_MODES } from "@/data/jobs";
import { saveJob, type AdminCompany, type AdminJob, type JobInput } from "@/services/adminData";

interface FormState {
  company_id: string;
  title: string;
  location: string;
  country: string;
  experience: string;
  job_type: string;
  work_mode: string;
  domain: string;
  skills: string;
  description: string;
  responsibilities: string;
  requirements: string;
  benefits: string;
  salary: string;
  deadline: string; // yyyy-mm-dd
  source_url: string;
  status: string;
}

const EMPTY: FormState = {
  company_id: "",
  title: "",
  location: "",
  country: "India",
  experience: "Fresher",
  job_type: "Full-time",
  work_mode: "",
  domain: DOMAINS[0] ?? "",
  skills: "",
  description: "",
  responsibilities: "",
  requirements: "",
  benefits: "",
  salary: "",
  deadline: "",
  source_url: "",
  status: "active",
};

const fromJob = (j: AdminJob): FormState => ({
  company_id: j.company_id,
  title: j.title,
  location: j.location,
  country: j.country,
  experience: j.experience,
  job_type: j.job_type,
  work_mode: j.work_mode ?? "",
  domain: j.domain,
  skills: j.skills.join(", "),
  description: j.description,
  responsibilities: j.responsibilities.join("\n"),
  requirements: j.requirements.join("\n"),
  benefits: j.benefits.join("\n"),
  salary: j.salary ?? "",
  deadline: j.application_deadline ? j.application_deadline.slice(0, 10) : "",
  source_url: j.source_url,
  status: j.status,
});

const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export const JOB_STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "closing-soon", label: "Closing soon" },
  { value: "expired", label: "Expired" },
  { value: "removed", label: "Removed" },
];

export function JobFormDialog({
  open,
  job,
  companies,
  onOpenChange,
  onSaved,
}: {
  open: boolean;
  job: AdminJob | null;
  companies: AdminCompany[];
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}) {
  const isNew = job === null;
  const [form, setForm] = useState<FormState>(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setForm(job ? fromJob(job) : EMPTY);
  }, [open, job]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_id) { toast.error("Choose a company"); return; }
    if (!form.title.trim()) { toast.error("Job title is required"); return; }
    if (!isHttpUrl(form.source_url))
      { toast.error("Apply link must be the company's original job URL (https://…)"); return; }

    const input: JobInput = {
      company_id: form.company_id,
      title: form.title.trim(),
      location: form.location.trim(),
      country: form.country.trim() || "India",
      experience: form.experience,
      job_type: form.job_type,
      work_mode: form.work_mode || null,
      domain: form.domain,
      skills: toList(form.skills),
      description: form.description.trim(),
      responsibilities: toLines(form.responsibilities),
      requirements: toLines(form.requirements),
      benefits: toLines(form.benefits),
      salary: form.salary.trim() || null,
      // Deadline counts until the end of that day (India time)
      application_deadline: form.deadline ? `${form.deadline}T23:59:59+05:30` : null,
      source_url: form.source_url.trim(),
      status: form.status,
    };

    setSaving(true);
    try {
      await saveJob(input, job?.id ?? null);
      toast.success(isNew ? "Job posted" : "Job updated");
      onSaved();
      onOpenChange(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save job");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isNew ? "Add job" : "Edit job"}</DialogTitle>
          <DialogDescription>
            Without a deadline the job is hidden automatically 30 days after it is posted.
          </DialogDescription>
        </DialogHeader>

        {companies.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-sm">Add a company first, then post its jobs.</p>
        ) : (
          <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
            <Field label="Company *" htmlFor="j-company">
              <NativeSelect
                id="j-company"
                value={form.company_id}
                onChange={(v) => set("company_id", v)}
                placeholder="Choose company"
                options={companies.map((c) => ({ value: c.id, label: c.name }))}
              />
            </Field>
            <Field label="Job title *" htmlFor="j-title">
              <Input id="j-title" value={form.title} onChange={(e) => set("title", e.target.value)} />
            </Field>
            <Field
              label="Apply link (original job URL) *"
              htmlFor="j-url"
              className="sm:col-span-2"
              hint="The Apply button sends candidates here"
            >
              <Input
                id="j-url"
                value={form.source_url}
                onChange={(e) => set("source_url", e.target.value)}
                placeholder="https://careers.company.com/job/123"
              />
            </Field>
            <Field label="City / location" htmlFor="j-loc">
              <Input
                id="j-loc"
                value={form.location}
                onChange={(e) => set("location", e.target.value)}
                placeholder="Bengaluru"
              />
            </Field>
            <Field label="Country" htmlFor="j-country">
              <Input id="j-country" value={form.country} onChange={(e) => set("country", e.target.value)} />
            </Field>
            <Field label="Experience" htmlFor="j-exp">
              <NativeSelect
                id="j-exp"
                value={form.experience}
                onChange={(v) => set("experience", v)}
                options={opts(EXPERIENCE_LEVELS)}
              />
            </Field>
            <Field label="Job type" htmlFor="j-type">
              <NativeSelect
                id="j-type"
                value={form.job_type}
                onChange={(v) => set("job_type", v)}
                options={opts(JOB_TYPES)}
              />
            </Field>
            <Field label="Work mode" htmlFor="j-mode">
              <NativeSelect
                id="j-mode"
                value={form.work_mode}
                onChange={(v) => set("work_mode", v)}
                placeholder="Not specified"
                options={opts(WORK_MODES)}
              />
            </Field>
            <Field label="Domain" htmlFor="j-domain">
              <NativeSelect
                id="j-domain"
                value={form.domain}
                onChange={(v) => set("domain", v)}
                options={opts(DOMAINS)}
              />
            </Field>
            <Field label="Salary" htmlFor="j-salary" hint="Leave empty if not disclosed">
              <Input
                id="j-salary"
                value={form.salary}
                onChange={(e) => set("salary", e.target.value)}
                placeholder="₹6–9 LPA"
              />
            </Field>
            <Field label="Last date to apply" htmlFor="j-deadline" hint="Job hides after this date">
              <Input
                id="j-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => set("deadline", e.target.value)}
              />
            </Field>
            <Field label="Skills" htmlFor="j-skills" hint="Comma separated" className="sm:col-span-2">
              <Input
                id="j-skills"
                value={form.skills}
                onChange={(e) => set("skills", e.target.value)}
                placeholder="Python, SQL, Excel"
              />
            </Field>
            <Field label="Job description" htmlFor="j-desc" className="sm:col-span-2">
              <Textarea
                id="j-desc"
                rows={4}
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
              />
            </Field>
            <Field label="Responsibilities" htmlFor="j-resp" hint="One per line">
              <Textarea
                id="j-resp"
                rows={4}
                value={form.responsibilities}
                onChange={(e) => set("responsibilities", e.target.value)}
              />
            </Field>
            <Field label="Requirements" htmlFor="j-req" hint="One per line">
              <Textarea
                id="j-req"
                rows={4}
                value={form.requirements}
                onChange={(e) => set("requirements", e.target.value)}
              />
            </Field>
            <Field label="Benefits" htmlFor="j-ben" hint="One per line">
              <Textarea
                id="j-ben"
                rows={3}
                value={form.benefits}
                onChange={(e) => set("benefits", e.target.value)}
              />
            </Field>
            <Field label="Status" htmlFor="j-status">
              <NativeSelect
                id="j-status"
                value={form.status}
                onChange={(v) => set("status", v)}
                options={JOB_STATUS_OPTIONS}
              />
            </Field>
            <DialogFooter className="sm:col-span-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : isNew ? "Post job" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
