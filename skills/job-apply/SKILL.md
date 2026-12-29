---
name: job-apply
description: Tailor the user's CV and cover letter to a specific job posting and, after the user's approval, fill and submit the application. Use when the user says "apply to X", "apply to 1, 3 and 5", "tailor my CV for this job", "write a cover letter for this role", or picks jobs from the daily digest.
---

# Tailor and apply

## Ground rules
Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md` and the profile it points to first. The user must have approved this exact job. The user sees the tailored CV, cover letter and every form answer before you press submit, unless the user has already approved those exact files and answers in this conversation.

## 1. Read the posting
Open the posting and extract: title, company, location rule, pay, years asked, required skills, nice-to-haves, and the 4 to 6 core responsibilities. Note the application platform (Greenhouse, Lever, Ashby, Workday, company form, LinkedIn Easy Apply).

Create the application record now: save the posting text (title, company, location, pay, requirements, responsibilities, full description) to `posting.txt` and run `python3 ${CLAUDE_PLUGIN_ROOT}/scripts/app_record.py --records <records folder> new --company ... --role ... --link ... --platform ... --location ... --pay ... --posting posting.txt` (records folder: see ground-rules.md). Set `posting.requirements` and `posting.responsibilities` with `app_record.py set`, separating items with semicolons. Postings often disappear before the interview, so this copy matters.

Before filling the form, read `config/answer-bank.md`. Empty optional answers and technologies missing from its "Years by technology" table are questions for the user, not guesses (see references/ground-rules.md).

## 2. Tailor the CV
1. Find `cv_content.json` as described in ground-rules.md and copy it, `${CLAUDE_PLUGIN_ROOT}/scripts/cv_builder.py` and `${CLAUDE_PLUGIN_ROOT}/scripts/cover_letter.py` to the working directory. Pick the closest variant listed under `variants` (for example `backend`, `fullstack`, `ai`).
2. Write an overrides JSON in the working directory with:
   - `headline`: the posting's title wording plus the user's top 3 matching skills.
   - `summary`: rewrite to lead with what the posting asks for most, using only facts from the content file.
   - `skills`: reorder and rename groups so the posting's must-haves appear first; never add a technology the user has not used.
   - `bullets` (optional): per job key, reordered or lightly reworded bullets from the library so the most relevant come first.
3. Run `python3 cv_builder.py <variant> overrides.json Resume_<Company>.pdf --content cv_content.json`, naming the file after the user's name from the content file. Check it is 2 pages; render page images with `pdftoppm -r 45 -png` and look at them.

## 3. Cover letter
If the form accepts one, write 4 to 5 short paragraphs: an opening tied to the role, then one paragraph per top responsibility matched to evidence from `cover_letter.evidence` in the content file, then a close. Follow the writing preferences in the profile and run it through the humanizer skill if available. Save a JSON spec and run `python3 cover_letter.py letter.json Cover_Letter_<Company>.pdf --content cv_content.json`. Keep it to one page.

## 4. Fill the form
1. Read the answer bank located as described in ground-rules.md.
2. Use Claude in Chrome for any form that needs a file upload (`file_upload` with the PDF from the working directory); the built-in browser cannot upload files. Load the chrome-browser skill first.
3. Fill every field. For custom dropdowns, click the field, type a distinctive part of the option and press Enter, then confirm with a screenshot.
4. Collect any question not covered by the answer bank and ask the user with AskUserQuestion, listing the exact options shown on the form.
5. Take screenshots of the filled form top to bottom and check every answer.
6. Log every answer as it will be submitted with `app_record.py answer <id> "<question>" "<answer>" --source bank|user|written` (bank: from the answer bank; user: the user gave it for this form; written: drafted for this form). Save long answers and essays with `app_record.py essay`. Log the salary figure with `set <id> salary_asked=...` and the CV version with `set <id> cv_variant=...`.

## 5. Submit and record
1. Submit only after the user's approval. Confirm the confirmation page or message.
2. Copy the files sent into the record (`app_record.py file <id> Resume_<Company>.pdf --kind cv`, and `--kind cover_letter`), set `status=Applied`, and add an event with the confirmation (for example "Confirmation page shown" or "Confirmation email received").
3. Update the tracker row: Status "Applied", next step "Wait; network with team; follow up in about 10 days", last activity today. Add the row if missing.
4. Send the user the final CV and cover letter PDFs with SendUserFile, and offer to start networking at that company with the job-network skill.
5. If the user gave a new standing answer, offer to add it to the answer bank.
