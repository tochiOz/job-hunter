# Job Hunter

A Claude plugin that runs a daily job search: it finds and scores roles, tailors your CV and cover letter to each posting, fills applications after you approve them, keeps a record of everything you sent, prepares you for interviews, networks with people at the companies you apply to, and tracks replies from email and LinkedIn.

Nothing about you is built in. Your market, roles, stack, pay, job boards and answers all come from your own config, which you fill in once with the setup page and which never leaves your machine or your Claude Project.

## Skills
| Skill | Say something like | What it does |
|---|---|---|
| job-search | "find jobs", "morning search" | Searches LinkedIn, the boards for your market and company hiring sites, scores about 10 roles, adds them to your tracker and shows the top 5 |
| job-apply | "apply to 1 and 3" | Tailors your CV and cover letter to the posting, fills the form from your answer bank, submits after your OK, saves an application record and updates the tracker |
| job-interview-prep | "prep me for the Acme interview" | Builds a prep pack from what you actually sent (CV version, letter, answers, salary figure), with company and interviewer research, likely questions with answers from your real experience, and questions to ask; runs mock interviews and debriefs |
| job-network | "network with Acme" | Finds 2 to 3 people at a company you applied to, suggests posts to engage with, drafts connection notes for approval |
| job-inbox | "any replies?" | Checks email and LinkedIn for responses, updates the tracker, drafts follow-ups and interview replies |
| job-weekly-review | "weekly job review" | Weekly numbers, what is working, and lines for a LinkedIn update |
| job-setup | "set up job hunter from my resume" or "from my LinkedIn" | Drafts your profile, answer bank and CV content from your resume, LinkedIn profile or LinkedIn data export, asks for what a resume never says, and saves the files for review |

Every application, comment and message waits for your approval. LinkedIn activity is capped to stay human-paced.

## Setup
1. Open `setup/index.html` in your browser (double-click it; no server or install needed). It is one page with tabs for everything the skills use to personalize your applications:
   - **Profile**: who you are, target roles and locations, pay, companies to skip, writing style, tracker link and email accounts.
   - **Answer bank**: default answers for application forms (contact details, work authorization, sponsorship, salary, start date, background checks, hybrid and relocation, SMS consent, optional self-identification) plus any questions of your own.
   - **CV basics, Experience, Bullet library, CV versions**: your contact details, roles, every achievement written once, and one CV version per kind of role (for example backend, full-stack, AI).
   - **Cover letter evidence**: true sentences, grouped by theme, that cover letters are built from.
   
   **Autofill** fills most of it for you: drop your resume (PDF, Word or text), your LinkedIn profile PDF (on your profile: Resources, then Save to PDF) or your LinkedIn data export (Settings, Data privacy, Get a copy of your data). The page reads the file in your browser, shows what it found, and only applies it when you say so. For a more careful first draft, ask Claude "set up job hunter from my resume" (the job-setup skill).

   Already have config files? Drop them on the page to load them. The **Review and save** tab checks for missing details and saves `profile.md`, `answer-bank.md` and `cv_content.json` straight into `config/` (Chrome and Edge), or lets you download them. Your details stay in your browser and in `config/`, which is git-ignored.

   You can still copy the `config/*.example.*` files and edit them by hand if you prefer.
2. Create a tracker spreadsheet with columns Company, Role, Status, Next step, Last activity, Deadline, Location, Pay, Fit, Link, Notes, and put its link in the Profile tab (or `config/profile.md`).
3. Install the plugin in Claude (see below). Claude needs a browser it can drive (the Claude desktop app's built-in browser or Claude in Chrome) signed in to LinkedIn, plus an email connector for the inbox skill.

## Application records
Every application gets its own folder under `applications/` (or the folder you name in your profile): the posting text, the CV and cover letter sent, every answer given on the form, essays, the salary figure and a timeline of replies and interviews. Postings often disappear before the interview; the record keeps what you need to stay consistent, and gives the weekly review real numbers by CV version. `applications/` is git-ignored.

    python3 scripts/app_record.py list
    python3 scripts/app_record.py show acme

Instead of keeping the files in the config folder, you can keep the three files as docs in a Claude Project under `claude/job-hunter/`; the skills look there too.

## Install
From GitHub in Claude Code:

    /plugin marketplace add <github-user>/job-hunter
    /plugin install job-hunter@job-hunter

Or zip the folder (with your filled-in config) as a `.plugin` file and add it in the Claude app.

## Scripts
Python 3 and [wkhtmltopdf](https://wkhtmltopdf.org) are required.

    python3 scripts/cv_builder.py backend Resume_Backend.pdf
    python3 scripts/cv_builder.py fullstack overrides.json Resume_Acme.pdf
    python3 scripts/cover_letter.py letter.json Cover_Letter_Acme.pdf

`overrides.json` can replace `headline`, `summary`, `skills` or per-job `bullets` for one application. A CV version can list `projects` keys to print a Selected Projects section. `letter.json` holds `company`, optional `greeting` and a list of `paragraphs`.

`scripts/app_record.py` creates and updates application records (`--help` lists the commands).

## Project layout
```
.claude-plugin/   plugin and marketplace manifests
skills/           the seven skills
references/       ground rules, search sources and scoring rubric
scripts/          CV and cover letter generators, application records
applications/     your private application records (git-ignored)
config/           your private profile, answer bank and CV content (examples committed, real files ignored)
setup/            setup page that fills in and checks the config files, with resume and LinkedIn autofill (vendor/ holds Mozilla's pdf.js, Apache 2.0)
```

## License
MIT
