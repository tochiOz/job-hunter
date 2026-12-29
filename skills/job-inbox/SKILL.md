---
name: job-inbox
description: Check Gmail and LinkedIn for replies to the user's job applications, update the tracker, draft responses and follow-ups, and add interviews to the user's calendar. Use when the user says "check my inbox for jobs", "any replies?", "check application responses", "follow up on applications", or when the scheduled evening inbox task fires.
---

# Replies, tracker and follow-ups

Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md and the profile it points to` first.

## Steps
1. Read the tracker to get companies with status Applied, Under review, Interviewing or Offer / invite.
2. Search Gmail for the last 3 days (or since the last check): each tracked company name, plus terms like "application", "interview", "assessment", "unfortunately", "next steps", "thank you for applying", from recruiting platforms (greenhouse, lever, ashby, workday, myworkday, smartrecruiters, linkedin). Open each relevant thread in full before judging it.
3. If the built-in browser is reachable, check LinkedIn messages and job-application notifications.
4. Classify each reply: confirmation, assessment or interview request, rejection, recruiter outreach, offer.
5. Update the tracker status and next step for each (Under review, Interviewing, Not advanced, Offer / invite). Read before writing.
6. For interview requests, draft a reply and propose times; create a calendar event only after the user confirms the time. Add an event to the application record (`app_record.py event`) and offer to prepare with the job-interview-prep skill. For every other reply that changes status, add an event to the record too. For assessments, note the deadline in the tracker.
7. For applications older than 10 days with no reply, draft a short follow-up to a contact from the networking log or the recruiter, for the user's approval.
8. Report in a few lines: what came in, what changed in the tracker, and drafts waiting for the user's OK. When unattended, send this report with SendUserMessage and do not send any email.
