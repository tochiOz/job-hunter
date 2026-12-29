"""Generate tailored CV PDFs from a content file.

Usage:
  python3 cv_builder.py <variant> [overrides.json] [out.pdf] [--content path/to/cv_content.json]

The content file holds contact details, jobs, a bullet library, CV variants, projects,
certifications, education and languages. setup/index.html edits it in a form. See config/cv_content.example.json. By default it is read from
config/cv_content.json next to this script's parent folder.

overrides.json may replace "headline", "summary", "skills" ([[group, text], ...]) or
"bullets" ({job_key: ["bullet text", ...]}) for a single application.
Requires wkhtmltopdf.
"""
import json, subprocess, sys, html, os

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONTENT = os.path.join(HERE, "..", "config", "cv_content.json")

CSS = """
body{font-family:"Carlito","Lato",Arial,sans-serif;font-size:13.3pt;color:#222;line-height:1.3;margin:0}
h1{text-align:center;color:#1f3864;font-size:25pt;margin:0;letter-spacing:.5px}
.sub{text-align:center;font-weight:bold;font-size:14pt;margin:2px 0}
.contact{text-align:center;font-size:12.2pt;margin-bottom:4px}
a{color:#1155cc}
h2{color:#1f3864;font-size:14pt;margin:12px 0 5px;border-bottom:1.5px solid #1f3864;padding-bottom:2px;text-transform:uppercase}
table.r{width:100%;border-collapse:collapse;margin-top:8px}table.r td{padding:0;vertical-align:top}
td.d{text-align:right;font-style:italic;white-space:nowrap}
ul{margin:3px 0 0;padding-left:30px}li{margin:1px 0}
p{margin:2px 0}.edu{margin-top:5px}
"""

def e(s): return html.escape(s)

def load_content(path=None):
    with open(path or DEFAULT_CONTENT, encoding="utf-8") as f:
        return json.load(f)

def build(content, variant, overrides=None):
    v = json.loads(json.dumps(content["variants"][variant]))
    overrides = overrides or {}
    for k in ("headline", "summary", "skills"):
        if k in overrides: v[k] = overrides[k]
    custom = overrides.get("bullets", {})
    c, jobs, lib = content["contact"], content["jobs"], content["bullets"]
    links = " &nbsp;|&nbsp; ".join(f"<a href='https://{c[k]}'>{c[k]}</a>" for k in ("linkedin", "github") if c.get(k))
    out = [f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>",
           f"<h1>{e(c['name'])}</h1><div class='sub'>{e(v['headline'])}</div>",
           f"<div class='contact'>{e(c.get('address',''))} &nbsp;|&nbsp; {e(c['phone'])} &nbsp;|&nbsp; {e(c['email'])}<br>{links}</div>",
           "<h2>Professional Summary</h2>", f"<p>{e(v['summary'])}</p>", "<h2>Technical Skills</h2>"]
    out += [f"<p><b>{e(k)}:</b> {e(val)}</p>" for k, val in v["skills"]]
    out.append("<h2>Professional Experience</h2>")
    for key, bullets in v["jobs"]:
        j = jobs[key]
        out.append(f"<table class='r'><tr><td><b>{e(j['title'])} — {e(j['company'])}, {e(j['loc'])}</b></td><td class='d'>{e(j['dates'])}</td></tr></table><ul>")
        out += [f"<li>{e(t)}</li>" for t in (custom.get(key) or [lib[b] for b in bullets])]
        out.append("</ul>")
    proj = [content.get("projects", {}).get(k) for k in v.get("projects", [])]
    proj = [x for x in proj if x]
    if proj:
        out.append("<h2>Selected Projects</h2><ul>")
        out += [f"<li><b>{e(x['name'])}</b>" + (f" (<a href='https://{e(x['link'])}'>{e(x['link'])}</a>)" if x.get("link") else "") + f". {e(x.get('text', ''))}</li>" for x in proj]
        out.append("</ul>")
    if content.get("certifications"):
        out.append("<h2>Certifications</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in content["certifications"]) + "</ul>")
    out.append("<h2>Education</h2>")
    for deg, d, sch in content.get("education", []):
        out.append(f"<table class='r edu'><tr><td><b>{e(deg)}</b></td><td class='d'>{e(d)}</td></tr></table><p>{e(sch)}</p>")
    if content.get("languages"):
        out.append("<h2>Language Competencies</h2><ul>" + "".join(f"<li>{e(x)}</li>" for x in content["languages"]) + "</ul>")
    out.append("</body></html>")
    return "\n".join(out)

def render(content, variant, out_pdf, overrides=None):
    h = os.path.splitext(out_pdf)[0] + ".html"
    with open(h, "w", encoding="utf-8") as f:
        f.write(build(content, variant, overrides))
    subprocess.run(["wkhtmltopdf", "-q", "--disable-smart-shrinking", "-s", "Letter", "-T", "12mm", "-B", "12mm",
                    "-L", "14mm", "-R", "14mm", h, out_pdf], stderr=subprocess.DEVNULL, check=False)
    return out_pdf

if __name__ == "__main__":
    args = sys.argv[1:]
    content_path = None
    if "--content" in args:
        i = args.index("--content"); content_path = args[i + 1]; del args[i:i + 2]
    variant = args[0]
    ov = next((json.load(open(a)) for a in args[1:] if a.endswith(".json")), None)
    out = next((a for a in args[1:] if a.endswith(".pdf")), f"Resume_{variant}.pdf")
    print(render(load_content(content_path), variant, out, ov))
