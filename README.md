# Career Compass

Build a modern, production-quality frontend for an AI-powered Multi-Company Job Discovery Platform.

1. PRODUCT VISION

The platform is a centralized job discovery website that collects job openings from the official career pages of many companies and presents them in one clean, searchable interface.

The platform will eventually have a database containing hundreds or thousands of companies. An automated backend crawler will periodically visit each company's official career page, identify available job openings, extract important information, update the database, and deactivate jobs that are no longer available.

For this phase, BUILD ONLY THE FRONTEND.

Do not implement real web scraping, backend services, authentication APIs, databases, cron jobs, or real company integrations yet.

However, design the frontend architecture so that it can easily connect to a backend/API later.

2. PRODUCT GOAL

The main goal is:

Help users discover relevant jobs from many companies through one simple and powerful search interface and redirect them to the company's official application page.

The website should feel like a serious modern startup/product, not a basic job listing template.

The design should communicate:

Trust

Simplicity

Speed

Professionalism

Fresh job listings

Technology

Career discovery

3. TARGET USERS

The platform should support:

Freshers

Users looking for:

Internships

Entry-level jobs

Graduate roles

Junior positions

Experienced Professionals

Users looking for:

Mid-level roles

Senior roles

Specialized positions

Management roles

Students

Users searching by:

Skills

Domain

Location

Experience level

4. MAIN WEBSITE STRUCTURE

Create the following frontend pages/screens:

Landing/Home Page

Job Search Page

Job Details Modal / Drawer

Companies Page

Company Details Page

Saved Jobs Page

About / How It Works Page

404 Page

Also create reusable components for:

Navbar

Footer

Search bar

Filter sidebar

Job cards

Company cards

Job details modal

Skill badges

Experience badges

Location badges

Pagination

Empty states

Loading skeletons

Toast notifications

Mobile navigation

5. LANDING PAGE

Create a premium landing page.

Navbar

Left:

[Platform Logo]

Use a modern text-based placeholder logo such as:

JobScope

This is only a temporary product name and should be easy to change later.

Navigation:

Jobs

Companies

How It Works

About

Right side:

Sign In

Get Started

Keep the navbar clean and sticky.

6. HERO SECTION

Large headline:

Find the Right Job. From the Right Company.

Supporting text:

"Discover fresh job opportunities from hundreds of companies, all in one place. Search by skills, role, experience, location, and more."

Main search interface directly inside the hero.

Search fields:

What are you looking for?

Placeholder:

"Job title, skills, or keywords"

Where?

Placeholder:

"City, state, country or Remote"

Primary button:

Search Jobs

Example quick searches below:

Data Analyst

Software Developer

Python

React

Remote

Fresher Jobs

Make these clickable.

7. TRUST / PLATFORM STATS

Below hero, show attractive statistics.

Example:

1,600+ Companies

10,000+ Jobs

100+ Skills

Daily Updates

These should be frontend mock values for now.

Make it obvious that these are sample/demo values and structure the components so they can later receive API data.

8. FEATURED JOBS SECTION

Create a section:

Latest Opportunities

Subtitle:

"Fresh opportunities discovered from company career pages."

Display 6–8 realistic demo job cards.

Each card should contain:

Job title

Company name

Company logo/avatar

Location

Experience

Job type

Skills

Posted date

Deadline if available

"View Details" button

"Apply Now" button

Example jobs:

Junior Data Analyst

Company: Microsoft
Location: Hyderabad
Experience: Fresher
Skills: Python, SQL, Power BI
Type: Full-time

Software Engineer

Company: Google
Location: Bangalore
Experience: 0–2 years
Skills: Python, Java, DSA
Type: Full-time

Frontend Developer Intern

Company: Adobe
Location: Noida
Experience: Internship
Skills: React, JavaScript, HTML, CSS
Type: Internship

Use realistic but clearly demo/sample data.

9. JOB FRESHNESS INDICATOR

Because the platform's key value is fresh job information, visually emphasize freshness.

Examples:

"Posted 2 hours ago"

"Posted today"

"Updated yesterday"

"Closing soon"

Use subtle visual indicators.

For jobs with no deadline, show:

Deadline: Not specified

Do not invent deadlines.

10. JOB SEARCH PAGE

Create a dedicated /jobs page.

This is the most important page of the application.

Layout:

Desktop

Left:

Filter sidebar

Right:

Search results

Top:

Large search bar

11. SEARCH SYSTEM

Search should support:

Keyword

Search:

Job title

Skills

Keywords

Company name

Location

Examples:

Hyderabad

Delhi

Bangalore

Mumbai

Remote

India

Experience

Options:

Fresher

0–1 years

1–3 years

3–5 years

5–8 years

8+ years

Job Type

Full-time

Part-time

Internship

Contract

Work Mode

On-site

Hybrid

Remote

Domain / Category

Examples:

Data Analytics

Data Science

Software Development

Web Development

UI/UX

Cloud

DevOps

Cybersecurity

Marketing

Finance

HR

Skills

Allow selecting multiple skills.

Example:

Python + SQL + Power BI

12. FILTER SIDEBAR

Create a clean filter sidebar.

Filters:

Experience

Job Type

Work Mode

Location

Domain

Skills

Date Posted

Date Posted options:

Today

Last 3 days

Last 7 days

Last 30 days

Buttons:

Apply Filters

Clear All

On mobile, filters should open inside a full-screen drawer.

13. SEARCH RESULTS

At the top:

Example:

2,438 jobs found

Sort dropdown:

Most Relevant

Newest

Oldest

Closing Soon

Each result should be a polished job card.

The card should clearly show:

Company logo/avatar

Job title

Company

Location

Experience

Work mode

Job type

Skills

Posted date

Deadline

Buttons:

View Details

Apply Now

14. JOB DETAILS MODAL

When the user clicks "View Details", open a large modal or right-side drawer.

Do NOT navigate away immediately.

The modal should contain:

Header

Job title

Company

Company logo

Location

Experience

Job type

Work mode

Important Information

Posted date

Application deadline

Salary, if available

Job ID, if available

Skills

Display skill badges.

Job Description

Full description.

Responsibilities

Bullet list.

Requirements

Bullet list.

Benefits

If available.

At the bottom:

Apply on Company Website

This button should represent the official application URL.

For the frontend demo, use a placeholder external URL.

Add a small note:

"You will be redirected to the company's official application page."

15. IMPORTANT JOB DATA RULE

Some companies may not provide certain information.

The frontend must gracefully handle missing fields.

Examples:

If salary is unavailable:

"Salary not disclosed"

If deadline is unavailable:

"Deadline not specified"

If work mode is unavailable:

"Work mode not specified"

Never display fake information simply to fill empty fields.

16. SAVE JOB FEATURE

Each job card should have a bookmark/save icon.

Clicking it should save/remove the job from Saved Jobs.

For this frontend phase, implement this using local browser state/localStorage.

Create:

/saved-jobs

Page should display saved jobs.

If no jobs are saved:

Show a beautiful empty state:

No saved jobs yet

"Save jobs you are interested in and come back to them later."

Button:

Explore Jobs

17. COMPANIES PAGE

Create:

/companies

Show companies available on the platform.

Search companies by name.

Each company card should contain:

Company logo

Company name

Industry/domain

Location/headquarters

Number of active jobs

Short description

Example companies:

Microsoft

Google

Amazon

Adobe

IBM

Infosys

TCS

Accenture

Deloitte

Wipro

Use demo data.

18. COMPANY DETAILS PAGE

Create:

/companies/:company

Show:

Company logo

Company name

Industry

Company description

Headquarters

Website

LinkedIn

Career page

Open Positions

Show all jobs currently associated with that company.

Include:

View Career Page

This should represent the official company career website.

19. HOW IT WORKS PAGE

Create a simple visual explanation.

Title:

How JobScope Works

Step 1:

We Discover

Our system checks company career pages.

Step 2:

We Organize

Important job information is structured and categorized.

Step 3:

We Keep It Fresh

Job listings are regularly checked for changes and closed positions.

Step 4:

You Discover

Search and filter jobs according to your skills and preferences.

Step 5:

You Apply

Apply directly through the company's official website.

Create a modern timeline/step-based design.

20. PLATFORM USP SECTION

Create a section explaining why this platform is different.

Cards:

Multiple Companies, One Search

Find opportunities across many company career pages.

Skill-Based Discovery

Find jobs based on what you know.

Fresh Listings

Job information is regularly updated.

Direct Applications

Apply directly through official company career pages.

Smart Filtering

Quickly narrow results according to experience, domain, location and work mode.

No Middleman

The platform helps discover jobs but applications happen on the company's official website.

21. ABOUT PAGE

Explain the mission:

"Finding a good job should not require checking hundreds of company career pages every day."

The platform aims to simplify job discovery by bringing opportunities from multiple companies into one searchable interface.

Add sections:

Our Mission

What We Do

How Data Is Collected

Why Official Career Pages Matter

22. FOOTER

Footer columns:

Platform

Jobs

Companies

Saved Jobs

How It Works

Resources

Career Guide

About

FAQ

Legal

Privacy Policy

Terms

Disclaimer

Company

Contact

About

Footer bottom:

© 2026 JobScope. All rights reserved.

23. RESPONSIVE DESIGN

The website must be fully responsive.

Desktop:

Large search interface

Sidebar filters

Multi-column company cards

Spacious layout

Tablet:

Adapt grid

Collapsible filters

Mobile:

Bottom-friendly navigation

Search fields stacked vertically

Filter drawer

Full-screen job details

Touch-friendly buttons

No horizontal scrolling

Test the UI conceptually at:

1440px

1024px

768px

390px

24. DESIGN LANGUAGE

Use a modern SaaS/startup aesthetic.

The interface should be:

Minimal

Premium

Clean

Professional

Highly readable

Spacious

Modern

Avoid:

Overly colorful gradients everywhere

Excessive animations

Clutter

Huge unnecessary illustrations

Generic stock-job website appearance

Use:

Clear typography

Strong hierarchy

Rounded cards

Subtle borders

Soft shadows

Good whitespace

Professional icons

Consistent spacing

The UI should look like a real startup product that could be launched publicly.

25. COLOR SYSTEM

Create a professional neutral-based color system with one strong primary accent.

Suggested direction:

White / near-white background

Dark text

Light gray surfaces

One professional primary accent

Green for positive/fresh status

Red/orange only for deadline warnings

Do not use too many colors.

Create design tokens so colors can easily be changed later.

26. TYPOGRAPHY

Use a modern readable font such as:

Inter

or another high-quality modern sans-serif.

Use strong typography hierarchy:

Large hero heading

Medium section headings

Clear job titles

Smaller metadata

Comfortable line height

27. ANIMATIONS

Use subtle animations only.

Examples:

Card hover

Button hover

Modal opening

Filter drawer

Bookmark animation

Search result transitions

Animations should be fast and professional.

Do not over-animate the website.

28. DEMO DATA ARCHITECTURE

Create a separate mock data layer.

For example:

src/data/jobs

src/data/companies

src/types

Create TypeScript interfaces/models for:

Job

Fields should include:

id

title

companyId

companyName

companyLogo

location

country

experience

jobType

workMode

domain

skills[]

description

responsibilities[]

requirements[]

benefits[]

salary

postedDate

openingDate

applicationDeadline

sourceUrl

sourceCompanyCareerUrl

status

lastCheckedAt

Company

Fields:

id

name

logo

industry

description

headquarters

website

linkedin

careerPage

activeJobsCount

Keep this structure ready for future backend/API integration.

29. JOB STATUS

Support frontend states:

Active

Closing Soon

Expired

Removed

Only Active jobs should normally appear in search results.

Closing Soon jobs should have a visual warning.

Expired/Removed jobs should not appear in normal search results.

30. FUTURE BACKEND COMPATIBILITY

Although this is frontend-only, structure the code so mock data can later be replaced with API calls.

For example:

GET /api/jobs

GET /api/jobs/:id

GET /api/companies

GET /api/companies/:id

GET /api/search

Do not implement these APIs now.

Create a clean service/API abstraction layer so replacing mock data later is easy.

31. SEARCH BEHAVIOR FOR DEMO

Since there is no backend yet, implement frontend search/filtering using the mock job dataset.

Search should work for:

title

company

skills

domain

location

experience

Multiple filters must work together.

Example:

Keyword = "Data Analyst"

Location = "Hyderabad"

Experience = "Fresher"

Skills = "Python + SQL"

The result should update dynamically.

32. LOADING STATES

Create beautiful skeleton loaders for:

Job cards

Company cards

Job details

Also create:

Empty search result

"No jobs found"

"Try changing your keywords or removing some filters."

Button:

Clear Filters

33. ERROR STATES

Create a professional error state:

"Something went wrong"

"Unable to load jobs right now. Please try again."

Button:

Try Again

34. ACCESSIBILITY

Follow good accessibility practices.

Include:

Proper semantic HTML

Keyboard navigation

Accessible buttons

ARIA labels where required

Visible focus states

Sufficient text contrast

Accessible modal behavior

35. PERFORMANCE

Keep the frontend lightweight and optimized.

Avoid unnecessary libraries.

Use reusable components.

Use lazy loading where appropriate.

Do not load huge assets unnecessarily.

36. TECH STACK

Use:

React

TypeScript

Modern CSS / Tailwind CSS

React Router

Lucide React or another clean icon library

If the platform/tool has a preferred modern React setup, use that.

Do NOT build this as a static HTML-only website.

Use a clean component architecture.

37. COMPONENT ARCHITECTURE

Organize components logically.

Example:

components/layout

components/jobs

components/companies

components/search

components/ui

pages

data

types

services

hooks

Keep components reusable.

For example:

JobCard

should be usable on:

Home page

Search page

Company page

Saved jobs page

38. IMPORTANT UX REQUIREMENTS

The primary user journey should be extremely simple:

Landing Page

→ Search

→ Results

→ View Job

→ Apply

The user should be able to reach relevant jobs within a few clicks.

Do not force unnecessary signup before searching or viewing jobs.

39. FUTURE FEATURES — DESIGN WITH ROOM FOR THEM

Do not implement these now, but keep the UI architecture extensible for:

User accounts

Personalized job recommendations

Resume upload

AI resume-job matching

Job alerts

Email notifications

WhatsApp/Telegram notifications

Company following

Advanced AI search

Saved searches

Application tracking

Admin dashboard

Company management

Job crawler management

Data quality monitoring

Analytics

These are future phases, not part of this frontend implementation.

40. ADMIN DASHBOARD PLACEHOLDER

Do not build a full admin system now.

However, structure the project so an admin dashboard can later be added.

Future admin functionality may include:

Add company

Edit company

Remove company

Add career URL

Monitor crawler status

View discovered jobs

Approve/reject jobs

View expired jobs

View scraping errors

41. IMPORTANT PRODUCT PRINCIPLE

The platform should NOT pretend to be the employer.

The platform is a job discovery/aggregation service.

Applications should ultimately happen on the company's official website.

Clearly communicate this wherever appropriate.

Example:

"Job information is aggregated from company career pages. Please verify details on the employer's official website before applying."

42. FINAL QUALITY BAR

Before considering the frontend complete:

All pages should be connected through routing.

Search should actually work with demo data.

Filters should actually work.

Multiple filters should work together.

Job details modal should work.

Apply buttons should work with demo URLs.

Save/bookmark functionality should work.

Saved Jobs page should work.

Company search should work.

Company detail page should work.

Responsive mobile UI should work.

Loading states should exist.

Empty states should exist.

Error states should exist.

No broken links/buttons.

No lorem ipsum.

No unfinished placeholder sections.

Use realistic demo job/company data.

Keep all mock data separate from UI components.

Make the code clean and ready for future API integration.

43. MOST IMPORTANT DESIGN DIRECTION

Do not make this look like a clone of LinkedIn, Indeed, Naukri, or any existing job portal.

Create a distinct identity focused on:

"Discover jobs from company career pages in one place."

The product should feel like a modern technology startup.

The homepage should immediately communicate:

Many Companies → One Search → Fresh Jobs → Official Apply

Build the complete frontend now with polished UI, realistic demo data, functional search/filtering, responsive layouts, reusable components, and future API-ready architecture.

Do not stop after creating only the landing page. Build the complete frontend experience described above.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/681613c4-a7c2-43c7-8f97-bfede01f3e96).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
