---
name: job-interview-prep
description: Prepare the user for a job interview from what they actually sent the company, with company and interviewer research, likely questions with answers built only from the user's real experience, questions to ask, and a debrief afterwards. Use when the user says "prep me for the Acme interview", "I have an interview with X", "interview prep", "mock interview", "what will they ask me", "debrief my interview", or when the job-inbox skill finds an interview invite.
---

# Interview prep

The goal is a prep pack the user can read in 20 minutes before the call, consistent with everything they already told the company, and with every answer grounded in their real experience.

## Ground rules
Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md` and the config files it points to. In particular:
- Every story, number and skill in a suggested answer must come from `cv_content.json`, the answer bank, the profile, the application record or something the user said in the conversation. If the posting asks for something the user has not done, say so and suggest an honest framing (adjacent experience, how they would learn it), never an invented one.
- Research interviewers only from professional, public sources (their LinkedIn role and history, the company site, talks, articles, open-source work). Never look into family, home address or personal social accounts, and never put personal details in the pack.
- Do not message the recruiter or interviewers. Thank-you notes and replies are drafts for the user's approval.

## 1. Gather what was sent
1. Find the application record with `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/app_record.py --records <records folder> find <company>` (the records folder is described in ground-rules.md). Read `record.md`, `posting.md`, and the CV and cover letter PDFs in that folder (`pdftotext`).
2. If there is no record (older application, or applied elsewhere), rebuild what you can: the tracker row, the posting (open the link; if it is gone, search for a cached copy or the same role on the company's careers page), the CV version most likely sent, and confirmation emails. Create a record with `app_record.py new` and mark gaps in its notes. Tell the user what could not be recovered.
3. Interview details: find the invite in email or calendar. Note the date, time and time zone, length, format (phone, video, onsite, take-home, live coding, system design, panel), the round, and the names and titles of the interviewers. Add it to the record with `app_record.py event`. Ask the user for anything missing, especially the format.

## 2. Research
Keep this short and specific to the role. Use WebSearch and WebFetch, and the browser for pages that need it.
- **Company:** what they sell and to whom, business model, size and stage, recent news and funding (last 12 months), the product or team this role is in, engineering blog or tech stack, and stated values.
- **Interviewers:** current role, time at the company, previous companies, and public work that suggests what they will care about. One or two lines each.
- **Interview process:** public reports of this company's interview process for similar roles (Glassdoor, Blind, Levels.fyi, Reddit). Label these as reports, not facts.

## 3. Build the prep pack
Sections, in this order:
1. **Logistics:** time in the user's time zone, link or address, who is on the call, format, length, and anything to have ready (ID, environment for live coding, portfolio).
2. **What you told them:** the CV version and headline sent, the cover-letter claims, salary figure given, start date, work authorization and any other answers or essays from the record. The user must stay consistent with these.
3. **The role in one paragraph:** what the team needs and the 3 to 5 requirements most likely to be probed.
4. **Your fit, requirement by requirement:** a table of requirement, the user's best evidence (cite the CV bullet or evidence key), and the gap with an honest framing.
5. **Your stories:** 4 to 6 stories from the CV and cover letter evidence, each as situation, task, action, result with only real numbers, and which questions each one answers.
6. **Likely questions with answer outlines:** an opener ("tell me about yourself", 60 to 90 seconds, tailored to this role), motivation ("why us", "why leave"), behavioral questions matched to the stories, technical questions for the stack and level in the posting, questions about anything unusual in what they sent (a gap, a career change, a claim in the letter), and for later rounds system design or domain questions. Outlines, not scripts.
7. **Salary and logistics answers:** what to say if pay comes up, consistent with the record and the profile's pay rules.
8. **Questions to ask them:** 5 to 8, specific to the company, team and interviewer, ordered by which to use if time is short.
9. **Last-minute checklist:** three points to land, and anything to avoid saying.

Write it for this user's level and the round: a recruiter screen needs logistics, motivation, salary and a short pitch; a technical round needs depth on the stack and stories; a final round needs leadership, impact and questions for senior people.

## 4. Deliver
Make it a document the user can keep and edit: a Docs artifact if that type is available, otherwise markdown saved as `interview-prep-<round>.md` in the record folder and sent with SendUserFile. Also save a copy in the record folder when the pack is a Docs artifact (record the link with `app_record.py set <id> notes=...` or an event). Update the tracker row: Status "Interviewing", next step with the date and round.

If the user asks for a mock interview, ask one question at a time, wait for the answer, then give short feedback on structure, specificity and consistency with what was sent.

## 5. After the interview (debrief)
When the user says how it went:
1. Add an event to the record with the date, round, who they met, questions asked, how they felt, and any next step or timeline the company gave.
2. Note any new questions in the answer bank's own-questions section if the user wants them kept.
3. Draft a short thank-you note for each interviewer (same day), referencing something specific from the conversation. Send nothing without approval.
4. Update the tracker's next step and the date to follow up if the company's timeline passes.
