# Ground rules and setup

## Personal config
The user's details live in private files that are not in the public repo:
- `config/profile.md`: who they are, market, target roles, locations, pay target and floor, extra job boards, companies to skip, tracker link, email accounts, application records folder.
- `config/answer-bank.md`: default answers for application forms.
- `config/cv_content.json`: CV content, variants, bullet library and cover-letter evidence.

Look for them in this order and use the first found:
1. `${CLAUDE_PLUGIN_ROOT}/config/` (present in the user's privately installed copy).
2. The attached Claude Project docs under `claude/job-hunter/` (read with the Projects tool).
3. If neither exists, ask the user for the missing details. Point them to `setup/index.html` in the plugin folder, which fills in and checks all three files and can autofill from a resume or LinkedIn, offer the job-setup skill, or offer to create the files from the `*.example.*` templates.

If a file is missing details a task needs (for example no CV version for the kind of role, or no answer for a common form question), say which tab of the setup page to fill in rather than guessing.

In the answer bank, an empty answer under "Optional self-identification" means: leave the question blank, or choose the "Decline to self-identify" option when the form requires a choice. Never infer these answers.

Only name, email, phone, location, work authorization and sponsorship are required in the answer bank. Any other answer may be empty: when a form asks something the bank leaves empty, ask the user on that form rather than guessing.

For "how many years with <technology>" questions, use the "Years by technology" table. Never give a number above what the roles in `config/cv_content.json` support. If a technology is missing from the table, ask the user.

Never invent a claim that is not in these files or stated by the user in the conversation.

## Rules (never skip)
1. Show every job posting to the user and get explicit approval before applying. Approval for one job is not approval for another.
2. Ask before answering any form question not in the answer bank, and before any salary answer that differs from the default.
3. Never send a LinkedIn connection request, message or comment without the user's approval of the exact text. Reactions to posts they approved are fine.
4. Keep LinkedIn activity human-paced: at most about 8 reactions or comments and 5 connection requests per day.
5. Writing done for the user (cover letters, comments, messages, posts) must read naturally. Run it through the humanizer skill if available, and follow any writing preferences in `config/profile.md`.
6. Never enter passwords, government IDs or financial details. If a site needs sign-in, ask the user to sign in.
7. Applications and LinkedIn actions need the user's computer on with the Claude desktop app open; do those steps with the user present. Search, scoring and email checks can run unattended.

## Application records
Every application gets a record folder holding the posting text, the CV and cover letter sent, every form answer, essays and a timeline of what happened next. The job-apply skill writes it and the job-interview-prep, job-inbox and job-weekly-review skills read it. Use `${CLAUDE_PLUGIN_ROOT}/scripts/app_record.py` to create and update records (run it with `--help`).

The records folder is the first that applies:
1. The folder named under "Application records folder" in the profile.
2. `${CLAUDE_PLUGIN_ROOT}/applications/` when the config files are in `${CLAUDE_PLUGIN_ROOT}/config/`.
3. Otherwise ask the user where to keep them, and suggest a folder on their computer. If no folder can be written (for example config lives only in a Claude Project), save `record.md` as a Project doc under `claude/job-hunter/applications/<folder name>.md` and send the PDFs to the user.

Records hold personal data. Never commit them or put them anywhere public; `applications/` is git-ignored.

## Tracker
The tracker is a spreadsheet whose link is in `config/profile.md`. Expected columns on the "Applications" sheet: A Company, B Role, C Status, D Next step, E Last activity, F Deadline, G Location, H Pay, I Fit, J Link, K Notes. Status options: To apply, Applied, Under review, Interviewing, Offer / invite, Not advanced, Declined. For a Claude Sheet, use the Claude Docs tools (guide topic.sheets first) and always read before writing.
