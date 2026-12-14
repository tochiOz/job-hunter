"""Cover letter generator matching the CV style.

Usage:
  python3 cover_letter.py letter.json out.pdf [--content path/to/cv_content.json]

letter.json: {"company": "...", "role": "...", "greeting": "Dear ... Hiring Team,",
              "paragraphs": ["opening tied to the role", "evidence for responsibility 1", "...", "close"]}

Write each paragraph per application from the posting's responsibilities, drawing only on the
"cover_letter.evidence" library in the content file (config/cv_content.json by default).
Requires wkhtmltopdf.
"""
import json, sys, html, subprocess, datetime, os

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_CONTENT = os.path.join(HERE, "..", "config", "cv_content.json")

CSS = """body{font-family:"Carlito",Arial,sans-serif;font-size:14.5pt;color:#222;line-height:1.45;margin:0}
h1{color:#1f3864;font-size:22pt;margin:0}.c{font-size:13pt;margin:2px 0 18px;color:#444}p{margin:0 0 11px}"""

def render(spec, out_pdf, content):
    cl = content["cover_letter"]
    today = datetime.date.today().strftime("%B %d, %Y").replace(" 0", " ")
    body = "".join(f"<p>{html.escape(p)}</p>" for p in spec["paragraphs"])
    greeting = spec.get("greeting", f"Dear {spec['company']} Hiring Team,")
    doc = (f"<!DOCTYPE html><html><head><meta charset='utf-8'><style>{CSS}</style></head><body>"
           f"<h1>{html.escape(cl['signature'])}</h1><div class='c'>{html.escape(cl['contact_line'])}</div>"
           f"<p>{today}</p><p>{html.escape(greeting)}</p>{body}"
           f"<p>Thank you,<br>{html.escape(cl['signature'])}</p></body></html>")
    h = os.path.splitext(out_pdf)[0] + ".html"
    with open(h, "w", encoding="utf-8") as f:
        f.write(doc)
    subprocess.run(["wkhtmltopdf", "-q", "--disable-smart-shrinking", "-s", "Letter", "-T", "20mm", "-B", "18mm",
                    "-L", "20mm", "-R", "20mm", h, out_pdf], stderr=subprocess.DEVNULL)
    return out_pdf

if __name__ == "__main__":
    args = sys.argv[1:]
    content_path = DEFAULT_CONTENT
    if "--content" in args:
        i = args.index("--content"); content_path = args[i + 1]; del args[i:i + 2]
    with open(content_path, encoding="utf-8") as f:
        content = json.load(f)
    with open(args[0], encoding="utf-8") as f:
        spec = json.load(f)
    print(render(spec, args[1], content))
