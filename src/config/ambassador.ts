/**
 * Campus Ambassador programme settings. Change rewards and levels here;
 * the /campus-ambassador page and the admin tab read from this file.
 */

export const AMBASSADOR_REF_PREFIX = "ca-";
export const SITE = "https://jobsscope.in";

export const ambassadorLink = (code: string, path = "/") =>
  `${SITE}${path}${path.includes("?") ? "&" : "?"}ref=${AMBASSADOR_REF_PREFIX}${code}`;

/** Pages an ambassador can send people to. Every visit still counts for them. */
export const AMBASSADOR_DESTINATIONS = [
  { id: "home", label: "Home", path: "/", hint: "All live jobs" },
  {
    id: "freshers",
    label: "Fresher jobs",
    path: "/jobs/role/fresher",
    hint: "For final-year students",
  },
  { id: "intern", label: "Internships", path: "/jobs/role/internship", hint: "For 1st–3rd year" },
  { id: "resume", label: "Resume checker", path: "/tools/resume-checker", hint: "Free ATS score" },
  { id: "guides", label: "Career guides", path: "/guides", hint: "Resume & placement tips" },
] as const;

/** Levels, counted in unique visitors who arrived on the ambassador's link. */
export const AMBASSADOR_LEVELS = [
  {
    id: "bronze",
    name: "Bronze",
    visitors: 50,
    reward: "Certificate of Campus Ambassador from JobsScope",
    tone: "from-amber-200 to-orange-300 text-amber-950",
  },
  {
    id: "silver",
    name: "Silver",
    visitors: 200,
    reward: "Certificate + LinkedIn recommendation + shout-out on our channels",
    tone: "from-slate-200 to-slate-300 text-slate-900",
  },
  {
    id: "gold",
    name: "Gold",
    visitors: 500,
    reward: "Everything in Silver + featured on the JobsScope team page + priority for paid roles",
    tone: "from-yellow-200 to-amber-400 text-yellow-950",
  },
] as const;

export const AMBASSADOR_PERKS = [
  {
    title: "Certificate & LinkedIn recommendation",
    text: "A verified certificate and a written LinkedIn recommendation you can show recruiters.",
  },
  {
    title: "Top performer reward",
    text: "The ambassador who brings the most visitors each month gets a reward voucher.",
  },
  {
    title: "Earn on employer referrals",
    text: "Bring a company that features a job on JobsScope and get 20% of what they pay.",
  },
  {
    title: "Real marketing experience",
    text: "Run campaigns on your campus, track your own numbers and build a strong resume point.",
  },
] as const;

/** Shown on the page; keep this honest and in line with what you actually pay. */
export const TOP_PERFORMER_REWARD = "₹500 – ₹1,000 voucher every month";
