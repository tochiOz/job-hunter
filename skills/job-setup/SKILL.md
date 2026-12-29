---
name: job-setup
description: Set up or refresh the user's job-hunter profile, answer bank and CV content from their resume or LinkedIn. Use when the user says "set up job hunter", "set up from my resume", "fill my profile from LinkedIn", "import my CV", "update my CV content", or attaches a resume or LinkedIn export and asks to use it for applications.
---

# Set up from a resume or LinkedIn

## Ground rules
Read `${CLAUDE_PLUGIN_ROOT}/references/ground-rules.md` first. Use only facts that are in the source or that the user states. Never add a technology, number, title or date that is not there. When something is unclear, leave it empty and list it for the user.

## 1. Get the source
Use whichever the user gives, in this order of preference:
1. **LinkedIn data export** (.zip or its CSV files: Positions, Profile, Education, Skills, Certifications, Languages, Projects). Most accurate. If the user has none, tell them how to get it: LinkedIn Settings, Data privacy, Get a copy of your data, then pick those files. Do not import birth dates or other personal fields from Profile.csv.
2. **Resume** as PDF, Word or text. Read the whole file.
3. **LinkedIn profile.** Ask for the profile URL, or use the one in the existing profile. Open it in the browser the user prefers and read it without clicking Connect, Follow, Message or anything else. Expand "Show all" for experience, education, skills, certifications and languages. If LinkedIn asks to sign in, stop and ask the user to sign in themselves, or to use the "Save to PDF" file from their profile (Resources, then Save to PDF) instead.

If several sources are given, merge them: the export or resume wins for wording of bullets, LinkedIn for dates and titles when they differ, and list every conflict for the user.

## 2. Draft the three files
Find any existing files first (see ground-rules.md) and update them instead of starting over. Keep everything the user already wrote unless the source clearly corrects it, and say what changed.

**cv_content.json** (schema in `${CLAUDE_PLUGIN_ROOT}/config/cv_content.example.json`):
- `contact`: name, address line, phone, email, linkedin and github without `https://`.
- `jobs`: one entry per role, newest first, with a short key per role (for example the company name in lower case).
- `bullets`: every achievement from the source as its own entry, keyed by role (`acme_1`, `acme_2`, ...). Keep the user's wording; only fix obvious typos. Split long paragraphs into bullets at sentence boundaries without changing meaning.
- `variants`: ask the user which kinds of roles they apply for (for example backend, full-stack, AI). Create one version per kind with a headline, a summary built only from source facts, skill groups ordered for that kind of role, and the most relevant bullets per role.
- `projects`, `certifications`, `education` (`[degree, dates, school]`), `languages`.
- `cover_letter.evidence`: 6 to 12 first-person sentences grouped by theme (integrations, leadership, payments, testing, cloud...), each one true and taken from the source.

**answer-bank.md**: fill contact details from the source. Ask the user, in one AskUserQuestion round where possible, for what a resume never says: work authorization, sponsorship, default salary, notice period, hybrid and relocation, background-check consent. Leave optional self-identification empty unless the user gives answers.

**profile.md**: name and city, level and years, core stack, strongest story and other highlights from the source. Ask for target roles, locations, pay floor and companies to skip if they are not known.

## 3. Save and review
1. Show a short summary: roles found, bullets per role, versions created, and every field left empty or in conflict.
2. After the user agrees, write the files to `${CLAUDE_PLUGIN_ROOT}/config/` if that folder is writable, otherwise to the Claude Project under `claude/job-hunter/`, otherwise send them as files.
3. Tell the user they can open `setup/index.html` in the plugin folder, drop the files on it, and review or edit everything tab by tab. The page can also autofill from a resume or LinkedIn on its own.
4. Build one CV from the main version with `scripts/cv_builder.py` as a check, confirm it is 2 pages, and look at the page images.
