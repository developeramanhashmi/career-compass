import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/contact";

export const Route = createFileRoute("/service-delivery")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/service-delivery",
      "Service Delivery Policy — JobsScope",
      "How and when paid JobsScope services, like Featured Jobs and sponsored posts, are delivered. All services are online; nothing is shipped.",
    ),
  component: ServiceDeliveryPage,
});

const UPDATED = "2027-01-02";

const SECTIONS: LegalSection[] = [
  {
    heading: "Online services only",
    paragraphs: [
      "Everything we sell is delivered online on jobsscope.in and on the JobsScope WhatsApp and Telegram channels. We don't ship any physical product, so there are no shipping charges.",
    ],
  },
  {
    heading: "Delivery times",
    bullets: [
      "Featured Job: pinned at the top of JobsScope within 1 working day after payment and a check of your job link.",
      "Sponsored channel post: published within 2 working days, or on the date we agree with you.",
      "If we need more details from you, delivery starts once we receive them.",
    ],
  },
  {
    heading: "How you'll know it's live",
    paragraphs: [
      "We email you a confirmation with the link to your live job or post. A featured job stays featured for the number of days in your plan, counted from the day it goes live.",
    ],
  },
  {
    heading: "If we can't deliver",
    paragraphs: [
      <>
        If we can't publish your order, or we miss the delivery time, you get a full refund under
        our{" "}
        <Link to="/refund-policy" className="font-semibold text-primary">
          Refund &amp; Cancellation Policy
        </Link>
        .
      </>,
    ],
  },
  {
    heading: "Contact",
    paragraphs: [
      <>
        {BUSINESS.legalName}, {BUSINESS.address}. Email{" "}
        <a className="font-semibold text-primary" href={`mailto:${BUSINESS.supportEmail}`}>
          {BUSINESS.supportEmail}
        </a>{" "}
        or call {BUSINESS.phone}.
      </>,
    ],
  },
];

function ServiceDeliveryPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Service Delivery Policy"
      description="How and when paid services are delivered."
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
