/**
 * Career guides at /guides/<slug>. Plain, practical advice for students and
 * freshers in India. Static text, so the pages are tiny and open instantly.
 * Keep claims general and true: no made-up statistics or promises.
 */

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Numbered steps */
  steps?: string[];
}

export interface Guide {
  slug: string;
  title: string;
  /** Shown in Google results; keep under ~155 characters */
  description: string;
  /** One short line for cards */
  summary: string;
  category:
    "Resume" | "Job search" | "Internships" | "Safety" | "For colleges" | "Interview" | "Careers";
  updated: string; // YYYY-MM-DD
  readMinutes: number;
  intro: string;
  /** 3-5 short takeaways shown at the top (also good for AI answers) */
  keyPoints: string[];
  sections: GuideSection[];
  faqs: { q: string; a: string }[];
  /** Internal links to job lists */
  related: { label: string; to: string }[];
}

import { MORE_GUIDES } from "./guides-more";

const UPDATED = "2026-12-23";

const BASE_GUIDES: Guide[] = [
  {
    slug: "fresher-resume",
    title: "How to write a fresher resume that gets shortlisted",
    description:
      "A step-by-step guide to writing a one-page fresher resume in India: what to include, how to describe projects and internships, and common mistakes to avoid.",
    summary: "One page, clear sections, projects that show what you can do.",
    category: "Resume",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "As a fresher you don't have years of work to show, so your resume has one job: prove in a few seconds that you have the skills the role asks for. Recruiters often skim a resume very quickly before deciding to read it properly. A short, well-organised page beats a long one every time.",
    keyPoints: [
      "Keep it to one page and save it as a PDF.",
      "Put your strongest section (projects, internship or skills) right after your education.",
      "Describe every project with what you built, the tools you used and the result.",
      "Change the resume slightly for each job so it uses the words in the job description.",
    ],
    sections: [
      {
        heading: "The sections a fresher resume needs",
        steps: [
          "Header: full name, phone, a professional email, city, and links to LinkedIn and GitHub or a portfolio. No photo, date of birth or full address is needed.",
          'Summary (2 lines, optional): the role you want and your two or three strongest skills. Example: "Computer science graduate (2026) looking for a backend developer role. Comfortable with Java, Spring Boot and SQL."',
          "Education: degree, college, year of passing and CGPA or percentage if it is good. Add class 12 and 10 only if you have space.",
          "Skills: group them, e.g. Languages, Frameworks, Tools. List only what you can answer interview questions on.",
          "Projects: two to four projects, newest or most relevant first.",
          "Internships or work experience: even short or unpaid ones count.",
          "Certifications, achievements and activities: hackathons, coding contest ranks, college clubs, volunteering.",
        ],
      },
      {
        heading: "How to describe projects and internships",
        paragraphs: [
          "Each line should start with an action word and say what you did and what changed because of it. Numbers help, but only use numbers you can explain in an interview.",
        ],
        bullets: [
          'Weak: "Worked on a website project."',
          'Better: "Built a college event booking site with React and Firebase; 300+ students registered in the first week."',
          'Weak: "Did an internship in data analysis."',
          'Better: "Cleaned and analysed 2 years of sales data in Python (pandas) and built a Power BI dashboard used in weekly reviews."',
          "Add a GitHub or live link for each project if you have one.",
        ],
      },
      {
        heading: "Match the resume to each job",
        paragraphs: [
          "Read the job description and note the skills and tools it repeats. If you genuinely have them, make sure the same words appear in your skills and project lines. Many companies use software that searches resumes for these words, and a human recruiter looks for them too.",
          "You don't need a new resume for every application. Keep one master version and adjust the summary, skill order and project order for each kind of role.",
        ],
      },
      {
        heading: "Common mistakes to avoid",
        bullets: [
          "Two or more pages for a fresher resume.",
          "Fancy templates with tables, columns, icons or skill bars that software can't read.",
          "Listing skills you can't discuss, like ten programming languages.",
          "Spelling mistakes and an unprofessional email address.",
          'Generic objectives such as "to work in a reputed organisation".',
          'File names like "resume_final_new2.pdf". Use "FirstName-LastName-Resume.pdf".',
        ],
      },
    ],
    faqs: [
      {
        q: "Should a fresher resume be one page?",
        a: "Yes. For a fresher, one page is enough to show education, skills, projects and any internship. Recruiters prefer short resumes they can scan quickly.",
      },
      {
        q: "Should I add a photo to my resume?",
        a: "It is not needed for most private-sector jobs in India and takes space away from your skills and projects. Add one only if the employer asks for it.",
      },
      {
        q: "What if I have no internship?",
        a: "Put projects first. College projects, personal projects, hackathons and freelance or volunteer work all show what you can do.",
      },
    ],
    related: [
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
      { label: "Internships", to: "/jobs/role/internship" },
      { label: "Make your resume ATS-friendly", to: "/guides/ats-friendly-resume" },
    ],
  },
  {
    slug: "ats-friendly-resume",
    title: "How to make your resume ATS-friendly",
    description:
      "What an applicant tracking system (ATS) is, how companies use it, and simple formatting and keyword rules so your resume is read correctly.",
    summary: "Simple layout, standard headings and the right keywords.",
    category: "Resume",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "When you apply on a company's careers page, your resume usually goes into an applicant tracking system (ATS) such as Workday, Greenhouse, Lever or SmartRecruiters. The ATS reads your file, fills in a profile and lets recruiters search and filter candidates. If it can't read your resume properly, a recruiter may never see your best details.",
    keyPoints: [
      "Use a simple one-column layout and standard section headings.",
      "Save as PDF (or Word if the company asks) with real, selectable text.",
      "Use the same skill words the job description uses, only where they are true.",
      "Fill every field in the application form, even if it repeats your resume.",
    ],
    sections: [
      {
        heading: "Formatting rules that work",
        bullets: [
          "One column. Avoid text boxes, tables and side bars for important information.",
          "Standard headings: Summary, Education, Skills, Projects, Experience, Certifications.",
          "Common fonts such as Arial, Calibri or Times New Roman, size 10–12.",
          "No skill bars, star ratings or icons in place of words.",
          "Contact details in the main body, not in the header or footer area of the document.",
          "Export from Word or Google Docs; don't upload a scanned image or a photo of your resume.",
        ],
      },
      {
        heading: "Keywords, the honest way",
        paragraphs: [
          'Recruiters search the ATS for skills such as "Python", "SQL" or "customer support". Read the job description, list the skills it mentions, and make sure the ones you really have appear in your resume in the same form. Write "JavaScript" if the posting says JavaScript, and spell out short forms once: "Machine Learning (ML)".',
          "Don't paste the whole job description or hide keywords in white text. Recruiters read the resume after the search, and stuffing makes it look fake.",
        ],
      },
      {
        heading: "Check your resume before you send it",
        steps: [
          "Open the PDF and press Ctrl+A. If you can select all the text, an ATS can usually read it.",
          "Copy everything and paste into a plain text editor. If the order still makes sense, the layout is safe.",
          "Compare with the job description: are the top five required skills there (if you have them)?",
          "Name the file FirstName-LastName-Resume.pdf.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do Indian companies use ATS software?",
        a: "Many large and mid-size companies do. On JobsScope you can often see it in the apply link, for example myworkdayjobs.com, greenhouse.io, lever.co or smartrecruiters.com.",
      },
      {
        q: "Is a PDF or Word file better for an ATS?",
        a: "Most modern systems read text-based PDFs well. If the application page asks for a .doc or .docx file, send that instead.",
      },
      {
        q: "Can a resume template be ATS-friendly?",
        a: "Yes, if it is a simple single-column template without tables, graphics or text inside images.",
      },
    ],
    related: [
      { label: "Write a fresher resume", to: "/guides/fresher-resume" },
      { label: "Apply on company career pages", to: "/guides/apply-on-company-career-pages" },
      { label: "Search all jobs", to: "/jobs" },
    ],
  },
  {
    slug: "apply-on-company-career-pages",
    title: "Why and how to apply directly on company career pages",
    description:
      "Applying on a company's own careers page means your application reaches the hiring team directly. How to find official openings and apply the right way.",
    summary: "Your application goes straight to the company's hiring system.",
    category: "Job search",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "Most companies publish every opening on their own careers website first. Applying there puts your application straight into the company's hiring system, with the latest version of the job description and no middleman. It is also the safest way to apply, because you know the job is real.",
    keyPoints: [
      "The company's careers page has the most accurate and current version of a job.",
      "Your application reaches the hiring team's own system directly.",
      "Genuine companies don't charge a fee to apply.",
      "Set a routine: check new openings a few times a week and apply early.",
    ],
    sections: [
      {
        heading: "Why the official page is better",
        bullets: [
          "Fresh: when a role closes, it is usually removed from the careers page, so you don't waste time on old posts.",
          "Complete: the full description, location, work mode and requirements are there.",
          "Direct: your profile goes into the company's own applicant system.",
          "Safe: there is no agent asking for money or personal documents up front.",
        ],
      },
      {
        heading: "How to find official openings",
        steps: [
          "Search JobsScope by role, skill or city. Every job links to the employer's own application page.",
          "Open a company page on JobsScope to see all its current openings in one place.",
          "On the company's site, look for links called Careers, Jobs, Join us or Work with us, usually in the footer.",
          "Check the web address: official pages are on the company's domain or a known hiring system such as myworkdayjobs.com, greenhouse.io, lever.co, ashbyhq.com or smartrecruiters.com.",
        ],
      },
      {
        heading: "Applying the right way",
        bullets: [
          "Create one account per hiring system and reuse it; many companies share the same system.",
          "Fill every field even if it repeats your resume; recruiters filter on these fields.",
          "Apply to a few roles that really match you rather than every role at the company.",
          "Keep a simple sheet of where and when you applied, and the job link.",
          "Apply early: many roles receive most applications in the first days after posting.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does JobsScope collect my application?",
        a: "No. JobsScope only helps you find jobs. When you press Apply you go to the company's own page and apply there.",
      },
      {
        q: "How do I know a job on a careers page is still open?",
        a: "If the page loads and has an apply button, it is usually still open. JobsScope also checks listings daily and hides jobs that have been taken down.",
      },
    ],
    related: [
      { label: "Browse companies", to: "/companies" },
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
      { label: "Spot fake job offers", to: "/guides/fake-job-offers" },
    ],
  },
  {
    slug: "internship-india",
    title: "How to get an internship in India as a student",
    description:
      "A practical plan for college students in India to find and land an internship: when to start, where to look, what to prepare and how to apply.",
    summary: "Start early, build two projects, and apply in batches.",
    category: "Internships",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "An internship is often the bridge between college and your first job. Many companies also hire full-time employees from their own interns. You don't need perfect marks to get one; you need a clear target role, proof of a few skills, and steady applications.",
    keyPoints: [
      "Pick one or two target roles, such as web development, data analysis or marketing.",
      "Build two small projects that match those roles.",
      "Prepare a one-page resume and a short message you can adapt.",
      "Apply in batches every week, and follow up politely.",
    ],
    sections: [
      {
        heading: "When to start",
        paragraphs: [
          "Start looking two to four months before you want the internship to begin. Summer internships at larger companies are often filled several months in advance, so second- and third-year students should start early in the academic year.",
        ],
      },
      {
        heading: "A four-week plan",
        steps: [
          "Week 1: choose your target role and list the skills that its job posts repeat.",
          "Week 2: build or finish one project that uses those skills and put it on GitHub or a portfolio.",
          "Week 3: write your resume and LinkedIn profile, and ask a senior or teacher to review them.",
          "Week 4 onwards: apply to 5–10 relevant internships every week and keep a list of where you applied.",
        ],
      },
      {
        heading: "Where to look",
        bullets: [
          "Company careers pages, which you can search together on JobsScope's internships page.",
          "Your college placement cell and training and placement officer.",
          "Seniors and alumni who work at companies you like; ask for advice before asking for a referral.",
          "Hackathons and coding contests, which some companies use to find interns.",
        ],
      },
      {
        heading: "Prepare for the interview",
        bullets: [
          "Be able to explain every line of your resume and every project.",
          "Revise basics of your field: DSA and one language for tech roles, Excel and SQL for analyst roles.",
          "Read about the company and the team before the call.",
          "Keep two or three questions ready to ask at the end.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can first-year students get an internship?",
        a: "Yes, though most company programmes target second-year students and above. First-year students can start with projects, college clubs, open-source work or smaller organisations.",
      },
      {
        q: "Should I pay for an internship?",
        a: 'No. Genuine employers don\'t ask interns to pay a fee to join. Be careful with any "internship" that requires payment for a certificate or training.',
      },
      {
        q: "Are remote internships worth it?",
        a: "Yes, if the company is genuine and you get real work and feedback. Treat it like an office internship: fixed hours, regular updates and clear goals.",
      },
    ],
    related: [
      { label: "Internships", to: "/jobs/role/internship" },
      { label: "Remote jobs", to: "/jobs/in/remote" },
      { label: "Write a fresher resume", to: "/guides/fresher-resume" },
    ],
  },
  {
    slug: "off-campus-placement",
    title: "Off-campus placement guide for freshers",
    description:
      "No campus placement yet? A step-by-step plan for freshers in India to find off-campus jobs, apply directly to companies and prepare for hiring tests.",
    summary: "A weekly routine to find and apply for jobs on your own.",
    category: "Job search",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "Many freshers get their first job off campus. It takes longer than a campus drive, but you can apply to far more companies. What matters is a steady routine: find new openings, apply quickly with a matching resume, and keep practising for tests and interviews.",
    keyPoints: [
      "Apply directly on company career pages, where openings appear first.",
      "Check for new jobs a few times a week and apply within a few days.",
      "Practise aptitude and coding or role-specific tests regularly.",
      "Ask alumni and seniors for referrals after you've found a matching job.",
    ],
    sections: [
      {
        heading: "Set up before you start applying",
        steps: [
          "Choose two or three role titles you will target, such as Software Engineer, Data Analyst or Business Analyst.",
          "Make one master resume and a short version of your summary for messages.",
          "Update LinkedIn with the same skills and projects.",
          "Make a sheet with columns: company, role, link, date applied, status.",
        ],
      },
      {
        heading: "A weekly routine that works",
        bullets: [
          "Two or three times a week: check new fresher jobs and save the ones that fit.",
          "Apply within a few days of a job being posted, with the resume adjusted to that job.",
          "Every day: 45–60 minutes of aptitude, coding or role-specific practice.",
          "Once a week: message two or three alumni at companies you have applied to.",
          "Follow JobsScope on WhatsApp or Telegram to see new jobs without searching.",
        ],
      },
      {
        heading: "Hiring tests and interviews",
        paragraphs: [
          "Large companies often start with an online test: aptitude, logical reasoning, English and, for tech roles, coding questions. Mid-size companies and start-ups more often go straight to a technical or case interview, sometimes with a take-home task.",
          "Practise with a timer, review your mistakes, and prepare a two-minute introduction that covers your education, best project and the role you want.",
        ],
      },
      {
        heading: "Stay safe",
        bullets: [
          "Never pay a fee for a job, test, training or offer letter.",
          "Check that the job is on the company's own careers page.",
          "Be careful with offers made without any interview.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is off-campus hiring harder than campus placement?",
        a: "It needs more effort because you find and apply to jobs yourself, but you are not limited to companies that visit your college, so you can reach many more employers.",
      },
      {
        q: "How many jobs should I apply to each week?",
        a: "Quality matters more than numbers. Many freshers find 10–20 well-matched applications a week with a tailored resume works better than hundreds of quick ones.",
      },
      {
        q: "Do referrals help?",
        a: "A referral can help your application get noticed, but you still need to match the role. Ask for one after you have found a specific job that fits you.",
      },
    ],
    related: [
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
      { label: "Software engineer jobs", to: "/jobs/role/software-engineer" },
      { label: "Data analyst jobs", to: "/jobs/role/data-analyst" },
    ],
  },
  {
    slug: "fake-job-offers",
    title: "How to spot fake job offers and job scams",
    description:
      "Warning signs of fake job offers in India, such as registration fees, offers without interviews and unofficial emails, and how to check if a job is real.",
    summary: "If someone asks you to pay for a job, it's a scam.",
    category: "Safety",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "Job scams target students and freshers because they are eager to start working. Scammers copy the names and logos of well-known companies, promise easy jobs with high pay, and then ask for money or personal documents. A few simple checks protect you.",
    keyPoints: [
      "Genuine employers never charge fees for applying, training, tests or offer letters.",
      "Real offers come after real interviews.",
      "Check the job on the company's own careers page.",
      "Official emails come from the company's domain, not a free email address.",
    ],
    sections: [
      {
        heading: "Warning signs",
        bullets: [
          'You are asked to pay a registration, training, security deposit, laptop or "document verification" fee.',
          "You get an offer without any interview, or after a short chat on WhatsApp or Telegram.",
          "The salary is much higher than similar roles, for very little work.",
          "Emails come from Gmail, Yahoo or similar addresses instead of the company's domain.",
          'You are pushed to decide immediately ("only 2 seats left, pay today").',
          "You are asked for bank passwords, OTPs or your Aadhaar and PAN before any interview.",
          '"Work from home" tasks such as liking videos or rating products for money, which later ask you to deposit money.',
        ],
      },
      {
        heading: "How to check if a job is real",
        steps: [
          "Find the same job on the company's official careers page. JobsScope links every job to that page.",
          "Check the email domain and the website address carefully for small spelling changes.",
          'Search the company name with words like "fraud" or "scam" and read recent experiences.',
          "Ask the recruiter for the job link on the company site and an official email.",
          "If anything feels wrong, don't pay and don't share documents.",
        ],
      },
      {
        heading: "If you've been targeted",
        bullets: [
          "Stop replying and don't send any more money or documents.",
          "If you shared bank details or paid money, contact your bank immediately.",
          "In India you can report cyber fraud on the national helpline 1930 or at cybercrime.gov.in.",
          "Warn your friends and college groups so others don't fall for the same message.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do real companies ask for money for a job?",
        a: "No. Genuine employers don't charge candidates for applying, interviews, training or offer letters. Any request for payment is a strong sign of a scam.",
      },
      {
        q: "Are jobs on JobsScope verified?",
        a: "JobsScope lists jobs from company career pages and links you to the employer's own page to apply. Always apply there and never pay anyone for a job.",
      },
      {
        q: "Where can I report a job scam in India?",
        a: "Call the national cyber crime helpline 1930 or file a complaint at cybercrime.gov.in.",
      },
    ],
    related: [
      { label: "Apply on company career pages", to: "/guides/apply-on-company-career-pages" },
      { label: "Browse companies", to: "/companies" },
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
    ],
  },
  {
    slug: "campus-ambassador-program-india",
    title: "Campus ambassador programs in India: what they are and how to get selected",
    description:
      "What a campus ambassador does, what you can gain, how to spot fake programs and how to get selected. A practical guide for college students in India.",
    summary: "What the role really involves, and how to make it count on your resume.",
    category: "Internships",
    updated: "2026-12-31",
    readMinutes: 5,
    intro:
      "Campus ambassador programs are one of the easiest ways for college students to get real marketing experience without leaving campus. Many companies, apps and startups in India run them. This guide explains what the role usually involves, what you can realistically gain, how to avoid programs that ask you for money and how to stand out when you apply.",
    keyPoints: [
      "A campus ambassador promotes a company or product in their college, mostly from a phone.",
      "Most programs are part-time and remote; rewards are usually certificates, recommendations and performance prizes, not a fixed salary.",
      "A genuine program never asks you to pay a fee to join.",
      "Track your own numbers so you can show real results on your resume and in interviews.",
    ],
    sections: [
      {
        heading: "What does a campus ambassador do?",
        bullets: [
          "Shares the company's posts, links or offers in class, club and hostel groups.",
          "Talks to the placement cell, student clubs and seniors about the product.",
          "Puts up posters or QR codes on notice boards where allowed.",
          "Collects feedback from students and passes it back to the company.",
          "Reports what worked: how many people visited, signed up or applied.",
        ],
      },
      {
        heading: "What you can gain",
        bullets: [
          "Practical digital marketing and communication experience while you study.",
          "A certificate and, in good programs, a LinkedIn recommendation from the team.",
          "Performance rewards such as vouchers, goodies or cash prizes for top ambassadors.",
          "A network of students from other colleges and contacts inside the company.",
          'A concrete resume point with numbers, for example: "Brought 300+ students to a job portal in 2 months".',
        ],
      },
      {
        heading: "How to check that a program is genuine",
        bullets: [
          "There is no registration, training or kit fee. If someone asks you to pay, walk away.",
          "The company has a real website and product you can use yourself.",
          "Rewards and rules are written down clearly before you start.",
          "You are not asked to share other students' personal data without their consent.",
          "Read our guide on fake job offers for more warning signs.",
        ],
      },
      {
        heading: "How to get selected",
        steps: [
          "Use the product yourself first, so you can explain it honestly.",
          "In the application, mention the groups you can reach: class, branch, clubs, hostel, placement updates.",
          "Add a short plan: what you will share in the first two weeks and where.",
          "Keep your LinkedIn profile updated with your college, course and year.",
          "Once selected, post regularly instead of all at once, and check your numbers every week.",
        ],
      },
      {
        heading: "Making it count on your resume",
        paragraphs: [
          "Write it under Experience or Positions of Responsibility. Lead with results, not duties: how many people you reached, how many signed up and which idea worked best. Keep screenshots of your dashboard so you can back the numbers up in interviews.",
          "JobsScope runs a free, remote campus ambassador program where you share real fresher jobs and internships with your college and see your own visitor count live.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is a campus ambassador program an internship?",
        a: "Many companies call it a campus ambassador internship. It is usually part-time and remote, and is paid through rewards or incentives rather than a fixed stipend. Check the terms of each program.",
      },
      {
        q: "Can first-year students become campus ambassadors?",
        a: "Yes, most programs, including JobsScope's, accept students from any year and any course.",
      },
      {
        q: "How much time does it take?",
        a: "Usually a few hours a week. Regular short posts work better than one big push.",
      },
    ],
    related: [
      { label: "Apply as a JobsScope Campus Ambassador", to: "/campus-ambassador" },
      { label: "Internships in India", to: "/jobs/role/internship" },
      { label: "Spot fake job offers", to: "/guides/fake-job-offers" },
    ],
  },
  {
    slug: "college-website-jobs-section",
    title: "How to add a free live jobs section to your college website",
    description:
      "A simple guide for placement cells and college website admins in India: add an auto-updating fresher jobs and internships box to WordPress, Wix, Google Sites or HTML.",
    summary: "One embed, daily fresh jobs for your students, nothing to maintain.",
    category: "For colleges",
    updated: "2026-12-29",
    readMinutes: 4,
    intro:
      "Many college placement pages list a few old openings that nobody has time to update. A live jobs box fixes that: it shows current fresher jobs and internships from company career pages and refreshes itself every day. This guide explains how to add one to your college or placement cell website for free.",
    keyPoints: [
      "Ask for the free JobsScope widget from the For colleges page.",
      "You get one line of code; paste it into an HTML or embed block.",
      "It works on WordPress, Google Sites, Wix, Squarespace and plain HTML.",
      "Jobs update daily on their own and students apply on the company's own site.",
    ],
    sections: [
      {
        heading: "Why a live jobs box helps your students",
        bullets: [
          "Students see current openings instead of last year's notices.",
          "Every job links to the employer's official careers page, so there are no fees or middlemen.",
          "The placement team doesn't have to collect and post jobs by hand.",
          "It complements campus drives: off-campus roles are visible all year.",
        ],
      },
      {
        heading: "Step 1: Request the widget",
        steps: [
          "Open jobsscope.in/for-colleges and fill in the short form: college name, city and a contact.",
          "We set up a free page for your college with jobs for freshers in your city and across India.",
          "You receive the widget code on email or WhatsApp, usually within a day.",
        ],
      },
      {
        heading: "Step 2: Paste the code into your website",
        bullets: [
          'WordPress: edit the Placements page, add a "Custom HTML" block and paste the code.',
          'Google Sites: Insert → Embed → "Embed code", paste the code and resize the box.',
          'Wix: Add → Embed code → "Embed HTML", paste the code and set the height.',
          "Plain HTML: paste the code where you want the jobs to appear and upload the page.",
        ],
      },
      {
        heading: "Step 3: Tell your students",
        bullets: [
          "Share the placement page link in class and placement WhatsApp groups.",
          "Add it to the college newsletter or notice board with a QR code.",
          "Ask a student volunteer or campus ambassador to share new roles every week.",
        ],
      },
    ],
    faqs: [
      {
        q: "Does the jobs widget cost anything?",
        a: "No. It is free for colleges and students, and there are no ads inside it.",
      },
      {
        q: "Will it slow down our college website?",
        a: "No. It is a small HTML page without JavaScript that loads only when a visitor scrolls to it.",
      },
      {
        q: "Can we choose which jobs appear?",
        a: "You can choose fresher jobs, internships, remote and hybrid roles, or all latest jobs, and a light or dark style.",
      },
    ],
    related: [
      { label: "Get the free widget", to: "/for-colleges" },
      { label: "College pages", to: "/colleges" },
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
    ],
  },
];

export const GUIDES: Guide[] = [...BASE_GUIDES, ...MORE_GUIDES];

export const findGuide = (slug: string) => GUIDES.find((g) => g.slug === slug.toLowerCase());
