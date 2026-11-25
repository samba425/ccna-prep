#!/usr/bin/env python3
"""Reads the PDFs in CCNALEARN/stuff and writes notes-data/lessons.js and notes-data/decks.js.

Needs: pip install pypdf cryptography   (the lesson PDFs are AES-encrypted with an empty password)
Run from anywhere:  python3 tools/build_notes.py
"""
import json, os, re, sys
from pypdf import PdfReader

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
STUFF = os.path.abspath(os.path.join(APP, "..", "..", "stuff"))
OUT = os.path.join(APP, "notes-data")
os.makedirs(OUT, exist_ok=True)

PROMPT = re.compile(r"^[A-Za-z][\w\-.]*(\((?:config|config-[\w\-/.]+)\))?[#>]")
CONNECT = {"and", "or", "the", "a", "an", "to", "of", "for", "in", "on", "with", "by", "as", "is", "are", "that",
           "which", "from", "at", "be", "can", "will", "it", "its", "this", "their", "when", "if", "than", "into"}
CLI_START = "\u0001"
TITLE = "\u0002"


def read_pages(path):
    r = PdfReader(path)
    return [(p.extract_text() or "") for p in r.pages]


def noise(line):
    s = line.strip()
    if not s:
        return True
    if re.fullmatch(r"[\d\s.\-–/:,]+", s):               # numbers, IPs, lone dashes
        return True
    if len(s) < 14 and not re.search(r"[a-z]{3}", s) and not PROMPT.match(s):   # L7, FE1/0, PC1
        return True
    if re.fullmatch(r"(FE|Fa|Gi|G|Eth|Se|S|E|F)\s?\d+(/\d+)*(\s+(FE|Fa|Gi|G|Eth|Se|S|E|F)\s?\d+(/\d+)*)*", s):
        return True
    return False


def clean_page(text):
    raw = [l.rstrip() for l in text.replace("\r", "").split("\n")]
    items, cli, para = [], False, []
    title_done = False

    def flush():
        nonlocal para
        if para:
            items.append(" ".join(x.strip() for x in para).replace("  ", " "))
            para = []

    for i, l in enumerate(raw):
        s = l.strip()
        if not s:
            continue
        if PROMPT.match(s):
            flush(); cli = True
            items.append(CLI_START + s)
            continue
        if cli:
            words = s.split()
            prosey = len(words) >= 9 and s[0].isupper() and not re.search(r"\d+\.\d+\.\d+|\s{2,}", s)
            if not prosey:
                items.append(CLI_START + l.rstrip())
                continue
            cli = False
        if noise(s):
            continue
        if not title_done:
            title_done = True
            if len(s) < 80 and not re.search(r"[.]$", s):
                flush(); items.append(TITLE + s); continue
        if para:
            prev = para[-1].strip()
            last = prev.split()[-1].lower().strip(",") if prev.split() else ""
            join = (not re.search(r"[.:;?!]$", prev)) and (re.match(r"[a-z(\d]", s) or last in CONNECT or prev.endswith(","))
            if not join:
                flush()
        para.append(s)
    flush()
    return items


def chapter_of(name):
    m = re.match(r"(\d{2})(?:-(\d{2}[a-z]?))?", name)
    return int(m.group(1)), (m.group(2) or "") if m else (None, "")


def lessons():
    out = []
    base = os.path.join(STUFF, "Cisco-CCNA-200-301-The-Complete-Guide-to-Getting-Certified", "Study Notes")
    for dp, _, fn in os.walk(base):
        for f in sorted(fn):
            if not f.lower().endswith(".pdf"):
                continue
            m = re.match(r"(\d{2})-(\d{2}[a-z]?)\s+(.*)\.pdf$", f)
            if not m:
                continue
            ch, num, title = int(m.group(1)), m.group(2), m.group(3).strip()
            full = os.path.join(dp, f)
            try:
                pages = read_pages(full)
            except Exception as e:                      # pragma: no cover
                print("skip", f, e, file=sys.stderr)
                continue
            cleaned = [clean_page(p) for p in pages]
            out.append({
                "id": f"{ch:02d}-{num}", "ch": ch, "t": title.replace("  ", " "), "n": len(pages),
                                "p": [c for c in cleaned if c],
            })
    out.sort(key=lambda x: x["id"])
    return out


def decks():
    out = []
    for n in range(1, 10):
        fn = [f for f in os.listdir(STUFF) if f.startswith(f"CCNA_Module_{n}_")][0]
        pages = read_pages(os.path.join(STUFF, fn))
        title = re.sub(r"^CCNA_Module_\d+_|\+Presentation\+Slides\.pdf$", "", fn).replace("_", " ").replace("+", " ")
        toc = []
        buf = pages[1] if len(pages) > 1 else ""
        # section titles from the "Topics" slide: "5.1 Introducing the Router" (titles may wrap onto the next line)
        lines = [l.strip() for l in buf.split("\n") if l.strip() and l.strip() != "Topics"]
        for l in lines:
            m = re.match(rf"({n}\.\d+)\s+(.*)", l)
            if m:
                toc.append([m.group(1), m.group(2)])
            elif toc:
                toc[-1][1] += " " + l
        secs = []
        for sid, st in toc:
            st = re.sub(r"\s+", " ", st).strip()
            start = None
            key = sid + " "
            for pi, p in enumerate(pages[2:], start=3):
                first = " ".join(p.strip().split("\n")[:2])
                if first.startswith(sid + " ") or first.startswith(sid + "\n"):
                    start = pi
                    break
            secs.append({"id": sid, "t": st, "p": start})
        # slide headings for in-deck search: first line of each page
        heads = []
        for pi, p in enumerate(pages, start=1):
            first = next((l.strip() for l in p.split("\n") if l.strip()), "")
            if first and len(first) < 90:
                heads.append([pi, first])
        out.append({"n": n, "t": title, "f": fn, "pages": len(pages), "sections": secs, "heads": heads})
    return out


def write(name, var, data):
    path = os.path.join(OUT, name)
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("/* generated by tools/build_notes.py - do not edit */\nwindow.%s=" % var)
        json.dump(data, fh, ensure_ascii=False, separators=(",", ":"))
        fh.write(";\n")
    print(name, os.path.getsize(path) // 1024, "KB")


if __name__ == "__main__":
    # Author-only tool: needs the course PDFs in CCNALEARN/stuff. The generated lessons.js holds plain text only
    # (no PDF paths). Slide decks are no longer used by the app.
    L = lessons()
    write("lessons.js", "CCNA_LESSONS", L)
    print(len(L), "lessons")
