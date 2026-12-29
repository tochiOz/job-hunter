---
name: job-search
description: Run the user's daily job search across LinkedIn, the job boards for the user's market and company hiring sites, score about 10 new roles and present the top 5 for approval. Use when the user says "find jobs", "morning search", "job search", "find me 10 jobs", "what's new today", or when the scheduled morning job-search task fires.
---

# Daily job search

Find about 10 new roles that fit the user, score them, add them to the tracker, and present the top 5 for the user to choose from. Never apply from this skill.

## Steps
1. Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md and the profile it points to` and `${CLAUDE_PLUGIN_ROOT}/references/scoring-and-sources.md`.
2. Read the tracker's Applications sheet (Claude Docs tools, `guide` topic.sheets first) to get companies and roles already listed, so nothing is repeated.
3. Search the sources in the order listed. Prefer the built-in browser for LinkedIn because the user is usually signed in there. Read job pages as text (`get_page_text` or JavaScript extracting job cards and job IDs) rather than screenshots. Use WebSearch/WebFetch for the other boards.
4. Open each candidate posting and confirm it is still open, the pay, the location rule, years asked and key stack. Drop anything that fails a hard filter.
5. Score each with the rubric and keep the best 10.
6. Add the 10 to the tracker as "To apply" rows (company, role, next step "Awaiting your pick", date, location, pay, fit High/Medium/Stretch/Low from the score, link, notes with years asked and stack). Read before writing and write one update.
7. Present the digest in the format from the scoring reference, then ask which numbers to apply to. Hand off to the job-apply skill for the ones the user picks.

## When running unattended (scheduled)
Do steps 1 to 6 without asking, then send the digest with SendUserMessage so it reaches the user, and stop. If the built-in browser is unreachable, search LinkedIn through WebSearch only and say LinkedIn was searched with limited coverage.
