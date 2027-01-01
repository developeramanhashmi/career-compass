import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { CONTACT } from "@/config/contact";

export const Route = createFileRoute("/disclaimer")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/disclaimer",
      "Disclaimer — JobsScope",
      "JobsScope is not an employer or recruitment agency. Read how listings are collected and why you should always confirm details on the employer's site.",
    ),
  component: DisclaimerPage,
});

const SECTIONS: LegalSection[] = [
  {
    heading: "Not an employer or agency",
    paragraphs: [
      "JobsScope is an independent job search website. We are not the employer for any job shown, not a recruitment or placement agency, and not affiliated with the companies listed unless a page clearly says so.",
    ],
  },
  {
    heading: "Where the jobs come from",
    paragraphs: [
      "Listings are collected from companies' official career pages and public hiring systems, then organised by role, city and experience. Roles without a deadline are removed after about 30 days, and roles the employer removes are closed.",
    ],
  },
  {
    heading: "Check before you apply",
    bullets: [
      "Confirm the job details, eligibility and deadline on the employer's own page.",
      "No genuine employer asks for money for a job, training, equipment or an offer letter.",
      "Never share OTPs, bank passwords or card details with anyone claiming to hire you.",
      <>
        If someone uses the JobsScope name to ask for money, report it to{" "}
        <a className="font-semibold text-primary" href={`mailto:${CONTACT.email}`}>
          {CONTACT.email}
        </a>{" "}
        and to the national cyber crime portal (cybercrime.gov.in).
      </>,
    ],
  },
  {
    heading: "Guides and tools",
    paragraphs: [
      "Our career guides and resume tools give general advice. They cannot guarantee a shortlist, interview or job offer.",
    ],
  },
  {
    heading: "External links",
    paragraphs: [
      "Links to other websites are provided for convenience. We don't control those sites and aren't responsible for their content or privacy practices.",
    ],
  },
];

function DisclaimerPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Disclaimer"
      description="What JobsScope is, where jobs come from, and how to stay safe."
      updated="2027-01-01"
      sections={SECTIONS}
    />
  );
}
