import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { BUSINESS, CONTACT } from "@/config/contact";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/terms",
      "Terms of Use — JobsScope",
      "The rules for using JobsScope, a free job search website for India that links to jobs on companies' official career pages.",
    ),
  component: TermsPage,
});

const UPDATED = "2027-01-02";

const SECTIONS: LegalSection[] = [
  {
    heading: "Who runs JobsScope",
    paragraphs: [
      <>
        JobsScope is a product of {BUSINESS.legalName}, {BUSINESS.address}. In these terms,
        &ldquo;we&rdquo; and &ldquo;us&rdquo; mean {BUSINESS.legalName}.
      </>,
    ],
  },
  {
    heading: "Using JobsScope",
    paragraphs: [
      "By using jobsscope.in you agree to these terms. JobsScope is free for job seekers. You may browse, search and save jobs and use our free tools for your own job search.",
    ],
  },
  {
    heading: "What JobsScope is, and is not",
    bullets: [
      "JobsScope lists job openings published on companies' official career pages and links to them.",
      "We are not the employer and not a recruitment or placement agency. We do not take part in hiring decisions.",
      "Applications are made on the employer's own website, under the employer's terms.",
      "We never charge job seekers, and we never ask for money in exchange for a job.",
    ],
  },
  {
    heading: "Accuracy of listings",
    paragraphs: [
      "Job details are collected automatically and checked on a schedule, but employers can change or close a role at any time. Always confirm the details, eligibility and deadline on the employer's page before applying. If you spot a mistake, email us and we will review it.",
    ],
  },
  {
    heading: "Your account",
    bullets: [
      "Keep your password safe; you are responsible for activity on your account.",
      "Give true information in any form you submit, including Campus Ambassador and college requests.",
      "We may suspend accounts that misuse the site.",
    ],
  },
  {
    heading: "Acceptable use",
    bullets: [
      "Do not copy large parts of the site automatically or overload it with requests.",
      "Do not try to break security, access other people's data or the admin area.",
      "Do not use the site to send spam or to defraud job seekers.",
      "Do not misuse referral links, for example with fake visits or clicks.",
    ],
  },
  {
    heading: "Programmes and paid listings",
    paragraphs: [
      "Campus Ambassador rewards, featured job listings and other programmes follow the rules shown on their own pages at the time you join or pay. We may change or end a programme with notice on that page; rewards already earned under the earlier rules will be honoured.",
      <>
        Paid services are only for employers and partners, are priced in Indian rupees and are paid
        online through our payment partner. Payments are received by {BUSINESS.legalName}. Refunds
        and cancellations follow our{" "}
        <Link to="/refund-policy" className="font-semibold text-primary">
          Refund &amp; Cancellation Policy
        </Link>
        , and delivery times are in our{" "}
        <Link to="/service-delivery" className="font-semibold text-primary">
          Service Delivery Policy
        </Link>
        .
      </>,
    ],
  },
  {
    heading: "Content and trademarks",
    paragraphs: [
      "Company names and logos belong to their owners and are shown only to identify the employer. Our own guides, tools and design belong to JobsScope.",
    ],
  },
  {
    heading: "Limitation of liability",
    paragraphs: [
      "JobsScope is provided “as is”. We do our best to keep it accurate and available, but we are not responsible for hiring decisions, for content on employers' websites, or for losses arising from using the site, to the extent the law allows.",
    ],
  },
  {
    heading: "Governing law and contact",
    paragraphs: [
      <>
        These terms are governed by the laws of India, and courts in Hyderabad, Telangana have
        jurisdiction. Questions? Email{" "}
        <a className="font-semibold text-primary" href={`mailto:${CONTACT.email}`}>
          {CONTACT.email}
        </a>
        . For payments, email{" "}
        <a className="font-semibold text-primary" href={`mailto:${BUSINESS.supportEmail}`}>
          {BUSINESS.supportEmail}
        </a>{" "}
        or call {BUSINESS.phone}.
      </>,
    ],
  },
];

function TermsPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Terms of Use"
      description="Simple rules for using JobsScope."
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
