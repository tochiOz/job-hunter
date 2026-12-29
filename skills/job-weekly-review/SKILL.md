---
name: job-weekly-review
description: Summarize the user's job-search week from the tracker, with applications, responses, response rates by source and CV version, networking done, and what to change next week. Use when the user says "weekly job review", "how did my job search go this week", "job search stats", or on Fridays before the user's weekly LinkedIn post.
---

# Weekly job-search review

1. Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md and the profile it points to` and the full tracker.
2. Read the application records (`app_record.py list`, then `record.json` files) for CV version, salary asked and platform per application, so response rates by CV version and source are real numbers. Count for the past 7 days: roles found, applied, replies by type, interviews, rejections, connections made.
3. Compare response rates by source (LinkedIn, Greenhouse/Lever/Ashby, Indeed, AI platforms), by CV variant, and by score band. Name what is working and what is not, with numbers.
4. Recommend at most three changes for next week, such as shifting sources, raising the pay floor, or adjusting the CV variant for a role type.
5. Offer two or three sentences the user could use in the user's weekly LinkedIn "week in review" post, written naturally and following the writing preferences in the profile, and without naming companies that have not responded.
