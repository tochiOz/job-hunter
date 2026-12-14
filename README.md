# Tochi Job Hunter

A Claude plugin that runs a daily job search: it finds and scores roles, tailors your CV and cover letter to each posting, fills applications after you approve them, networks with people at the companies you apply to, and tracks replies from email and LinkedIn.

Built for the Canadian tech market, but the search sources, scoring and profile are all editable.

## Skills
| Skill | Say something like | What it does |
|---|---|---|
| job-search | "find jobs", "morning search" | Searches LinkedIn, Canadian boards and company hiring sites, scores about 10 roles, adds them to your tracker and shows the top 5 |
| job-apply | "apply to 1 and 3" | Tailors your CV and cover letter to the posting, fills the form from your answer bank, submits after your OK, updates the tracker |
| job-network | "network with Acme" | Finds 2 to 3 people at a company you applied to, suggests posts to engage with, drafts connection notes for approval |
| job-inbox | "any replies?" | Checks email and LinkedIn for responses, updates the tracker, drafts follow-ups and interview replies |
| job-weekly-review | "weekly job review" | Weekly numbers, what is working, and lines for a LinkedIn update |

Every application, comment and message waits for your approval. LinkedIn activity is capped to stay human-paced.

## Setup
1. Copy the example config files and fill them in. The real files are git-ignored so your details stay private.
   ```
   cp config/profile.example.md config/profile.md
   cp config/answer-bank.example.md config/answer-bank.md
   cp config/cv_content.example.json config/cv_content.json
   ```
2. Create a tracker spreadsheet with columns Company, Role, Status, Next step, Last activity, Deadline, Location, Pay, Fit, Link, Notes, and put its link in `config/profile.md`.
3. Install the plugin in Claude (see below). Claude needs a browser it can drive (the Claude desktop app's built-in browser or Claude in Chrome) signed in to LinkedIn, plus an email connector for the inbox skill.

Instead of editing the config folder, you can keep the three files as docs in a Claude Project under `claude/job-hunter/`; the skills look there too.

## Install
From GitHub in Claude Code:

    /plugin install tochi-job-hunter --marketplace <your-github-user>/tochi-job-hunter

Or zip the folder (with your filled-in config) as a `.plugin` file and add it in the Claude app.

## Scripts
Python 3 and [wkhtmltopdf](https://wkhtmltopdf.org) are required.

    python3 scripts/cv_builder.py backend Resume_Backend.pdf
    python3 scripts/cv_builder.py fullstack overrides.json Resume_Acme.pdf
    python3 scripts/cover_letter.py letter.json Cover_Letter_Acme.pdf

`overrides.json` can replace `headline`, `summary`, `skills` or per-job `bullets` for one application. `letter.json` holds `company`, optional `greeting` and a list of `paragraphs`.

## Project layout
```
.claude-plugin/   plugin and marketplace manifests
skills/           the five skills
references/       ground rules, search sources and scoring rubric
scripts/          CV and cover letter generators
config/           your private profile, answer bank and CV content (examples committed, real files ignored)
```

## License
MIT
