import type { Guide } from "./guides";

/**
 * More career guides (added January 2027). Original, practical advice for
 * students and freshers in India. Keep claims general and true.
 */

const UPDATED = "2027-01-01";

export const MORE_GUIDES: Guide[] = [
  {
    slug: "hr-interview-questions-freshers",
    title: "15 common HR interview questions for freshers (and how to answer them)",
    description:
      "The HR interview questions freshers in India hear most often, what the interviewer is really checking, and simple ways to answer each one honestly.",
    summary: "What HR is really checking, with sample answers you can adapt.",
    category: "Interview",
    updated: UPDATED,
    readMinutes: 8,
    intro:
      "The HR round is usually not about technical knowledge. The interviewer wants to know whether you communicate clearly, whether you understand the job, and whether you are likely to stay and grow. Most questions repeat from company to company, so a little preparation goes a long way.",
    keyPoints: [
      "Every HR question checks one of three things: communication, attitude or fit with the role.",
      "Prepare short, true stories from college, projects or internships that you can reuse.",
      "Keep answers to about one minute and end on something related to the job.",
      "Never speak badly about a college, teacher or earlier employer.",
    ],
    sections: [
      {
        heading: "Questions about you",
        bullets: [
          "Tell me about yourself: give a 60-second summary of your education, one or two strong skills with proof, and why you applied for this role. See our separate guide on this question.",
          "What are your strengths? Pick one or two that matter for the job and back each with a short example, such as finishing a project before the deadline.",
          'What is your weakness? Choose a real but small weakness and say what you are doing about it. Example: "I used to hesitate to speak in groups, so I joined the college debate club and now present in every team review."',
          "Where do you see yourself in five years? Talk about growing skills and responsibility in this field, not about leaving for higher studies or another career.",
          "What are your hobbies? Be honest and ready for one follow-up question about them.",
        ],
      },
      {
        heading: "Questions about the company and role",
        bullets: [
          "Why do you want to join our company? Mention something specific you read on their website or careers page: a product, a value, or the kind of work the team does.",
          "What do you know about us? Learn what the company sells, who its customers are and where it works. Ten minutes on the official website is enough.",
          "Why should we hire you? Connect two or three of your skills directly to points in the job description.",
          "Are you willing to relocate or work in shifts? Answer truthfully. If you have a limit, say it politely now rather than after the offer.",
        ],
      },
      {
        heading: "Tricky questions",
        bullets: [
          "Why are your marks low in one semester? Give the real reason briefly and show what improved afterwards.",
          "Do you have other offers? You can say you are interviewing elsewhere without naming companies or inventing offers.",
          "What salary do you expect? For freshers, it is fine to say you expect the standard range the company offers for this role, and ask what that range is.",
          "Tell me about a time you failed: choose a real situation, spend little time on the failure and most time on what you learned.",
          "Do you have any questions for us? Always ask one or two, for example about training for new joiners or what a normal day in the role looks like.",
        ],
      },
      {
        heading: "How to practise",
        steps: [
          "Write bullet notes (not full scripts) for each question above.",
          "Record yourself answering on your phone and listen back once.",
          "Practise with a friend who interrupts you with follow-up questions.",
          "On the day, arrive or log in early, keep your resume open and take a breath before answering.",
        ],
      },
    ],
    faqs: [
      {
        q: "Should I memorise answers for the HR interview?",
        a: "No. Memorised answers sound stiff and fall apart on a follow-up question. Remember the key points and the example you want to use, and say it in your own words.",
      },
      {
        q: "Can I answer HR questions in Hindi?",
        a: "Use the language the interviewer uses. Many roles expect basic English, so practise your main answers in simple English even if you are more comfortable in Hindi.",
      },
      {
        q: "How long should each answer be?",
        a: "About 30 to 90 seconds. Long enough to give one example, short enough that the interviewer can ask a follow-up.",
      },
    ],
    related: [
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
      { label: "Answer 'Tell me about yourself'", to: "/guides/tell-me-about-yourself" },
      { label: "Graduate trainee jobs", to: "/jobs/role/graduate-trainee" },
    ],
  },
  {
    slug: "tell-me-about-yourself",
    title: "How to answer “Tell me about yourself” as a fresher",
    description:
      "A simple three-part structure for answering 'Tell me about yourself' in a fresher interview, with examples for IT and non-IT roles and mistakes to avoid.",
    summary: "Present, proof, purpose: a one-minute answer that sets up the interview.",
    category: "Interview",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "This is usually the first question, and your answer decides what the interviewer asks next. It is not an invitation to tell your life story. Think of it as a one-minute trailer that shows you fit this particular job.",
    keyPoints: [
      "Use three parts: who you are now, proof of your skills, and why this role.",
      "Keep it between 45 and 90 seconds.",
      "Mention things you are happy to be questioned on.",
      "Skip family details, marks from class 10 and your hometown unless they matter for the role.",
    ],
    sections: [
      {
        heading: "The three-part structure",
        steps: [
          "Present: your degree, college and year, plus the area you want to work in.",
          "Proof: one or two things you did that show the skills the job needs, such as a project, internship, competition or responsibility.",
          "Purpose: why you applied for this role at this company, in one sentence.",
        ],
      },
      {
        heading: "Example for a software role",
        paragraphs: [
          '"I\'m a final-year B.Tech computer science student at XYZ College, and I enjoy backend development. In my internship at a small startup I built REST APIs in Node.js that the mobile app still uses, and for my final-year project I made an attendance system with face recognition that our department now tests. I applied here because your team builds large-scale payment systems, and I want to learn how to design backends that handle real traffic."',
        ],
      },
      {
        heading: "Example for a non-IT role",
        paragraphs: [
          '"I recently finished my BBA from ABC University with a focus on marketing. I managed social media for our college fest, where we grew the Instagram page and handled sponsor posts, and I did a two-month internship doing lead calling for an education company. I\'m applying for this sales associate role because I like talking to customers and I want to build a career in B2B sales."',
        ],
      },
      {
        heading: "Mistakes to avoid",
        bullets: [
          "Reading out your resume line by line.",
          "Starting with your father's job or where you grew up.",
          "Using words like hard-working or passionate without an example.",
          "Mentioning plans to leave soon for higher studies or government exams.",
          "Going past two minutes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Should I mention my CGPA?",
        a: "Mention it if it is good and relevant. If it is average, focus on projects and skills instead; the interviewer can see it on your resume anyway.",
      },
      {
        q: "Is it okay to prepare the same answer for every company?",
        a: "Keep the first two parts the same and change the last sentence for each company and role.",
      },
    ],
    related: [
      { label: "HR interview questions", to: "/guides/hr-interview-questions-freshers" },
      { label: "Write a fresher resume", to: "/guides/fresher-resume" },
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
    ],
  },
  {
    slug: "linkedin-profile-for-students",
    title: "LinkedIn profile tips for students and freshers in India",
    description:
      "How students and freshers can set up a LinkedIn profile that recruiters find: headline, photo, about section, projects, skills and a simple posting routine.",
    summary: "A headline, an About section and projects that recruiters can find.",
    category: "Job search",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "Recruiters search LinkedIn with keywords such as the role, skills and city. A complete profile with the right words makes you easier to find and gives a good first impression when someone checks you before an interview.",
    keyPoints: [
      "Your headline should say the role you want and two or three skills, not just “Student”.",
      "Use a clear, friendly photo with your face visible.",
      "Add projects with links, because they show more than a list of skills.",
      "Keep your LinkedIn and resume consistent: same dates, same titles.",
    ],
    sections: [
      {
        heading: "The sections that matter most",
        bullets: [
          'Headline: "Final-year B.Com | Excel, Tally, GST basics | Looking for accounts roles in Pune" is much stronger than "Student at XYZ College".',
          "Photo and banner: a simple photo in good light. A plain banner is fine.",
          "About: four to six short lines on what you are studying, what you are good at, what you have built and what role you want.",
          "Experience: internships, part-time work, freelancing and college roles such as club lead or fest coordinator.",
          "Projects: title, one-line description, tools used and a link to GitHub, a portfolio or a Google Drive folder.",
          "Skills: add around ten skills that appear in the jobs you want, and put the most important ones at the top.",
          "Open to work: turn it on and choose the job titles and cities you want. You can show it only to recruiters.",
        ],
      },
      {
        heading: "Build your network the right way",
        bullets: [
          "Connect with classmates, seniors, teachers and people you meet at events first.",
          "When you connect with someone new, add a short note saying why.",
          "Follow the companies you want to join so you see their posts about openings.",
          "Avoid asking strangers for a referral in the first message. Ask a specific question about their work instead.",
        ],
      },
      {
        heading: "A simple posting routine",
        paragraphs: [
          "You don't need to post every day. One post every week or two is enough: something you learned, a project update, a certificate with what you actually learned from it, or a short summary of an event. Real and specific posts work better than motivational quotes.",
        ],
      },
    ],
    faqs: [
      {
        q: "Do recruiters really hire freshers from LinkedIn?",
        a: "Many recruiters use LinkedIn search to find candidates, and hiring teams often check a candidate's profile before an interview. A complete profile helps in both cases, though most fresher jobs still need a formal application on the company's site.",
      },
      {
        q: "Should I add my school marks to LinkedIn?",
        a: "It is optional. Your college degree matters more. Add class 10 and 12 only if you have space and the marks are good.",
      },
    ],
    related: [
      { label: "Apply on company career pages", to: "/guides/apply-on-company-career-pages" },
      { label: "Internships", to: "/jobs/role/internship" },
      { label: "Free resume checker", to: "/tools/resume-checker" },
    ],
  },
  {
    slug: "job-application-email",
    title: "How to write a job application email and short cover letter",
    description:
      "Subject lines, templates and tips for writing a job application email or short cover letter as a fresher in India, with an example you can adapt.",
    summary: "A clear subject line, three short paragraphs and the right attachment.",
    category: "Job search",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "Some employers, especially smaller companies and startups, ask you to apply by email or to add a short cover letter. A clear, polite email that is easy to read in a few seconds can make the difference between being opened and being skipped.",
    keyPoints: [
      "Put the role name and your name in the subject line.",
      "Keep the email to three short paragraphs.",
      "Attach your resume as a PDF with a clear file name.",
      "Send from a professional email address.",
    ],
    sections: [
      {
        heading: "Subject line",
        bullets: [
          "Application for Data Analyst Intern – Priya Sharma",
          "Application: Sales Executive (Job ID 4521) – Rahul Verma",
          "If the job post gives a reference number, include it.",
        ],
      },
      {
        heading: "A template you can adapt",
        paragraphs: [
          "Dear Hiring Team, I am applying for the Data Analyst Intern role listed on your careers page. I am a final-year B.Sc Statistics student at XYZ College.",
          "In my college project I analysed two years of sales data in Python and built a dashboard in Power BI that highlighted the slowest-selling products. I am comfortable with Excel, SQL and basic statistics, which match the skills in your job description.",
          "I have attached my resume. I would be glad to discuss how I can help your team. Thank you for your time. Regards, Priya Sharma, +91 XXXXX XXXXX, LinkedIn link.",
        ],
      },
      {
        heading: "Common mistakes",
        bullets: [
          "Sending the same email to many companies with everyone in the To field. Send each one separately.",
          "An empty email body with only the attachment.",
          "Attaching a Word file, photos of documents or several separate files.",
          "Writing in SMS language or all capital letters.",
          "Following up every day. Wait about a week before one polite follow-up.",
        ],
      },
    ],
    faqs: [
      {
        q: "Is a cover letter necessary for freshers?",
        a: "Only when the employer asks for one or gives a space for it. When they do, a short and specific letter is better than a long general one.",
      },
      {
        q: "Should I apply by email if the company has an online form?",
        a: "No. Use the method the company asks for. On JobsScope, the Apply button takes you to the company's own application page.",
      },
    ],
    related: [
      { label: "Apply on company career pages", to: "/guides/apply-on-company-career-pages" },
      { label: "Write a fresher resume", to: "/guides/fresher-resume" },
      { label: "Browse latest jobs", to: "/jobs" },
    ],
  },
  {
    slug: "ctc-vs-in-hand-salary",
    title: "CTC vs in-hand salary: how to read your first offer letter",
    description:
      "What CTC, gross salary and in-hand salary mean in an Indian offer letter, which parts get deducted, and what questions to ask before you accept.",
    summary: "Why the CTC number is not what reaches your bank account.",
    category: "Careers",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "Many freshers are surprised when their first salary credit is smaller than they expected from the CTC in their offer letter. CTC is the total amount a company spends on you in a year, and only part of it is paid to you every month.",
    keyPoints: [
      "CTC (cost to company) is the yearly total, including parts you don't get monthly.",
      "In-hand salary is what reaches your bank after deductions.",
      "Provident fund, professional tax and income tax are the common deductions.",
      "Bonuses and variable pay in the CTC may depend on performance.",
    ],
    sections: [
      {
        heading: "The terms in an offer letter",
        bullets: [
          "Basic salary: the fixed core of your pay. Many other parts are calculated from it.",
          "Allowances: house rent allowance (HRA), special allowance and others.",
          "Employer PF contribution: money the company puts into your provident fund. It is part of CTC but you don't receive it monthly.",
          "Gratuity: a long-service benefit usually paid only after several years with the same employer.",
          "Variable pay or performance bonus: paid only if targets are met, often once or twice a year.",
          "Joining bonus: a one-time amount. Check whether you must return it if you leave early.",
          "Insurance and other benefits: sometimes shown as part of CTC.",
        ],
      },
      {
        heading: "What is deducted every month",
        bullets: [
          "Your own provident fund contribution, usually calculated on your basic salary.",
          "Professional tax in states that charge it; the amount is small.",
          "Income tax (TDS) if your taxable income is above the limit under your chosen tax regime.",
        ],
      },
      {
        heading: "Questions to ask before accepting",
        steps: [
          "What will my approximate monthly in-hand salary be?",
          "How much of the CTC is variable, and how is it decided?",
          "Is there a training period, bond or notice period? What happens if I leave early?",
          "When does the joining bonus get paid, and are there conditions?",
          "Which benefits, such as health insurance, are included?",
        ],
      },
    ],
    faqs: [
      {
        q: "Why is my in-hand salary much lower than CTC divided by 12?",
        a: "Because CTC includes the employer's PF contribution, gratuity, variable pay and sometimes insurance, and your own PF, professional tax and any income tax are deducted from the monthly pay.",
      },
      {
        q: "Is a service bond legal?",
        a: "Bonds are common for some fresher training programmes. Read the terms carefully, ask what amount you would owe and when, and get answers in writing before you sign.",
      },
      {
        q: "Should a company ask me to pay a fee after the offer?",
        a: "No genuine employer asks for payment for a job, training kit or offer letter. Read our guide on spotting fake job offers.",
      },
    ],
    related: [
      { label: "Spot fake job offers", to: "/guides/fake-job-offers" },
      { label: "Graduate trainee jobs", to: "/jobs/role/graduate-trainee" },
      { label: "Finance jobs", to: "/jobs/role/finance" },
    ],
  },
  {
    slug: "data-analyst-fresher-roadmap",
    title: "How to get a data analyst job as a fresher: skills and projects",
    description:
      "A practical roadmap for freshers in India who want a data analyst job: the skills to learn in order, portfolio projects that impress, and how to apply.",
    summary: "Excel, SQL, one visual tool and three real projects.",
    category: "Careers",
    updated: UPDATED,
    readMinutes: 7,
    intro:
      "Data analyst roles are open to graduates from many backgrounds, not only engineering. What matters most is being able to take messy data, answer a business question with it and explain the answer clearly. You can show all of that with a few good projects.",
    keyPoints: [
      "Learn Excel, then SQL, then one dashboard tool such as Power BI or Tableau.",
      "Python is useful but not always required for entry-level analyst roles.",
      "Build projects that answer a business question, not only show charts.",
      "Apply for titles like Data Analyst, MIS Executive, Business Analyst and Reporting Analyst.",
    ],
    sections: [
      {
        heading: "Skills in a sensible order",
        steps: [
          "Excel or Google Sheets: formulas, lookups, pivot tables and charts.",
          "SQL: SELECT, WHERE, GROUP BY, JOINs and window functions. This appears in most analyst interviews.",
          "A dashboard tool: Power BI or Tableau. Pick one and build several dashboards.",
          "Basic statistics: averages, percentages, distributions and how to spot misleading numbers.",
          "Python with pandas (optional at first): cleaning and combining data, useful for larger datasets.",
          "Communication: writing a short summary of what the data shows and what to do next.",
        ],
      },
      {
        heading: "Portfolio projects that stand out",
        bullets: [
          "Sales analysis: which products, regions or months drive revenue, with a recommendation.",
          "Customer churn: why customers leave a service and which group to focus on.",
          "Public data: analyse an open dataset from government or sports sources and explain one clear finding.",
          "For each project, write a one-page summary with the question, the approach, the answer and a screenshot.",
          "Put files on GitHub or Google Drive and link them on your resume and LinkedIn.",
        ],
      },
      {
        heading: "How to apply",
        bullets: [
          "Search several job titles, since the same work goes by different names.",
          "Use the job description's tool names in your resume when you really know them.",
          "Expect a SQL or Excel test in the process and practise timed questions.",
          "Internships and MIS or operations roles are good stepping stones.",
        ],
      },
    ],
    faqs: [
      {
        q: "Can a B.Com or BBA graduate become a data analyst?",
        a: "Yes. Many analysts come from commerce and management backgrounds. Strong Excel, SQL and a few business-focused projects matter more than your degree name.",
      },
      {
        q: "Are certificates enough to get hired?",
        a: "Certificates show you learned something, but projects prove you can use it. Treat certificates as a bonus and spend most of your time on projects.",
      },
    ],
    related: [
      { label: "Data analyst jobs", to: "/jobs/role/data-analyst" },
      { label: "Business analyst jobs", to: "/jobs/role/business-analyst" },
      { label: "Make your resume ATS-friendly", to: "/guides/ats-friendly-resume" },
    ],
  },
  {
    slug: "first-software-developer-job",
    title: "Your first software developer job: what to learn and build",
    description:
      "What freshers in India need for a first software developer job: core CS topics, one strong tech stack, projects, coding practice and how to apply off campus.",
    summary: "One stack done well, DSA basics and two projects you can explain.",
    category: "Careers",
    updated: UPDATED,
    readMinutes: 7,
    intro:
      "Companies hiring freshers for developer roles want to see that you can write working code, solve problems step by step and learn quickly. You don't need to know every framework. Depth in one area, plus a few solid projects, is more convincing than a long list of technologies.",
    keyPoints: [
      "Choose one stack, such as Java with Spring Boot, JavaScript with React and Node, or Python with Django, and go deep.",
      "Practise data structures and algorithms regularly, starting with arrays, strings and hashing.",
      "Build two or three projects that solve a real problem and that you can explain line by line.",
      "Learn Git, basic SQL and how to deploy an app.",
    ],
    sections: [
      {
        heading: "The core topics interviewers ask about",
        bullets: [
          "Programming basics in your main language: loops, functions, OOP concepts and error handling.",
          "Data structures and algorithms: arrays, strings, linked lists, stacks, queues, trees, sorting and searching.",
          "Databases: tables, keys, joins and simple queries.",
          "Operating systems and networks basics: processes, threads, HTTP and how a web request works.",
          "Git: commit, branch, merge and pull requests.",
        ],
      },
      {
        heading: "Projects that get noticed",
        bullets: [
          "An app that real people used, even a small one for your college or a local shop.",
          "A full-stack project with login, a database and deployment on a free hosting service.",
          "A clone of a known app with one feature you added yourself.",
          "Write a clear README on GitHub with screenshots, features and how to run it.",
        ],
      },
      {
        heading: "A weekly routine that works",
        steps: [
          "Solve a few coding problems on most days, focusing on understanding rather than count.",
          "Spend focused time each week building or improving one project.",
          "Apply to a handful of matching jobs every week on company career pages.",
          "Do one mock interview with a friend every two weeks.",
        ],
      },
    ],
    faqs: [
      {
        q: "Which language is best for placements?",
        a: "The one you know best. Java, C++ and Python are all widely accepted in coding rounds. Switching languages late usually hurts more than it helps.",
      },
      {
        q: "Can I get a developer job without a CS degree?",
        a: "Many companies accept graduates from other branches if they clear the coding tests. Strong projects and problem-solving practice make up for the degree name.",
      },
    ],
    related: [
      { label: "Software engineer jobs", to: "/jobs/role/software-engineer" },
      { label: "Full stack jobs", to: "/jobs/role/full-stack" },
      { label: "Off-campus placement guide", to: "/guides/off-campus-placement" },
    ],
  },
  {
    slug: "genuine-remote-jobs-india",
    title: "How to find genuine remote jobs in India (and avoid scams)",
    description:
      "Where real remote and work-from-home jobs in India come from, which roles are commonly remote, how to check a listing is genuine and how to stand out.",
    summary: "Real remote roles come from real companies, and never ask you to pay.",
    category: "Job search",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "Work-from-home searches attract a lot of fake offers, from typing jobs to “like and earn” tasks. Genuine remote jobs do exist, but they look like normal jobs: a named company, a clear role, an interview process and a salary paid by the employer.",
    keyPoints: [
      "Genuine remote jobs are posted by real companies on their own career pages.",
      "Check whether a role is fully remote, hybrid or remote only within India.",
      "Remote roles often need strong written communication and self-discipline.",
      "Never pay a registration, training or equipment fee for a job.",
    ],
    sections: [
      {
        heading: "Roles that are often remote",
        bullets: [
          "Software development, testing and DevOps.",
          "Customer support and technical support (often with fixed shifts).",
          "Content writing, design and digital marketing.",
          "Data analysis and operations support.",
          "Sales development roles that work over phone and video calls.",
        ],
      },
      {
        heading: "How to check a remote job is real",
        steps: [
          "Find the same job on the company's official careers page.",
          "Check that the recruiter's email uses the company's own domain, not a free email address.",
          "Expect at least one proper interview by phone or video.",
          "Be careful with offers that come without an interview or promise very high pay for simple tasks.",
          "Never share OTPs, bank passwords or pay any fee.",
        ],
      },
      {
        heading: "How to stand out for remote roles",
        bullets: [
          "Show that you can work independently: projects you finished on your own, freelance work or online internships.",
          "Write clear, short messages and emails; this is tested from the first reply.",
          "Mention a stable internet connection and a quiet place to work if the company asks.",
          "Be available for calls in the company's working hours.",
        ],
      },
    ],
    faqs: [
      {
        q: "Are data entry work-from-home jobs genuine?",
        a: "Some are, but this category has many scams. Be very careful with any offer that asks for a fee, promises pay per form or has no interview.",
      },
      {
        q: "Can freshers get remote jobs?",
        a: "Yes, though fewer fresher roles are fully remote. Hybrid roles and remote internships are a good way to start.",
      },
    ],
    related: [
      { label: "Remote jobs", to: "/jobs/in/remote" },
      { label: "Spot fake job offers", to: "/guides/fake-job-offers" },
      { label: "Customer support jobs", to: "/jobs/role/customer-support" },
    ],
  },
  {
    slug: "aptitude-test-preparation",
    title: "How to prepare for online aptitude tests in hiring",
    description:
      "What online aptitude tests for freshers usually cover, a simple preparation plan for quant, reasoning and English, and tips for the test day.",
    summary: "Quant, reasoning and English: a plan you can follow in a few weeks.",
    category: "Interview",
    updated: UPDATED,
    readMinutes: 6,
    intro:
      "Many companies use an online test as the first filter for fresher hiring, especially for large batches. These tests are about speed and accuracy on familiar topics, so steady timed practice usually helps more than learning new theory.",
    keyPoints: [
      "Most tests cover quantitative aptitude, logical reasoning and verbal English.",
      "Some also include coding, technical MCQs or a short written section.",
      "Practise with a timer from the start.",
      "Learn to skip a hard question and come back later.",
    ],
    sections: [
      {
        heading: "What the sections usually cover",
        bullets: [
          "Quantitative: percentages, profit and loss, ratios, time and work, time and distance, averages and simple probability.",
          "Logical reasoning: series, coding-decoding, blood relations, seating arrangements, puzzles and data sufficiency.",
          "Verbal: reading comprehension, grammar correction, sentence ordering and vocabulary in context.",
          "Technical or coding: depends on the role; check the job description or the test invite.",
        ],
      },
      {
        heading: "A simple preparation plan",
        steps: [
          "Take one full practice test to see where you stand.",
          "List your three weakest topics and study them first.",
          "Practise topic-wise questions with a timer every day.",
          "Take a full-length timed test every week and review every wrong answer.",
          "Keep a notebook of formulas and shortcuts and revise it before tests.",
        ],
      },
      {
        heading: "On the test day",
        bullets: [
          "Check your laptop, camera, internet and browser a day before for proctored tests.",
          "Read the rules about negative marking and section timers.",
          "Don't spend too long on one question.",
          "Sit alone in a quiet room; proctored tests may flag other voices or people.",
        ],
      },
    ],
    faqs: [
      {
        q: "How long does it take to prepare for aptitude tests?",
        a: "It depends on your starting level. Regular daily practice over a few weeks is enough for many students to improve noticeably.",
      },
      {
        q: "Is there negative marking?",
        a: "It varies by company and test provider. Read the instructions at the start of the test carefully.",
      },
    ],
    related: [
      { label: "Graduate trainee jobs", to: "/jobs/role/graduate-trainee" },
      { label: "Off-campus placement guide", to: "/guides/off-campus-placement" },
      { label: "Jobs for freshers", to: "/jobs/role/fresher" },
    ],
  },
  {
    slug: "explain-career-gap",
    title: "How to explain a career gap after graduation",
    description:
      "How freshers and graduates in India can explain a gap after college in a resume and interview, with honest example answers and ways to fill the gap now.",
    summary: "Be honest, keep it short and show what you are doing now.",
    category: "Careers",
    updated: UPDATED,
    readMinutes: 5,
    intro:
      "Gaps happen for many reasons: preparing for government exams, health, family responsibilities, or simply not finding the right job yet. A gap by itself rarely ends your chances. What matters is how you explain it and what you are doing now.",
    keyPoints: [
      "Give a short, honest reason without too much detail.",
      "Show what you learned or did during the gap.",
      "Point the conversation quickly towards why you are ready for this job.",
      "Start filling the gap today with a course, project or internship.",
    ],
    sections: [
      {
        heading: "Example answers",
        bullets: [
          '"After graduation I prepared for the banking exams for a year. I learned a lot of quantitative and reasoning skills, but I realised I enjoy analysis work more, so I completed an Excel and SQL course and built two projects, which I\'d be happy to show you."',
          '"I had to support my family during a health emergency for several months. That is settled now, and since then I have been working on a React project and freelancing for a local business."',
          "\"I took time to choose the right field and did short internships in marketing and sales. I found I'm strongest in sales, which is why I'm applying for this role.\"",
        ],
      },
      {
        heading: "On your resume",
        bullets: [
          "You don't need to write a reason for a short gap.",
          "For longer gaps, add a line such as “Exam preparation and self-study (Jan–Dec 2025)” if it is true.",
          "List courses, freelance work, projects or volunteering done during the gap.",
        ],
      },
      {
        heading: "Fill the gap starting now",
        bullets: [
          "Take a short course related to the job you want and build a project with it.",
          "Apply for internships and trainee roles, which are open to recent graduates.",
          "Help a local business or NGO with social media, accounts or a website.",
        ],
      },
    ],
    faqs: [
      {
        q: "Should I hide a career gap?",
        a: "No. Changing dates can be found during background checks and may cancel an offer. A short, honest explanation is safer and usually accepted.",
      },
      {
        q: "Do companies hire graduates from earlier years?",
        a: "Many fresher and trainee jobs list an allowed range of passing years. Read the eligibility section of each job before applying.",
      },
    ],
    related: [
      { label: "Graduate trainee jobs", to: "/jobs/role/graduate-trainee" },
      { label: "Internships", to: "/jobs/role/internship" },
      { label: "Write a fresher resume", to: "/guides/fresher-resume" },
    ],
  },
];
