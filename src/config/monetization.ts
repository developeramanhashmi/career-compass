/**
 * Everything about earning from JobsScope, in one place.
 * Change prices, plans or partner links here; the pages update themselves.
 * Job seekers never pay: only employers and partners do.
 */

/** WhatsApp number for employer enquiries, digits only with country code (e.g. "919876543210"). Empty = hidden. */
export const ADVERTISE_WHATSAPP = "";

export interface FeaturedPlan {
  id: string;
  name: string;
  price: string;
  /** Rupees charged online. Must match PLANS in supabase/functions/cashfree-payments. */
  amountInr: number;
  period: string;
  highlight?: boolean;
  points: string[];
}

export const FEATURED_PLANS: FeaturedPlan[] = [
  {
    id: "starter",
    name: "Starter",
    price: "₹99",
    amountInr: 99,
    period: "7 days",
    points: [
      "1 job pinned at the top of search",
      "“Featured” label on the job card",
      "Shown first on your company page",
    ],
  },
  {
    id: "standard",
    name: "Standard",
    price: "₹199",
    amountInr: 199,
    period: "30 days",
    highlight: true,
    points: [
      "1 job pinned at the top for 30 days",
      "“Featured” label and top spot on your company page",
      "1 post on our WhatsApp and Telegram channels",
    ],
  },
];

/** Sponsored posts on the WhatsApp/Telegram channels (colleges, ed-tech, events). */
export const SPONSORED_POST = {
  id: "sponsored",
  name: "Sponsored post",
  amountInr: 99,
  price: "₹99 per post",
  points: [
    "One clearly labelled “Sponsored” post on WhatsApp and Telegram",
    "Good for colleges, courses, hiring drives and career events",
    "Must be useful to job seekers: no fees for jobs, no fake offers",
  ],
};

/**
 * Affiliate / partner links shown on job pages under "Prepare for this job".
 * A link stays hidden until you paste your affiliate URL into `url`.
 * `domains` limits it to matching job domains (empty = every job).
 */
/**
 * Online payments (Cashfree, received by DevgronixTech).
 * false = plan buttons open email/WhatsApp like before.
 * The function itself also decides test vs real money (CASHFREE_ENV secret).
 */
export const ONLINE_PAYMENTS_ENABLED = true;

export interface PartnerLink {
  id: string;
  title: string;
  description: string;
  partner: string;
  url: string;
  domains: string[];
}

export const PARTNER_LINKS: PartnerLink[] = [
  {
    id: "resume",
    title: "Build an ATS-friendly resume",
    description: "Templates recruiters can read, ready in minutes.",
    partner: "Resume builder",
    url: "",
    domains: [],
  },
  {
    id: "interview",
    title: "Practice interview questions",
    description: "Mock interviews and common questions for this kind of role.",
    partner: "Interview prep",
    url: "",
    domains: [],
  },
  {
    id: "course-tech",
    title: "Learn the skills in this job",
    description: "Short online courses with certificates.",
    partner: "Online courses",
    url: "",
    domains: [],
  },
  {
    id: "books",
    title: "Interview prep books",
    description: "Popular coding, aptitude and interview books.",
    partner: "Books",
    url: "",
    domains: [],
  },
];

export const activePartnerLinks = (domain?: string) =>
  PARTNER_LINKS.filter(
    (l) => l.url && (!l.domains.length || (domain !== undefined && l.domains.includes(domain))),
  );
