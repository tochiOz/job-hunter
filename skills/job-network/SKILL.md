---
name: job-network
description: Find people on LinkedIn who work at companies the user applied to, engage with their recent posts, and draft connection requests for the user's approval. Use when the user says "network with Cardata", "find people at X", "networking for today", "who should I connect with", or after an application is submitted.
---

# Network with staff at target companies

Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md and the profile it points to` first, especially the LinkedIn rules and daily caps.

## Steps
1. Pick companies from the tracker with status Applied, Under review or Interviewing, newest first, plus any company the user names.
2. For each company, use the built-in browser on LinkedIn to find 2 to 3 people: the likely hiring or engineering manager for the team, a technical recruiter or talent partner, and an engineer on a related team. Prefer people with a shared link: shared schools, cities, communities or former employers listed in the profile.
3. Open each person's recent activity and pick one post from the last 30 days worth engaging with.
4. Present a short list: person, role, why them, the post, the suggested reaction, and an optional comment (2 to 3 natural sentences, following the writing preferences in the profile, nothing salesy, no mention of the user's application unless the user wants it).
5. After the user approves, react and comment exactly as approved. Log what was posted.
6. When someone has seen two or more of the user's interactions, draft a connection note under 300 characters for approval, for example noting the shared link and interest in their team's work.
7. Record contacts in the tracker Notes column for that company (name, role, date, action taken).

## Caps
At most about 8 reactions or comments and 5 connection requests per day across all LinkedIn work, including the user's general daily engagement routine. Stop and tell the user if LinkedIn shows any warning or limit.
