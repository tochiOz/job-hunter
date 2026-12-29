/* Job Hunter setup: autofill from a resume or from LinkedIn.

   Sources, all read inside the browser (nothing is uploaded):
   - Resume as PDF, Word (.docx) or plain text
   - LinkedIn profile "Save to PDF" file
   - LinkedIn data export (.zip, or the CSV files inside it)

   Every source is turned into one "draft" with the same shape, which the
   page shows for review before anything is applied. Parsing is heuristic:
   the user checks the result in each tab.
*/
"use strict";
(function(){

/* ------------------------------ small zip reader ------------------------------ */
// Reads stored and deflated entries using the browser's DecompressionStream.
async function unzip(buf){
  const dv = new DataView(buf), u8 = new Uint8Array(buf);
  let eocd = -1;
  for(let i = u8.length - 22; i >= Math.max(0, u8.length - 65557); i--){ if(dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; } }
  if(eocd < 0) throw new Error("not a zip file");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = {};
  const dec = new TextDecoder();
  for(let n = 0; n < count; n++){
    if(dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const name = dec.decode(u8.subarray(p + 46, p + 46 + nlen));
    p += 46 + nlen + xlen + clen;
    if(name.endsWith("/")) continue;
    out[name] = async () => {
      const lnlen = dv.getUint16(local + 26, true), lxlen = dv.getUint16(local + 28, true);
      const start = local + 30 + lnlen + lxlen;
      const data = u8.subarray(start, start + csize);
      if(method === 0) return data;
      if(method !== 8) throw new Error("unsupported compression in " + name);
      if(typeof DecompressionStream === "undefined") throw new Error("this browser cannot open zip files; unzip it and drop the files instead");
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    };
  }
  return out;
}
const utf8 = b => new TextDecoder("utf-8").decode(b);

/* ------------------------------ text extraction ------------------------------ */
let pdfReady;
function loadScript(src){ return new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => bad(new Error("could not load " + src)); document.head.append(s); }); }
function loadPdfJs(){
  if(!pdfReady){
    // The worker script runs on the page itself, so this also works when the page is opened from disk.
    pdfReady = loadScript("vendor/pdf.worker.min.js").then(() => loadScript("vendor/pdf.min.js")).then(() => {
      if(!window.pdfjsLib) throw new Error("PDF reader did not load");
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js";
      return window.pdfjsLib;
    });
  }
  return pdfReady;
}

// Returns pages of positioned text items, so callers can rebuild lines and columns.
async function pdfItems(buf){
  const lib = await loadPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const pages = [];
  for(let i = 1; i <= doc.numPages; i++){
    const page = await doc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const tc = await page.getTextContent();
    pages.push({ width: vp.width, items: tc.items.filter(it => it.str && it.str.trim()).map(it => ({ str: it.str, x: it.transform[4], y: it.transform[5], w: it.width, h: Math.abs(it.transform[3]) || 10 })) });
  }
  return pages;
}
function itemsToLines(items){
  const sorted = items.slice().sort((a, b) => (b.y - a.y) || (a.x - b.x));
  const lines = [];
  for(const it of sorted){
    const last = lines[lines.length - 1];
    if(last && Math.abs(last.y - it.y) <= Math.max(2, it.h * 0.4)){
      const gap = it.x - (last.xEnd);
      last.text += (gap > it.h * 1.5 ? "   " : (gap > 0.5 && !/\s$/.test(last.text) && !/^\s/.test(it.str) ? " " : "")) + it.str;
      last.xEnd = it.x + it.w;
    } else lines.push({ y: it.y, x: it.x, xEnd: it.x + it.w, text: it.str, h: it.h });
  }
  return lines.map(l => ({ text: l.text.replace(/\s+$/, ""), x: l.x, h: l.h }));
}
function docxText(xml){
  const lines = [];
  for(const p of xml.split(/<w:p[ >]/).slice(1)){
    const isList = /<w:numPr>/.test(p);
    const text = (p.match(/<w:t[^>]*>[^<]*<\/w:t>|<w:tab\/>/g) || []).map(s => s === "<w:tab/>" ? "\t" : s.replace(/<[^>]+>/g, "")).join("")
      .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    if(text.trim()) lines.push((isList ? "• " : "") + text.trim());
  }
  return lines;
}

/* ------------------------------ shared patterns ------------------------------ */
const MONTH = "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\\.?";
const DATE = `(?:${MONTH}\\s+\\d{4}|\\d{1,2}\\/\\d{4}|\\d{4})`;
const RANGE_RE = new RegExp(`(${DATE})\\s*(?:–|—|-|to|until)\\s*(${DATE}|present|current|now|today)`, "i");
const BULLET_RE = /^\s*(?:[•●▪◦‣∙·*]|[-–]\s)\s*/;
const EMAIL_RE = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/;
const LINKEDIN_RE = /(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+\/?/i;
const GITHUB_RE = /(?:https?:\/\/)?github\.com\/[\w-]+/i;
const HEADINGS = [
  ["summary", /^(professional\s+)?(summary|profile|about( me)?|objective|career summary)$/],
  ["skills", /^(technical\s+|core\s+|key\s+)?(skills|competencies|technologies|tech stack|skills (and|&) tools|top skills)$/],
  ["experience", /^(professional\s+|work\s+|relevant\s+)?(experience|employment( history)?|work history|career history)$/],
  ["education", /^(education|education (and|&) training|academic background)$/],
  ["certifications", /^(certifications?|licenses?( (and|&) certifications)?|certificates)$/],
  ["languages", /^(languages?|language competenc(y|ies))$/],
  ["projects", /^(selected\s+|personal\s+|side\s+)?projects$/],
  ["contact", /^(contact|contact (info|information|details))$/],
  ["other", /^(honors?( (and|&) awards)?|awards|publications|volunteer(ing| experience)?|interests|references|achievements)$/],
];
function headingOf(line){
  const t = line.trim().replace(/[:：]$/, "").toLowerCase().replace(/\s+/g, " ");
  if(!t || t.split(" ").length > 5) return null;
  for(const [k, re] of HEADINGS) if(re.test(t)) return k;
  return null;
}
const clean = s => (s || "").replace(/\s+/g, " ").trim();
const stripBullet = s => s.replace(BULLET_RE, "").trim();
const bare = u => (u || "").replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
function normDates(a, b){
  const fix = s => { s = clean(s); if(/^(present|current|now|today)$/i.test(s)) return "Present"; return s.replace(new RegExp("^(" + MONTH + ")", "i"), m => m[0].toUpperCase() + m.slice(1).toLowerCase()); };
  return fix(a) + " – " + fix(b);
}
function emptyDraft(source){
  return { source, contact: {}, profile: {}, answers: {}, headline: "", summary: "", skills: [], jobs: [], education: [], certifications: [], languages: [], projects: [] };
}
function contactFrom(text, d){
  const em = text.match(EMAIL_RE); if(em) d.contact.email = em[0];
  const li = text.match(LINKEDIN_RE); if(li) d.contact.linkedin = bare(li[0]);
  const gh = text.match(GITHUB_RE); if(gh) d.contact.github = bare(gh[0]);
  const ph = text.replace(LINKEDIN_RE, "").replace(GITHUB_RE, "").match(PHONE_RE); if(ph) d.contact.phone = clean(ph[0]);
}

/* ------------------------------ generic resume ------------------------------ */
function splitHeader(h){
  h = clean(h.replace(/[|•]\s*$/, ""));
  let title = h, company = "", loc = "";
  const m = h.match(/^(.*?)\s+(?:—|–|\||@|\bat\b|-)\s+(.*)$/i);
  if(m){ title = m[1]; company = m[2]; }
  else if(h.includes(",")){ const i = h.indexOf(","); title = h.slice(0, i); company = h.slice(i + 1); }
  const c2 = company.match(/^(.*?),\s*(.*)$/);
  if(c2){ company = c2[1]; loc = c2[2]; }
  return { title: clean(title), company: clean(company), loc: clean(loc) };
}
function parseResumeLines(rawLines, source){
  const d = emptyDraft(source);
  const lines = rawLines.map(l => l.replace(/\u00a0/g, " ").replace(/\s+$/, "")).filter(l => l.trim());
  contactFrom(lines.slice(0, 12).join("  ") + "  " + lines.join("  "), d);

  // Name and headline: the first short line that is not contact info or a heading.
  for(let i = 0; i < Math.min(lines.length, 8); i++){
    const t = clean(lines[i]);
    if(!t || EMAIL_RE.test(t) || /\d{3}/.test(t) || headingOf(t) || t.split(" ").length > 6) continue;
    d.contact.name = t;
    const nxt = clean(lines[i + 1] || "");
    if(nxt && !EMAIL_RE.test(nxt) && !headingOf(nxt) && !PHONE_RE.test(nxt) && nxt.length < 140) d.headline = nxt;
    break;
  }
  // Address line: the line holding the phone or email, minus those.
  const contactLine = lines.slice(0, 8).find(l => EMAIL_RE.test(l) || PHONE_RE.test(l));
  if(contactLine){
    const addr = contactLine.split(/\s*[|•·]\s*|\s{3,}/).map(clean).filter(x => x && !EMAIL_RE.test(x) && !PHONE_RE.test(x) && !LINKEDIN_RE.test(x) && !GITHUB_RE.test(x));
    if(addr.length && addr[0].length < 80) d.contact.address = addr[0];
  }

  // Sections.
  const sections = {}; let cur = "header";
  for(const l of lines){
    const h = headingOf(l);
    if(h){ cur = h; sections[cur] = sections[cur] || []; continue; }
    (sections[cur] = sections[cur] || []).push(l);
  }
  if(sections.summary) d.summary = joinWrapped(sections.summary).join(" ");
  if(sections.skills) d.skills = parseSkills(sections.skills);
  if(sections.experience) d.jobs = parseJobs(sections.experience);
  if(sections.education) d.education = parseEducation(sections.education);
  if(sections.certifications) d.certifications = joinWrapped(sections.certifications, "list");
  if(sections.languages) d.languages = joinWrapped(sections.languages, "list");
  if(sections.projects) d.projects = joinWrapped(sections.projects).map(parseProject);
  return d;
}
// Joins lines that a PDF wrapped, using bullets and sentence ends as boundaries.
// mode "list": each line is its own item unless it clearly continues the previous one.
function joinWrapped(lines, mode){
  const out = [];
  for(const raw of lines){
    const l = clean(raw); if(!l) continue;
    const isBullet = BULLET_RE.test(raw);
    const prev = out[out.length - 1];
    const startsItem = /^[A-Z][^:]{1,40}:\s/.test(l) && mode === "skills";
    const cont = /^[a-z(,&]/.test(l) || (mode !== "list" && !/[.:!?)]$/.test(prev || ".") && (prev || "").length > 60);
    if(prev != null && !isBullet && !startsItem && cont) out[out.length - 1] = prev + " " + l;
    else out.push(stripBullet(l));
  }
  return out;
}
function parseSkills(lines){
  const out = [], loose = [];
  for(const l of joinWrapped(lines, "skills")){
    const m = l.match(/^([^:]{2,40}):\s*(.+)$/);
    if(m) out.push([clean(m[1]), clean(m[2])]); else loose.push(l);
  }
  if(loose.length) out.push(["Skills", loose.join(", ").replace(/\s*[•·|]\s*/g, ", ")]);
  return out;
}
function parseJobs(lines){
  const idx = []; lines.forEach((l, i) => { if(RANGE_RE.test(l)) idx.push(i); });
  const jobs = [];
  idx.forEach((i, n) => {
    const m = lines[i].match(RANGE_RE);
    let header = clean(lines[i].replace(RANGE_RE, "").replace(/\(\s*\)\s*$/, "").replace(/[,|(]\s*$/, ""));
    let headStart = i;
    const prevLimit = n ? idx[n - 1] + 1 : 0;
    // If the date sits on its own line, the title and company are on the lines above it.
    const above = [];
    for(let k = i - 1; k >= prevLimit && above.length < 2; k--){
      if(BULLET_RE.test(lines[k]) || /[.;]$/.test(clean(lines[k])) || clean(lines[k]).length > 110) break;
      above.unshift(clean(lines[k])); headStart = k;
    }
    if(n && headStart <= idx[n - 1]) headStart = i;
    let job;
    if(header && /—|–|\||@|\bat\b| - |,/.test(header)) job = splitHeader(header);
    else if(above.length >= 2){ const s = splitHeader(above[1]); job = { title: header || above[0], company: header ? above[1] : s.title, loc: header ? "" : s.company }; if(!header){ const t = splitHeader(above[0]); job.title = t.title; if(!job.company) job.company = t.company; } }
    else if(above.length === 1){ const s = splitHeader(header ? header + " — " + above[0] : above[0]); job = header ? { title: header, company: s.company || above[0], loc: s.loc } : s; }
    else job = splitHeader(header);
    job.dates = normDates(m[1], m[2]);
    job._start = headStart; job._line = i;
    jobs.push(job);
  });
  // Body of each role: from the line after its date to the start of the next role's header.
  jobs.forEach((j, n) => {
    const end = n + 1 < jobs.length ? jobs[n + 1]._start : lines.length;
    let body = lines.slice(j._line + 1, end);
    if(!j.loc && body.length && !BULLET_RE.test(body[0]) && clean(body[0]).length < 50 && /,|remote|hybrid/i.test(body[0]) && !/[.]$/.test(clean(body[0]))){ j.loc = clean(body[0]); body = body.slice(1); }
    j.bullets = joinWrapped(body).filter(b => b.length > 15);
    delete j._start; delete j._line;
  });
  return jobs.filter(j => j.title || j.company);
}
function parseEducation(lines){
  const ls = lines.map(l => stripBullet(clean(l))).filter(Boolean);
  const out = [];
  const DEG = /(bachelor|master|b\.?\s?sc|m\.?\s?sc|b\.?\s?eng|b\.?\s?tech|b\.?\s?a\b|m\.?\s?a\b|mba|ph\.?\s?d|doctor|diploma|certificate|associate|degree|post-?graduate|honou?rs)/i;
  const SCHOOL = /(university|college|institute|school|polytechnic|academy)/i;
  for(let i = 0; i < ls.length; i++){
    const l = ls[i];
    if(!DEG.test(l) && !SCHOOL.test(l)) continue;
    const yr = l.match(new RegExp(`(${DATE})\\s*(?:–|—|-|to)\\s*(${DATE}|present)`, "i")) || l.match(/\b(19|20)\d{2}\b/);
    let dates = yr ? (yr[2] ? normDates(yr[1], yr[2]) : yr[0]) : "";
    let text = clean(l.replace(yr ? yr[0] : "", "").replace(/[·(),]+\s*$/, "").replace(/\(\s*\)/, ""));
    let degree = text, school = "";
    if(DEG.test(text) && SCHOOL.test(text)){ const parts = text.split(/\s*[,—–|·]\s*/); const si = parts.findIndex(p => SCHOOL.test(p)); school = parts.slice(si).join(", "); degree = parts.slice(0, si).join(", ") || text; }
    else if(DEG.test(text)){ const nb = ls[i + 1] || ""; if(SCHOOL.test(nb)){ school = clean(nb.replace(/\b(19|20)\d{2}\b.*$/, "")); if(!dates){ const y2 = nb.match(new RegExp(`(${DATE})\\s*(?:–|—|-|to)\\s*(${DATE}|present)`, "i")); if(y2) dates = normDates(y2[1], y2[2]); } i++; } }
    else { school = text; const nb = ls[i + 1] || ""; if(DEG.test(nb)){ const y2 = nb.match(/\((\d{4})\s*-\s*(\d{4})\)/) || nb.match(new RegExp(`(${DATE})\\s*(?:–|—|-|to)\\s*(${DATE}|present)`, "i")); degree = clean(nb.replace(y2 ? y2[0] : "", "").replace(/[·]+\s*$/, "")); if(y2 && !dates) dates = normDates(y2[1], y2[2]); i++; } else degree = ""; }
    out.push([degree.replace(/\s*·\s*$/, ""), dates, school]);
  }
  return out;
}
function parseProject(l){
  const link = (l.match(/(?:https?:\/\/)?(?:github\.com|gitlab\.com|[\w-]+\.(?:dev|io|app|com))\/[\w\/.-]+/i) || [""])[0];
  let rest = l.replace(link, "").replace(/\(\s*\)/, "").trim();
  const m = rest.match(/^([^.:—–(]{2,60})[.:—–]\s*(.*)$/);
  return { name: clean(m ? m[1] : rest.split(" ").slice(0, 4).join(" ")), link: bare(link), text: clean(m ? m[2] : rest) };
}

/* ------------------------------ LinkedIn profile PDF ------------------------------ */
function isLinkedInPdf(pages){
  const all = pages.map(p => p.items.map(i => i.str).join(" ")).join(" ");
  return /linkedin\.com\/in\//i.test(all) && /\b(Top Skills|Experience)\b/.test(all) && /Page \d+ of \d+/.test(all);
}
function parseLinkedInPdf(pages){
  const d = emptyDraft("LinkedIn profile PDF");
  // LinkedIn puts contact, skills, languages and certifications in a left sidebar on page 1.
  const side = [], main = [];
  pages.forEach((p, pi) => {
    const cut = p.width * 0.33;
    const sideItems = pi === 0 ? p.items.filter(i => i.x < cut) : [];
    const mainItems = p.items.filter(i => !(pi === 0 && i.x < cut));
    side.push(...itemsToLines(sideItems).map(l => l.text));
    main.push(...itemsToLines(mainItems).map(l => l.text).filter(t => !/^Page \d+ of \d+$/.test(clean(t))));
  });
  // LinkedIn wraps long profile URLs onto a second line, e.g. "linkedin.com/in/jane-" + "doe (LinkedIn)".
  const sideJoined = side.reduce((acc, l) => /[-\/]$/.test(acc) ? acc + clean(l) : acc + "  " + clean(l), "");
  contactFrom(sideJoined + "  " + main.join("  "), d);
  // Sidebar sections.
  let cur = "contact"; const sb = {};
  for(const l of side){ const h = headingOf(l) || (/^honors/i.test(l) ? "other" : null); if(h){ cur = h; continue; } (sb[cur] = sb[cur] || []).push(clean(l)); }
  if(sb.skills) d.skills = [["Top skills", sb.skills.join(", ")]];
  if(sb.languages) d.languages = sb.languages.map(l => l.replace(/\s*\((.*)\)\s*$/, " — $1"));
  if(sb.certifications) d.certifications = joinWrapped(sb.certifications, "list");
  // Main column: name, headline, location, then sections.
  const ms = {}; cur = "header";
  for(const l of main){ const h = headingOf(l); if(h){ cur = h; continue; } (ms[cur] = ms[cur] || []).push(l); }
  const head = (ms.header || []).map(clean).filter(Boolean);
  if(head[0]) d.contact.name = head[0];
  if(head[1]) d.headline = head[1];
  if(head[2] && head[2].length < 80) { d.contact.address = head[2]; d.answers.Location = head[2]; }
  if(ms.summary) d.summary = joinWrapped(ms.summary).join(" ");
  if(ms.experience) d.jobs = parseLinkedInJobs(ms.experience.map(clean).filter(Boolean));
  if(ms.education) d.education = parseEducation(ms.education);
  return d;
}
const DURATION_RE = /^(\d+\s+years?)?\s*(\d+\s+months?)?$/i;
const LI_DATES_RE = new RegExp(`^(${DATE})\\s*-\\s*(${DATE}|Present)(?:\\s*\\((.*?)\\))?$`, "i");
function parseLinkedInJobs(lines){
  const idx = []; lines.forEach((l, i) => { if(LI_DATES_RE.test(l)) idx.push(i); });
  const jobs = []; let lastCompany = "";
  idx.forEach((i, n) => {
    const m = lines[i].match(LI_DATES_RE);
    const title = lines[i - 1] || "";
    let company = lines[i - 2] || "", start = i - 2;
    if(DURATION_RE.test(company) && company.trim()){ company = lines[i - 3] || lastCompany; start = i - 3; }
    else if(n && i - 2 <= idx[n - 1] + 1){ company = lastCompany; start = i - 1; }
    lastCompany = company;
    jobs.push({ title: clean(title), company: clean(company), loc: "", dates: normDates(m[1], m[2]), _line: i, _start: start });
  });
  jobs.forEach((j, n) => {
    const end = n + 1 < jobs.length ? jobs[n + 1]._start : lines.length;
    let body = lines.slice(j._line + 1, end);
    if(body.length && body[0].length < 60 && !/[.]$/.test(body[0])){ j.loc = body[0]; body = body.slice(1); }
    j.bullets = joinWrapped(body).filter(b => b.length > 15);
    delete j._line; delete j._start;
  });
  return jobs;
}

/* ------------------------------ LinkedIn data export ------------------------------ */
function parseCsv(text){
  text = text.replace(/^\uFEFF/, "");
  // Some LinkedIn files start with a "Notes:" preamble before the header row.
  const rows = []; let row = [], field = "", q = false;
  for(let i = 0; i < text.length; i++){
    const c = text[i];
    if(q){ if(c === '"'){ if(text[i + 1] === '"'){ field += '"'; i++; } else q = false; } else field += c; }
    else if(c === '"') q = true;
    else if(c === ","){ row.push(field); field = ""; }
    else if(c === "\n" || c === "\r"){ if(c === "\r" && text[i + 1] === "\n") i++; row.push(field); rows.push(row); row = []; field = ""; }
    else field += c;
  }
  if(field || row.length){ row.push(field); rows.push(row); }
  let h = rows.findIndex(r => r.length > 1 && r.some(x => /name|title|number|address/i.test(x)));
  if(h < 0) h = 0;
  const header = rows[h].map(x => x.trim());
  return rows.slice(h + 1).filter(r => r.some(x => x.trim())).map(r => Object.fromEntries(header.map((k, i) => [k, (r[i] || "").trim()])));
}
function splitDescription(t){
  return (t || "").split(/\r?\n|(?:^|\s)[•●▪]\s+/).map(stripBullet).map(clean).filter(x => x.length > 15);
}
function parseLinkedInExport(files){
  const d = emptyDraft("LinkedIn data export");
  const get = re => { const k = Object.keys(files).find(n => re.test(n.split("/").pop())); return k ? parseCsv(files[k]) : []; };
  const prof = get(/^Profile\.csv$/i)[0];
  if(prof){
    d.contact.name = clean([prof["First Name"], prof["Last Name"]].join(" "));
    d.headline = prof["Headline"] || "";
    d.summary = clean(prof["Summary"] || "");
    if(prof["Geo Location"]){ d.contact.address = prof["Geo Location"]; d.answers.Location = prof["Geo Location"]; }
    const sites = prof["Websites"] || "";
    const gh = sites.match(GITHUB_RE); if(gh) d.contact.github = bare(gh[0]);
    // Birth date and other personal fields in Profile.csv are deliberately not imported.
  }
  const email = get(/^Email Addresses\.csv$/i).find(r => /yes/i.test(r["Primary"] || "")) || get(/^Email Addresses\.csv$/i)[0];
  if(email) d.contact.email = email["Email Address"];
  const phone = get(/^PhoneNumbers\.csv$/i)[0]; if(phone && phone["Number"]) d.contact.phone = phone["Number"];
  d.jobs = get(/^Positions\.csv$/i).map(r => ({
    title: r["Title"], company: r["Company Name"], loc: r["Location"] || "",
    dates: (r["Started On"] ? r["Started On"] : "") + " – " + (r["Finished On"] || "Present"),
    bullets: splitDescription(r["Description"])
  }));
  d.education = get(/^Education\.csv$/i).map(r => [clean([r["Degree Name"], r["Notes"] && r["Notes"].length < 60 ? r["Notes"] : ""].filter(Boolean).join(", ")), [r["Start Date"], r["End Date"]].filter(Boolean).join(" – "), r["School Name"]]);
  const skills = get(/^Skills\.csv$/i).map(r => r["Name"]).filter(Boolean);
  if(skills.length) d.skills = [["Skills", skills.join(", ")]];
  d.certifications = get(/^Certifications\.csv$/i).map(r => clean([r["Name"], r["Authority"] ? "(" + r["Authority"] + ")" : "", r["Started On"] ? "— " + r["Started On"] : ""].join(" "))).filter(Boolean);
  d.languages = get(/^Languages\.csv$/i).map(r => clean(r["Name"] + (r["Proficiency"] ? " — " + r["Proficiency"] : ""))).filter(Boolean);
  d.projects = get(/^Projects\.csv$/i).map(r => ({ name: r["Title"], link: bare(r["Url"] || ""), text: clean(r["Description"]) }));
  if(d.contact.linkedin == null && prof && prof["Websites"]){ const li = prof["Websites"].match(LINKEDIN_RE); if(li) d.contact.linkedin = bare(li[0]); }
  return d;
}

/* ------------------------------ entry point ------------------------------ */
async function readSource(file){
  const name = file.name || "file";
  const buf = await file.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 5));
  const isPdf = head[0] === 0x25 && head[1] === 0x50 && head[2] === 0x44 && head[3] === 0x46;
  const isZip = head[0] === 0x50 && head[1] === 0x4b;
  if(isPdf){
    const pages = await pdfItems(buf);
    if(isLinkedInPdf(pages)) return parseLinkedInPdf(pages);
    const lines = pages.flatMap(p => itemsToLines(p.items).map(l => l.text));
    return parseResumeLines(lines, "resume (" + name + ")");
  }
  if(isZip){
    const z = await unzip(buf);
    if(z["word/document.xml"]) return parseResumeLines(docxText(utf8(await z["word/document.xml"]())), "resume (" + name + ")");
    const csvs = {};
    for(const [n, f] of Object.entries(z)) if(/\.csv$/i.test(n)) csvs[n] = utf8(await f());
    if(Object.keys(csvs).length) return parseLinkedInExport(csvs);
    throw new Error("this zip has no resume or LinkedIn files in it");
  }
  const text = utf8(new Uint8Array(buf));
  if(/\.csv$/i.test(name)) return parseLinkedInExport({ [name]: text });
  return parseResumeLines(text.split(/\r?\n/), "resume (" + name + ")");
}
// Several LinkedIn CSV files dropped together are merged into one export.
async function readSources(files){
  const csv = files.filter(f => /\.csv$/i.test(f.name));
  const rest = files.filter(f => !/\.csv$/i.test(f.name));
  const drafts = [];
  if(csv.length){ const map = {}; for(const f of csv) map[f.name] = await f.text(); drafts.push(parseLinkedInExport(map)); }
  for(const f of rest) drafts.push(await readSource(f));
  return drafts;
}

window.JobHunterAutofill = { readSources, readSource, parseResumeLines, parseLinkedInExport, parseCsv, unzip };
})();
