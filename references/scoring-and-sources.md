# Search sources and scoring

Everything here is driven by the user's profile (`config/profile.md`): market, locations, roles, core stack, level, pay, strongest story, extra job boards and the skip list. Read the profile first. If a field this page needs is empty, use the fallback given and mention it in the digest so the user can fill it in on the setup page.

## Build the searches
- **Queries:** one search per target role in "Roles", each combined with the 1 or 2 most important technologies from "Core stack" (for example "senior backend engineer TypeScript"). Up to about 6 queries. Leave out roles listed as ones to skip.
- **Places:** the "Market" country or region, plus each city, region or remote rule under "Locations". Fallback: the country in "Name, city".
- **Freshness:** from "Freshness". Fallback: posted in the last 7 days.

## Sources (check in this order)
1. **LinkedIn Jobs** in the built-in browser (the user is usually signed in there). Useful URL filters: `location=<market>`, `f_WT=2` (remote), `f_TPR=r604800` (past week), `sortBy=DD`. If the user is not signed in, use the public job search pages; never type credentials.
2. **Company hiring sites**, often less crowded: web search `site:job-boards.greenhouse.io`, `site:jobs.lever.co`, `site:jobs.ashbyhq.com`, `site:apply.workable.com` with the market and a core technology.
3. **Boards for the user's market:** every board listed under "Extra job boards" in the profile, then the main general boards for that market. Examples: Indeed for the country, the government job bank where one exists (Job Bank in Canada, USAJOBS for US federal roles, Find a job in the UK), Glassdoor, Wellfound for startups, Hacker News "Who is hiring" (monthly thread). Regional boards matter outside big hubs.
4. **Contract and AI training platforms**, only if "Roles" includes contract or AI training work.

Remove duplicates by company plus title. Skip anything already in the tracker or in the application records, any company on the skip list, and staffing agencies or aggregators that hide the real employer.

## Score out of 100
| Factor | Points | How |
|---|---|---|
| Pay | 30 | From "Pay" in the profile, in the currency of the market. At or above the target = 30; between floor and target = 16 to 24 by how close to the target; below the floor or not listed = 6 |
| Skill match | 25 | How many technologies from "Core stack" the posting requires, weighted to its must-haves |
| Experience fit | 15 | Compare years asked with the user's years in "Current level": within the user's range = 15; a level above = 8; two levels above (for example staff or principal for a senior) = 3 |
| Location fit | 10 | Matches a remote rule or place under "Locations" = 10; needs relocation the user is open to = 5 |
| Freshness and competition | 10 | Posted within 3 days and under 100 applicants = 10; scale down from there |
| Story fit | 10 | The work matches "Strongest story" or "Other highlights" |

Hard filters (drop before scoring): not open to the user's market or locations, requires a work authorization the user does not have (see the answer bank), requires a security clearance or citizenship the user does not have, the posting is closed, or the company is on the skip list.

If the user keeps editing scores or skipping certain roles, suggest a change to the profile that captures it rather than keeping it in your head.

## Daily digest format
Keep the 10 best candidates, present the top 5 as a numbered list: company, role, location, pay, score, one sentence on why it fits, link. Then list the other 5 in one line each. Ask the user which numbers to apply to.
