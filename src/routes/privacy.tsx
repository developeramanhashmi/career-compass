import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead, type LegalSection } from "@/components/legal/LegalPage";
import { CONTACT } from "@/config/contact";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () =>
    legalHead(
      "/privacy",
      "Privacy Policy — JobsScope",
      "How JobsScope collects, uses and protects information when you search jobs, save jobs, use the resume tools or apply to our programmes.",
    ),
  component: PrivacyPage,
});

const UPDATED = "2027-01-01";

const SECTIONS: LegalSection[] = [
  {
    heading: "Who we are",
    paragraphs: [
      <>
        JobsScope (jobsscope.in) is a free job search website for India, run by DevgronixTech,
        Hyderabad. It lists openings published on companies' official career pages and sends you to
        the employer's own site to apply. For any privacy question, write to{" "}
        <a className="font-semibold text-primary" href={`mailto:${CONTACT.email}`}>
          {CONTACT.email}
        </a>
        .
      </>,
    ],
  },
  {
    heading: "Information you give us",
    bullets: [
      "Account: if you sign up, your email address and password (stored securely by our login provider) so you can save jobs across devices.",
      "Saved jobs: the list of jobs you save, linked to your account.",
      "Campus Ambassador applications: the name, email, WhatsApp number, college and other details you enter in the form.",
      "College requests: the college name, contact person and contact details you submit when asking for a college page or widget.",
      "Emails you send us: your message and email address.",
    ],
  },
  {
    heading: "Information collected automatically",
    bullets: [
      "We run our own simple analytics. It records page views and clicks such as Apply, Save and Share, the page you came from, and a random ID stored in your browser. It does not store your name, email or IP address.",
      "Our hosting provider keeps standard technical logs (such as IP address, browser type and time of request) for security and to keep the site running.",
      "Visits to the admin area and the site owner's own visits are not counted.",
    ],
  },
  {
    heading: "Resume tools",
    paragraphs: [
      "The ATS Resume Checker and Resume Match read your resume inside your own browser. Your resume is not uploaded to or stored on our servers. If you tick “Remember on this device”, the text is kept only in your browser's local storage, and you can remove it at any time with the Forget option or by clearing your browser data.",
    ],
  },
  {
    heading: "Cookies and local storage",
    paragraphs: [
      "We use your browser's local storage (which works like cookies) to keep you signed in, remember saved jobs before you sign in, remember a referral link you arrived from, and count visits without identifying you. You can clear these at any time in your browser settings; some features, such as staying signed in, will then stop working until you sign in again.",
    ],
  },
  {
    heading: "Advertising",
    paragraphs: [
      "JobsScope may show advertising in the future to keep the site free. If we use Google AdSense or similar services, third-party vendors, including Google, may use cookies to show ads based on your earlier visits to this and other websites. Google's use of advertising cookies lets it and its partners show ads based on those visits. You can opt out of personalised advertising in Google's Ads Settings (adssettings.google.com) or at www.aboutads.info. We will update this page before such ads are switched on.",
      "Employers may pay to feature a job. Featured jobs are clearly labelled and still link to the employer's own application page.",
    ],
  },
  {
    heading: "How we use information",
    bullets: [
      "To run the website, show relevant jobs and keep your saved jobs.",
      "To review and contact Campus Ambassador and college applicants.",
      "To understand which pages and features are useful, in total numbers, so we can improve them.",
      "To prevent abuse and keep the site secure.",
      "We do not sell your personal information.",
    ],
  },
  {
    heading: "Who we share it with",
    paragraphs: [
      "We use trusted service providers to host the website, store data and handle sign-in. They process data only to provide those services to us. We may share information if the law requires it. When you click Apply, you leave JobsScope and the employer's own privacy policy applies to anything you submit there.",
    ],
  },
  {
    heading: "How long we keep it",
    paragraphs: [
      "Account data and saved jobs are kept while your account is active. Ambassador and college applications are kept while the programme relationship continues and for a reasonable period afterwards. Analytics events are kept in aggregate form to see trends over time.",
    ],
  },
  {
    heading: "Your choices and rights",
    bullets: [
      "You can ask us to see, correct or delete the personal information we hold about you by emailing us.",
      "You can delete saved jobs yourself and ask us to close your account.",
      "You can clear cookies and local storage in your browser.",
    ],
  },
  {
    heading: "Children",
    paragraphs: [
      "JobsScope is meant for job seekers aged 18 and over. Students under 18 should use the site with a parent or guardian.",
    ],
  },
  {
    heading: "Changes to this policy",
    paragraphs: [
      "If we change how we handle information, we will update this page and the date at the top.",
    ],
  },
];

function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Legal"
      title="Privacy Policy"
      description="What we collect, why, and the choices you have."
      updated={UPDATED}
      intro="We keep data collection small. You can search and read jobs without an account, and your resume never leaves your browser when you use our resume tools."
      sections={SECTIONS}
    />
  );
}
