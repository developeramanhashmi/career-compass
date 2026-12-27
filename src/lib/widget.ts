/** Options for the free "Latest jobs" widget colleges can put on their website. */
export const WIDGET_TYPES = [
  { value: "fresher", label: "Fresher jobs" },
  { value: "internship", label: "Internships" },
  { value: "all", label: "All latest jobs" },
  { value: "remote", label: "Remote & hybrid" },
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number]["value"];

export const WIDGET_COUNTS = [5, 8, 10] as const;

export const cleanRef = (s: string | null | undefined) =>
  (s ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "")
    .slice(0, 40);

export function widgetSnippet(opts: {
  siteUrl: string;
  type: WidgetType;
  count: number;
  dark: boolean;
  college: string;
}) {
  const ref = cleanRef(opts.college) || "college";
  const label = WIDGET_TYPES.find((t) => t.value === opts.type)?.label ?? "Latest jobs";
  const src = `${opts.siteUrl}/embed/jobs?type=${opts.type}&count=${opts.count}${opts.dark ? "&theme=dark" : ""}&ref=${ref}`;
  const height = 100 + opts.count * 58;
  // With a college name, the credit link opens that college's own JobsScope page.
  const footer = cleanRef(opts.college)
    ? `${opts.siteUrl}/colleges/${ref}?ref=widget-${ref}`
    : `${opts.siteUrl}/?ref=widget-${ref}`;
  return `<!-- JobsScope jobs widget -->
<iframe src="${src}" title="${label} by JobsScope" width="100%" height="${height}" style="border:0;max-width:480px;border-radius:16px" loading="lazy"></iframe>
<p style="font:13px sans-serif;margin:6px 0 0">${label} updated daily by <a href="${footer}" target="_blank" rel="noopener">JobsScope</a></p>`;
}
