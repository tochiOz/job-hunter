#!/usr/bin/env python3
"""Keep a record of every application: the posting, the files sent and every answer given.

Records live in one folder per application under the records folder
(default: ./applications, or $JOB_HUNTER_RECORDS). Each folder holds
record.json, record.md (a readable copy), posting.md and copies of the
CV, cover letter and any other files sent.

Usage:
  app_record.py new --company Acme --role "Senior Engineer" [--link URL] [--platform Greenhouse]
                    [--location ...] [--pay ...] [--posting posting.txt]
  app_record.py answer <id> "Question" "Answer" [--source bank|user|written]
  app_record.py essay  <id> "Question" essay.txt
  app_record.py file   <id> path/to/Resume.pdf [--kind cv|cover_letter|other]
  app_record.py set    <id> key=value [key=value ...]     (dotted keys allowed, e.g. posting.pay=...)
  app_record.py event  <id> "Recruiter screen booked for Jan 5" [--date 2027-01-05]
  app_record.py show   <id>
  app_record.py find   <text>          (matches company or role)
  app_record.py list

<id> is the folder name or any unique part of it (for example the company name).
"""
import argparse, datetime as dt, json, os, re, shutil, sys

def root(args):
    return os.path.abspath(args.records or os.environ.get("JOB_HUNTER_RECORDS") or "applications")

def slug(s):
    return re.sub(r"[^A-Za-z0-9]+", "-", s).strip("-").lower()[:40] or "x"

def today():
    return dt.date.today().isoformat()

def resolve(base, ident):
    if not os.path.isdir(base):
        sys.exit(f"No records folder at {base}")
    dirs = sorted(d for d in os.listdir(base) if os.path.isfile(os.path.join(base, d, "record.json")))
    if ident in dirs:
        return os.path.join(base, ident)
    hits = [d for d in dirs if slug(ident) in d]
    if len(hits) == 1:
        return os.path.join(base, hits[0])
    if not hits:
        sys.exit(f"No record matches '{ident}'")
    sys.exit("Several records match; use the full folder name:\n  " + "\n  ".join(hits))

def load(folder):
    with open(os.path.join(folder, "record.json"), encoding="utf-8") as f:
        return json.load(f)

def save(folder, rec):
    rec["updated"] = today()
    with open(os.path.join(folder, "record.json"), "w", encoding="utf-8") as f:
        json.dump(rec, f, indent=2, ensure_ascii=False)
    with open(os.path.join(folder, "record.md"), "w", encoding="utf-8") as f:
        f.write(render(rec))

def render(r):
    p = r.get("posting", {})
    L = [f"# {r['company']}: {r['role']}", ""]
    for k, v in [("Status", r.get("status")), ("Created", r.get("created")), ("Applied", r.get("applied")),
                 ("Link", r.get("link")), ("Platform", r.get("platform")), ("Location", p.get("location")),
                 ("Posted pay", p.get("pay")), ("Salary asked", r.get("salary_asked")),
                 ("CV version", r.get("cv_variant"))]:
        if v:
            L.append(f"- {k}: {v}")
    if r.get("files"):
        L += ["", "## Files sent"] + [f"- {f['kind']}: {f['name']}" for f in r["files"]]
    for key, title in [("requirements", "Requirements"), ("responsibilities", "Responsibilities")]:
        if p.get(key):
            L += ["", f"## {title}"] + [f"- {x}" for x in p[key]]
    if r.get("answers"):
        L += ["", "## Answers given", "", "| Question | Answer | Source |", "|---|---|---|"]
        for a in r["answers"]:
            esc = lambda s: str(s).replace("|", "\\|").replace("\n", "<br>")
            L.append(f"| {esc(a['q'])} | {esc(a['a'])} | {a.get('source','')} |")
    for e in r.get("essays", []):
        L += ["", f"## Essay: {e['q']}", "", e["text"]]
    if r.get("events"):
        L += ["", "## Timeline"] + [f"- {e['date']}: {e['text']}" for e in r["events"]]
    if r.get("notes"):
        L += ["", "## Notes", "", r["notes"]]
    return "\n".join(L) + "\n"

def cmd_new(a):
    base = root(a); os.makedirs(base, exist_ok=True)
    name = f"{today()}_{slug(a.company)}_{slug(a.role)}"
    folder = os.path.join(base, name); n = 2
    while os.path.exists(folder):
        folder = os.path.join(base, f"{name}-{n}"); n += 1
    os.makedirs(folder)
    rec = {"company": a.company, "role": a.role, "link": a.link or "", "platform": a.platform or "",
           "status": "Preparing", "created": today(), "applied": "", "cv_variant": "", "salary_asked": "",
           "posting": {"location": a.location or "", "pay": a.pay or "", "requirements": [], "responsibilities": []},
           "files": [], "answers": [], "essays": [], "events": [], "notes": ""}
    if a.posting:
        shutil.copyfile(a.posting, os.path.join(folder, "posting.md"))
        rec["posting"]["text_file"] = "posting.md"
    save(folder, rec)
    print(folder)

def cmd_answer(a):
    folder = resolve(root(a), a.id); rec = load(folder)
    for x in rec["answers"]:
        if x["q"].strip().lower() == a.question.strip().lower():
            x.update(a=a.answer, source=a.source); break
    else:
        rec["answers"].append({"q": a.question, "a": a.answer, "source": a.source})
    save(folder, rec); print(f"{len(rec['answers'])} answers")

def cmd_essay(a):
    folder = resolve(root(a), a.id); rec = load(folder)
    with open(a.textfile, encoding="utf-8") as f:
        text = f.read().strip()
    rec["essays"] = [e for e in rec["essays"] if e["q"] != a.question] + [{"q": a.question, "text": text}]
    save(folder, rec); print("saved")

def cmd_file(a):
    folder = resolve(root(a), a.id); rec = load(folder)
    name = os.path.basename(a.path)
    shutil.copyfile(a.path, os.path.join(folder, name))
    rec["files"] = [f for f in rec["files"] if f["name"] != name] + [{"kind": a.kind, "name": name}]
    save(folder, rec); print(os.path.join(folder, name))

def cmd_set(a):
    folder = resolve(root(a), a.id); rec = load(folder)
    for kv in a.pairs:
        if "=" not in kv:
            sys.exit(f"Expected key=value, got {kv}")
        k, v = kv.split("=", 1); cur = rec; parts = k.split(".")
        for p in parts[:-1]:
            cur = cur.setdefault(p, {})
        if parts[-1] in ("requirements", "responsibilities"):
            v = [x.strip() for x in v.split(";") if x.strip()]
        cur[parts[-1]] = v
        if k == "status" and v.lower() == "applied" and not rec.get("applied"):
            rec["applied"] = today()
    save(folder, rec); print("saved")

def cmd_event(a):
    folder = resolve(root(a), a.id); rec = load(folder)
    rec["events"].append({"date": a.date or today(), "text": a.text})
    save(folder, rec); print("saved")

def cmd_show(a):
    print(render(load(resolve(root(a), a.id))))

def rows(base):
    if not os.path.isdir(base):
        return []
    out = []
    for d in sorted(os.listdir(base)):
        f = os.path.join(base, d, "record.json")
        if os.path.isfile(f):
            with open(f, encoding="utf-8") as fh:
                out.append((d, json.load(fh)))
    return out

def cmd_list(a):
    for d, r in rows(root(a)):
        print(f"{d}\t{r.get('status','')}\t{r['company']}\t{r['role']}")

def cmd_find(a):
    t = a.text.lower()
    for d, r in rows(root(a)):
        if t in r["company"].lower() or t in r["role"].lower():
            print(f"{d}\t{r.get('status','')}\t{r['company']}\t{r['role']}")

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--records", help="records folder (default ./applications or $JOB_HUNTER_RECORDS)")
    sp = ap.add_subparsers(dest="cmd", required=True)
    p = sp.add_parser("new"); p.add_argument("--company", required=True); p.add_argument("--role", required=True)
    for o in ("link", "platform", "location", "pay", "posting"):
        p.add_argument("--" + o)
    p.set_defaults(fn=cmd_new)
    p = sp.add_parser("answer"); p.add_argument("id"); p.add_argument("question"); p.add_argument("answer")
    p.add_argument("--source", default="bank", choices=["bank", "user", "written"]); p.set_defaults(fn=cmd_answer)
    p = sp.add_parser("essay"); p.add_argument("id"); p.add_argument("question"); p.add_argument("textfile"); p.set_defaults(fn=cmd_essay)
    p = sp.add_parser("file"); p.add_argument("id"); p.add_argument("path")
    p.add_argument("--kind", default="other", choices=["cv", "cover_letter", "other"]); p.set_defaults(fn=cmd_file)
    p = sp.add_parser("set"); p.add_argument("id"); p.add_argument("pairs", nargs="+"); p.set_defaults(fn=cmd_set)
    p = sp.add_parser("event"); p.add_argument("id"); p.add_argument("text"); p.add_argument("--date"); p.set_defaults(fn=cmd_event)
    p = sp.add_parser("show"); p.add_argument("id"); p.set_defaults(fn=cmd_show)
    p = sp.add_parser("find"); p.add_argument("text"); p.set_defaults(fn=cmd_find)
    p = sp.add_parser("list"); p.set_defaults(fn=cmd_list)
    a = ap.parse_args(); a.fn(a)

if __name__ == "__main__":
    main()
