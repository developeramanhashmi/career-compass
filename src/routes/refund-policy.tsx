import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { BUSINESS } from "@/config/contact";

export const Route = createFileRoute("/refund-policy")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/refund-policy",
      "Refund & Cancellation Policy — JobsScope",
      "When you can cancel a paid JobsScope service, when you get a refund and how long it takes. Job seekers never pay on JobsScope.",
    ),
  component: RefundPolicyPage,
});

const UPDATED = "2027-01-02";

const mail = (
  <a className="font-semibold text-primary" href={`mailto:${BUSINESS.supportEmail}`}>
    {BUSINESS.supportEmail}
  </a>
);

const SECTIONS: LegalSection[] = [
  {
    heading: "Who this policy covers",
    paragraphs: [
      <>
        JobsScope is free for job seekers, so this policy only applies to paid services bought by
        employers and partners, such as Featured Job plans and sponsored channel posts. These
        services are sold by {BUSINESS.legalName}, the business that runs JobsScope.
      </>,
    ],
  },
  {
    heading: "Cancelling before your service starts",
    bullets: [
      "You can cancel any order before it goes live on JobsScope or on our channels.",
      "To cancel, email us with your order ID or payment reference.",
      "If the service has not started, you get a full refund.",
    ],
  },
  {
    heading: "When you get a full refund",
    bullets: [
      "We can't approve your job or post, for example because the apply link isn't an official company page or it breaks our listing rules.",
      "We don't publish your order within 2 working days of payment.",
      "You were charged twice or charged the wrong amount for the same order.",
    ],
  },
  {
    heading: "After your service goes live",
    paragraphs: [
      "Once a Featured Job is pinned or a sponsored post is published, the service has been delivered and it can't be refunded. If your job closes early, tell us and we'll move the remaining featured days to another job from your company at no extra cost.",
    ],
  },
  {
    heading: "How refunds are paid",
    bullets: [
      "Refunds go back to the original payment method (UPI, card, net banking or wallet).",
      "We start approved refunds within 2 working days of approving them.",
      "The money usually reaches your account in 5–7 working days, depending on your bank.",
    ],
  },
  {
    heading: "How to ask for a cancellation or refund",
    paragraphs: [
      <>
        Email {mail} or call {BUSINESS.phone} ({BUSINESS.supportHours}). Include your name, company,
        order ID or payment reference and the reason. We reply within 2 working days.
      </>,
      <>
        See also our{" "}
        <Link to="/service-delivery" className="font-semibold text-primary">
          Service Delivery Policy
        </Link>{" "}
        and{" "}
        <Link to="/terms" className="font-semibold text-primary">
          Terms of Use
        </Link>
        .
      </>,
    ],
  },
];

function RefundPolicyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Refund & Cancellation Policy"
      description="When you can cancel a paid service and how refunds work."
      updated={UPDATED}
      sections={SECTIONS}
    />
  );
}
