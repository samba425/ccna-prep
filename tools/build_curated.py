#!/usr/bin/env python3
"""Bundles notes-src/*.md (curated chapters), notes-src/cheats.md and the study plan into notes-data/notes.js.

No third-party packages needed.   Run from anywhere:  python3 tools/build_curated.py

Chapter file format (notes-src/NN.md):
    ---
    title: ...            summary: ...         subs: id1, id2        viz: [ {json spec}, ... ]
    ---
    ## Must know          -> bullets / text      (stored as `must`)
    ## Exam traps         -> bullets             (stored as `traps`)
    ## Quick check        -> "? question", "- option" (a leading * marks the answer), "> explanation"
    ## anything else      -> stored as an ordinary section
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
APP = os.path.dirname(HERE)
SRC = os.path.join(APP, "notes-src")
OUT = os.path.join(APP, "notes-data", "notes.js")

TOPICS = json.load(open(os.path.join(APP, "data", "topics.json")))
SUB_IDS = {s["id"] for d in TOPICS["domains"] for s in d["subtopics"]}
VIZ = set()
for f in ("visualizations.js", "visualizations2.js"):
    src = open(os.path.join(APP, "assets", "js", f), encoding="utf-8").read()
    VIZ |= {a or b for a, b in re.findall(r"V\.types(?:\.(\w+)|\['([\w-]+)'\])\s*=", src)}

PARTS = [
    ("Get started", "Set up a lab and learn to drive the Cisco CLI.", [2, 4]),
    ("Network fundamentals", "Models, protocols, addressing, subnetting and how a packet really travels.", [3, 5, 6, 7, 8, 9, 10, 11, 12]),
    ("Device skills", "Everyday configuration, management and a method for troubleshooting.", [14, 15, 13, 18]),
    ("Routing", "How routers choose paths: static, dynamic, OSPF and first-hop redundancy.", [16, 17, 19, 20, 24]),
    ("Switching and wireless", "VLANs, trunks, STP, EtherChannel, inter-VLAN routing and Wi-Fi.", [21, 22, 25, 26, 37]),
    ("IP services", "DHCP, NAT, monitoring and quality of service.", [23, 29, 34, 35]),
    ("Security", "Threats, switch security, ACLs and device hardening.", [27, 28, 32, 33]),
    ("WAN, IPv6 and cloud", "Connecting sites, the next-generation address space and cloud models.", [30, 31, 36]),
    ("Automation and AI", "APIs, controllers, configuration tools and AI in operations.", [38, 39]),
]

# From the course study plan (CCNA Study Plan 200-301 v1.1). (label, chapters, minutes, lab?)
PLAN = [
    ("Week 1", "Foundations", [
        ("Sections 1 and 2: welcome, then install Packet Tracer", [2], 50), ("Sections 3 and 4, then the lab exercise", [3, 4], 90),
        ("Sections 5 and 6", [5, 6], 70), ("Sections 7 and 8", [7, 8], 120), ("Sections 9, 10 and 11, then the labs", [9, 10, 11], 50),
        ("Section 12, then the labs", [12], 60), None]),
    ("Week 2", "Devices and routing basics", [
        ("Sections 13 and 14, then the labs", [13, 14], 75), ("Section 15, then the labs", [15], 50), ("Section 16, then the labs", [16], 65),
        ("Section 17", [17], 140), ("Section 17 labs", [17], 0), ("Sections 18 and 19, then the labs", [18, 19], 65), None]),
    ("Week 3", "OSPF, VLANs and redundancy", [
        ("Section 20, first two hours", [20], 120), ("Rest of section 20, then the labs", [20], 30), ("Section 21", [21], 95),
        ("Sections 22 and 23, then the labs", [22, 23], 75), ("Section 24, then the labs", [24], 40), ("Section 25, first two hours", [25], 120), None]),
    ("Week 4", "STP, security basics, ACLs, NAT and IPv6", [
        ("Rest of section 25, then the labs", [25], 80), ("Section 26, then the labs", [26], 55), ("Section 27, then the labs", [27], 55),
        ("Section 28, then the labs", [28], 70), ("Section 29, then the labs", [29], 75), ("Section 30, then the labs", [30], 105), None]),
    ("Week 5", "WAN, security, management, QoS and cloud", [
        ("Section 31", [31], 60), ("Section 32", [32], 120), ("Section 33, then the labs", [33], 90), ("Section 34, then the labs", [34], 65),
        ("Section 35", [35], 60), ("Section 36", [36], 90), None]),
    ("Week 6", "Wireless, automation and review", [
        ("Section 37", [37], 95), ("Section 38", [38], 170), ("Section 39", [39], 80), ("Review notes, practise questions", [], 0),
        ("Review notes, practise questions", [], 0), ("Review notes, practise questions", [], 0), None]),
    ("Week 7", "Exam week", [
        ("Review: cheat sheets and weak topics", [], 0), ("Review: mock exam and revision queue", [], 0), ("Exam day. Crush it!", [], 0)]),
]


def parse_front(text):
    m = re.match(r"---\n(.*?)\n---\n(.*)$", text, re.S)
    if not m:
        raise ValueError("missing front matter")
    meta = {}
    for line in m.group(1).split("\n"):
        k, _, v = line.partition(":")
        meta[k.strip()] = v.strip()
    return meta, m.group(2)


def split_sections(body):
    """Split on '## ' headings that are outside code fences."""
    out, cur, fence = [], None, False
    for line in body.split("\n"):
        if line.startswith("```"):
            fence = not fence
        if not fence and line.startswith("## "):
            cur = [line[3:].strip(), []]
            out.append(cur)
        elif cur is not None:
            cur[1].append(line)
    return [(h, "\n".join(b).strip("\n")) for h, b in out]


def normalize(md):
    """Put a blank line between table rows, bullet lists and prose so the mini-markdown renderer splits them correctly."""
    lines, out, fence, prev = md.split("\n"), [], False, None
    def kind(l):
        if re.match(r"^\s*\|.*\|\s*$", l): return "t"
        if re.match(r"^\s*[-•]\s+", l): return "b"
        if re.match(r"^\s*\d+[.)]\s+", l): return "o"
        return "p" if l.strip() else None
    for l in lines:
        if l.startswith("```"):
            fence = not fence
            if fence and out and out[-1].strip():
                out.append("")
            out.append(l)
            if not fence:
                out.append("")
            prev = None
            continue
        if fence:
            out.append(l)
            continue
        k = kind(l)
        if k and prev and k != prev and out and out[-1].strip():
            out.append("")
        out.append(l)
        prev = k
    return re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip()


def parse_checks(txt, name):
    checks, cur = [], None
    for line in txt.split("\n"):
        if line.startswith("? "):
            cur = {"q": line[2:].strip(), "o": [], "a": None, "e": ""}
            checks.append(cur)
        elif cur is None:
            continue
        elif line.startswith("- "):
            o = line[2:].strip()
            if o.startswith("*"):
                if cur["a"] is not None:
                    print(f"WARN {name}: two correct options in '{cur['q']}'")
                cur["a"] = len(cur["o"]); o = o[1:].strip()
            cur["o"].append(o)
        elif line.startswith(">"):
            cur["e"] = line[1:].strip()
    for c in checks:
        if c["a"] is None or len(c["o"]) < 2 or len(set(c["o"])) != len(c["o"]) or not c["e"]:
            print(f"WARN {name}: bad check '{c['q']}' {c}")
    return checks


def course_titles():
    """Chapter number -> course section title (kept in notes-src/course-titles.json, so no PDFs are needed)."""
    return {int(k): v for k, v in json.load(open(os.path.join(SRC, "course-titles.json"), encoding="utf-8")).items()}


def main():
    titles = course_titles()
    chapters = {}
    for fn in sorted(os.listdir(SRC)):
        m = re.match(r"^(\d\d)\.md$", fn)
        if not m:
            continue
        n = int(m.group(1))
        meta, body = parse_front(open(os.path.join(SRC, fn), encoding="utf-8").read())
        ch = {"n": n, "course": titles.get(n, ""), "title": meta["title"], "summary": meta.get("summary", ""),
              "subs": [s.strip() for s in meta.get("subs", "").split(",") if s.strip()],
              "viz": json.loads(meta["viz"]) if meta.get("viz") else [], "must": "", "traps": "", "checks": [], "sections": []}
        for s in ch["subs"]:
            if s not in SUB_IDS:
                print(f"WARN {fn}: unknown subtopic '{s}'")
        for v in ch["viz"]:
            if v.get("type") not in VIZ:
                print(f"WARN {fn}: unknown viz '{v.get('type')}'")
        for h, txt in split_sections(body):
            key = h.lower()
            if key == "must know":
                ch["must"] = normalize(txt)
            elif key == "exam traps":
                ch["traps"] = normalize(txt)
            elif key == "quick check":
                ch["checks"] = parse_checks(txt, fn)
            else:
                ch["sections"].append({"h": h, "md": normalize(txt)})
        chapters[n] = ch

    order = [n for _, _, ns in PARTS for n in ns]
    missing = [n for n in titles if n not in chapters and n > 1]
    extra = [n for n in chapters if n not in order]
    if missing: print("WARN: no notes for chapters", missing)
    if extra: print("WARN: chapters not in a part", extra)

    parts = [{"t": t, "d": d, "ch": [n for n in ns if n in chapters]} for t, d, ns in PARTS]

    cheats = []
    text = open(os.path.join(SRC, "cheats.md"), encoding="utf-8").read()
    for h, txt in split_sections("\n" + text):
        sub = ""
        mm = re.match(r"^> (.*)\n?", txt)
        if mm:
            sub, txt = mm.group(1), txt[mm.end():]
        cheats.append({"id": re.sub(r"[^a-z0-9]+", "-", h.lower()).strip("-"), "t": h, "d": sub, "md": normalize(txt)})

    plan = [{"w": w, "t": t, "days": [None if d is None else {"t": d[0], "ch": d[1], "min": d[2]} for d in days]} for w, t, days in PLAN]

    data = {"parts": parts, "order": order, "chapters": [chapters[n] for n in sorted(chapters)], "cheats": cheats, "plan": plan}
    with open(OUT, "w", encoding="utf-8") as f:
        f.write("/* generated by tools/build_curated.py - do not edit */\nwindow.CCNA_NOTES=")
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    nchk = sum(len(c["checks"]) for c in chapters.values())
    print(f"wrote {OUT}: {len(chapters)} chapters, {nchk} quick checks, {len(cheats)} cheat sheets, {len(plan)} weeks, viz types known: {len(VIZ)}")


if __name__ == "__main__":
    main()
