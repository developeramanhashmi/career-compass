/**
 * Turns what students type into search terms that match our job data.
 * "sde jobs in bangalore 2026" → [["engineer","developer","sde"], ["bengaluru","bangalore"]]
 * - drops filler words (jobs, in, hiring, 2026, india, near me…)
 * - maps common short forms and other spellings (wfh, ml, gurgaon, bombay…)
 * - "analysts" also finds "analyst"
 * Pure string work, runs in well under a millisecond per job list.
 */

const FILLER = new Set(
  (
    "job jobs in for at the a an of and to with on near me my latest new top best fresh " +
    "opening openings vacancy vacancies hiring hire career careers recruitment requirement " +
    "post posts apply online today now urgent position positions role roles work opportunity " +
    "opportunities company companies mnc india indian 2024 2025 2026 2027 off campus offcampus " +
    "btech b.tech be b.e mtech m.tech bsc b.sc msc m.sc bca mca bcom b.com mba bba ba degree " +
    "graduates passout passouts batch"
  ).split(" "),
);

/** Each key also finds any of its values. Values are matched as substrings. */
const ALIASES: Record<string, string[]> = {
  bangalore: ["bengaluru", "bangalore"],
  bengaluru: ["bengaluru", "bangalore"],
  blr: ["bengaluru", "bangalore"],
  gurgaon: ["gurugram", "gurgaon"],
  gurugram: ["gurugram", "gurgaon"],
  bombay: ["mumbai"],
  madras: ["chennai"],
  calcutta: ["kolkata"],
  mysore: ["mysuru", "mysore"],
  mysuru: ["mysuru", "mysore"],
  baroda: ["vadodara"],
  vizag: ["visakhapatnam", "vizag"],
  trivandrum: ["thiruvananthapuram", "trivandrum"],
  cochin: ["kochi", "cochin"],
  ncr: ["delhi", "gurugram", "gurgaon", "noida", "ncr"],
  delhi: ["delhi", "gurugram", "gurgaon", "noida", "ncr"],
  wfh: ["remote", "work from home"],
  remote: ["remote", "work from home"],
  home: ["remote", "work from home"],
  hybrid: ["hybrid"],
  sde: ["software", "developer", "sde"],
  swe: ["engineer", "developer"],
  developer: ["developer", "engineer", "programmer"],
  programmer: ["developer", "engineer", "programmer"],
  coder: ["developer", "engineer"],
  software: ["software", "developer", "sde"],
  it: ["software", "engineer", "developer", "technology"],
  ml: ["machine learning", "ml", "ai", "artificial intelligence"],
  ai: ["ai", "artificial intelligence", "machine learning", "genai", "llm"],
  genai: ["genai", "generative", "llm", "ai"],
  ds: ["data scien"],
  da: ["data analy"],
  analytics: ["analy"],
  analyst: ["analy"],
  ba: ["business analy"],
  bi: ["business intelligence", "power bi", "tableau", "bi"],
  qa: ["qa", "quality", "test", "sdet"],
  tester: ["test", "qa", "quality", "sdet"],
  testing: ["test", "qa", "quality", "sdet"],
  frontend: ["frontend", "front end", "front-end", "react", "angular", "javascript"],
  backend: ["backend", "back end", "back-end"],
  fullstack: ["full stack", "fullstack", "full-stack"],
  devops: ["devops", "sre", "site reliability", "platform"],
  cloud: ["cloud", "aws", "azure", "gcp"],
  security: ["security", "cyber", "soc"],
  cyber: ["cyber", "security"],
  ui: ["ui", "ux", "design"],
  ux: ["ux", "ui", "design"],
  designer: ["design"],
  hr: ["hr", "human resource", "people", "talent", "recruit"],
  recruiter: ["recruit", "talent"],
  bpo: ["customer", "support", "voice", "process", "service"],
  kpo: ["analyst", "process", "research"],
  "customer-care": ["customer", "support"],
  accountant: ["account", "finance"],
  accounts: ["account", "finance"],
  ca: ["chartered", "account", "audit", "tax"],
  pm: ["product manager", "project manager", "program manager"],
  mobile: ["mobile", "android", "ios", "flutter", "react native"],
  app: ["mobile", "android", "ios", "app"],
  java: ["java"],
  js: ["javascript", "node", "react"],
  node: ["node"],
  dotnet: [".net", "dotnet", "c#"],
  ".net": [".net", "dotnet", "c#"],
  c: ["c++", "c#", "c"],
  "c++": ["c++"],
  sql: ["sql"],
  mechanical: ["mechanical"],
  electrical: ["electrical", "electronics", "embedded"],
  ece: ["electronics", "embedded", "vlsi", "electrical"],
  eee: ["electrical", "electronics"],
  cse: ["software", "engineer", "developer"],
  civil: ["civil"],
  get: ["graduate engineer", "trainee", "graduate"],
  trainee: ["trainee", "graduate", "apprentice", "fresher"],
};

/** Words that mean "entry level" — matched by the fresher tag the search adds to each job. */
const ENTRY = new Set(["fresher", "freshers", "entry", "entry-level", "graduate", "junior"]);
const INTERN = new Set(["intern", "interns", "internship", "internships", "stipend"]);

const stem = (t: string) =>
  t.length > 4 && t.endsWith("s") && !t.endsWith("ss") ? t.slice(0, -1) : t;

/** One inner array per meaningful word; a job matches a word when any alternative is found. */
export function searchTerms(raw: string): string[][] {
  const text = raw
    .toLowerCase()
    .replace(/work\s*from\s*home/g, " wfh ")
    .replace(/full\s+stack/g, " fullstack ")
    .replace(/front\s+end/g, " frontend ")
    .replace(/back\s+end/g, " backend ")
    .replace(/customer\s+care/g, " customer-care ")
    .replace(/[^a-z0-9+#.\- ]/g, " ");
  const out: string[][] = [];
  for (const word of text.split(/\s+/)) {
    const w = word.replace(/^[.-]+|[.-]+$/g, "");
    if (!w || FILLER.has(w)) continue;
    if (ENTRY.has(w)) out.push(["fresher"]);
    else if (INTERN.has(w)) out.push(["intern"]);
    else if (ALIASES[w]) out.push(ALIASES[w]!);
    else if (ALIASES[stem(w)]) out.push(ALIASES[stem(w)]!);
    else out.push([stem(w)]);
  }
  return out;
}

const escape = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Builds one test per word. Short words ("ai", "qa", "hr") must be whole words,
 * so "ai" doesn't match "Chennai"; longer ones match inside words ("analy" → "analyst").
 */
export function compileTerms(terms: string[][]): RegExp[] {
  return terms.map(
    (alts) =>
      new RegExp(
        alts
          .map((a) =>
            a.length <= 3 && /^[a-z]+$/.test(a) ? `(?:^|[^a-z0-9])${a}(?![a-z0-9])` : escape(a),
          )
          .join("|"),
      ),
  );
}

/** How many of the words this job's text matches. */
export function termHits(haystack: string, tests: RegExp[]): number {
  let n = 0;
  for (const t of tests) if (t.test(haystack)) n++;
  return n;
}
