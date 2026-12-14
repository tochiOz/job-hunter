# Search sources and scoring

## Sources (check in this order)
1. LinkedIn Jobs in the built-in browser (the user is usually signed in there). Useful URL filters: `location=Canada`, `f_WT=2` (remote), `f_TPR=r604800` (past week), `f_SB2=5` (about $120k+), `sortBy=DD`. Run separate searches for: senior backend engineer TypeScript; full stack engineer integrations; Java backend engineer; software engineer AI LLM; Node.js engineer. Also run location searches for each target city or province in the profile.
2. Company hiring sites, often less crowded: web search `site:job-boards.greenhouse.io`, `site:jobs.lever.co`, `site:jobs.ashbyhq.com` with "Canada" plus "TypeScript" or "Node.js" or "integrations".
3. Indeed Canada (ca.indeed.com), Job Bank (jobbank.gc.ca), Glassdoor, Wellfound, CareerBeacon (Atlantic Canada), Hacker News "Who is hiring" (monthly thread).
4. AI training and evaluation platforms: OpenTrain, Outlier, DataAnnotation, Mercor, Turing, G2i job boards.

Remove duplicates by company plus title, and skip anything already in the tracker or on the not-interested list.

## Score out of 100
| Factor | Points | How |
|---|---|---|
| Pay | 30 | CAD 150k+ or $100/hr+ = 30; 130 to 150k = 24; 120 to 130k = 16; under 120k or unlisted = 6 |
| Skill match | 25 | TypeScript/Node, integrations, Java, AWS, PostgreSQL named in requirements |
| Experience fit | 15 | asks 4 to 8 years = 15; 8+ = 8; 10+ or staff/principal = 3 |
| Location fit | 10 | remote Canada or a target province = 10 |
| Freshness and competition | 10 | under 3 days and under 100 applicants = 10 |
| Story fit | 10 | integrations, payments, SaaS, AI evaluation, platform work |

Hard filters (drop before scoring): US-only or not open to Canada, requires a security clearance or citizenship, needs a different work authorization than the user has, or a company on the skip list in the profile.

## Daily digest format
Keep the 10 best candidates, present the top 5 as a numbered list: company, role, location, pay, score, one sentence on why it fits, link. Then list the other 5 in one line each. Ask the user which numbers to apply to.
