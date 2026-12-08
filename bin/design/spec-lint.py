#!/usr/bin/env python3
# AUDIT-READS: spec/*.md, design.md, bin/design/**, components/*.js, spec/rules.json, spec/coverage.md
"""Lints the generic spec: spec/*.md, and the root design.md for Human Essentials content.

A rule is written in the format described in spec/README.md. This check holds the format to what
the README says it is, because a convention nothing checks drifts. It exists because the first
draft of the Accessibility chapter named an audit that does not check what the rule said, a
component that does not do what the rule said, and a number nobody had measured -- six wrong claims
found by hand, which is the failure this is meant to replace.

What it checks:
  E-HEAD    a heading that looks like a rule but is not `### PREFIX-nnn · Title`
  E-PREFIX  a prefix not listed in spec/README.md's table
  E-DUP     the same ID twice
  E-GAP     a gap in a prefix's numbering. IDs are never reused and a rule is never deleted, so a gap
            means something was deleted; a retired rule keeps its ID with Status: Retired
  E-FIELD   a field missing, empty, repeated or out of order
  E-STATUS  a Status that is not Stable, Beta, Experimental or Retired
  E-AUDIT   a backticked script (`name.js`/`.rb`/`.py`) or `components/x.js` that does not exist
  E-WCAG    a WCAG criterion that is not one of the 55 Level A and AA criteria in WCAG 2.2
  E-COVER   the coverage table in accessibility.md does not list all 55 criteria
  E-LEAK    Human Essentials content in normative text (see LEAK_TERMS and LEAK_SCOPE)
  E-NONE    examined no rules at all. A check that looked at nothing has not passed.
  E-STALE   spec/rules.json or spec/coverage.md is not what the spec generates

Usage:
  python3 bin/design/spec-lint.py              check (CI)
  python3 bin/design/spec-lint.py --write      regenerate spec/rules.json and spec/coverage.md
  python3 bin/design/spec-lint.py --selftest   run the positive and negative controls

Exit 0 clean, 1 on any error.
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

FIELDS = ["Rule", "Why", "Verify", "Decide", "Default", "Refs", "Status"]
STATUSES = ["Stable", "Beta", "Experimental", "Retired"]

# Normative text carries no Human Essentials content (ADR 17). The archive is excluded by not being
# in scope. Only terms that are unambiguous: "bank" and "partner" are ordinary words and are not
# listed, so "a bank of switches" does not trip it.
LEAK_TERMS = [
    r"human[\s-]?essentials",
    r"\bdiaper",
    r"\bessentials_[a-z_]+",
    r"\bUiHelper\b",
]
LEAK_SCOPE = ["design.md", "spec/**/*.md", "docs/adopting/**/*.md"]

# The 55 WCAG 2.2 success criteria at Level A and AA (31 A, 24 AA). 4.1.1 was removed in 2.2.
def _wcag():
    c = ["1.1.1"]
    c += [f"1.2.{i}" for i in range(1, 6)]
    c += [f"1.3.{i}" for i in range(1, 6)]
    c += [f"1.4.{i}" for i in (1, 2, 3, 4, 5, 10, 11, 12, 13)]
    c += ["2.1.1", "2.1.2", "2.1.4", "2.2.1", "2.2.2", "2.3.1"]
    c += [f"2.4.{i}" for i in (1, 2, 3, 4, 5, 6, 7, 11)]
    c += [f"2.5.{i}" for i in (1, 2, 3, 4, 7, 8)]
    c += ["3.1.1", "3.1.2"] + [f"3.2.{i}" for i in (1, 2, 3, 4, 6)]
    c += [f"3.3.{i}" for i in (1, 2, 3, 4, 7, 8)] + ["4.1.2", "4.1.3"]
    return c
WCAG = _wcag()
assert len(WCAG) == 55 and len(set(WCAG)) == 55, "the criterion list is wrong"

HEAD = re.compile(r"^### (.+)$", re.M)
RULE_HEAD = re.compile(r"^### ([A-Z][A-Z0-9]*)-(\d{3}) · (.+)$")
LOOKS_LIKE_RULE = re.compile(r"^### [A-Z][A-Z0-9]*-\d")
FIELD_RE = re.compile(r"^\*\*(" + "|".join(FIELDS) + r")\.\*\*[ \t]*", re.M)
SCRIPT_RE = re.compile(r"`([A-Za-z0-9_./-]+\.(?:js|rb|py))`")


def known_scripts(root):
    names = {}
    for base in ("bin/design", "components"):
        for dp, _, fs in os.walk(os.path.join(root, base)):
            if "node_modules" in dp or "__pycache__" in dp:
                continue
            for f in fs:
                names.setdefault(f, []).append(os.path.relpath(os.path.join(dp, f), root))
    return names


def script_exists(ref, scripts, root):
    if "/" in ref:
        return os.path.exists(os.path.join(root, ref))
    return ref in scripts


def split_rules(path, text):
    """Yield (id, title, body) for each rule heading, plus errors for malformed headings."""
    errs, rules = [], []
    lines = text.split("\n")
    idx = [i for i, l in enumerate(lines) if l.startswith("### ")]
    for n, i in enumerate(idx):
        head = lines[i]
        end = len(lines)
        for j in range(i + 1, len(lines)):
            if lines[j].startswith("## ") or lines[j].startswith("### "):
                end = j
                break
        m = RULE_HEAD.match(head)
        if m:
            rules.append((m.group(1) + "-" + m.group(2), m.group(3).strip(), "\n".join(lines[i + 1:end]), i + 1))
        elif LOOKS_LIKE_RULE.match(head):
            errs.append(("E-HEAD", path, i + 1, f"malformed rule heading: {head!r} (want `### PREFIX-nnn · Title`)"))
    return rules, errs


def parse_fields(body):
    hits = list(FIELD_RE.finditer(body))
    out, order = {}, []
    for k, h in enumerate(hits):
        end = hits[k + 1].start() if k + 1 < len(hits) else len(body)
        name = h.group(1)
        order.append(name)
        out.setdefault(name, []).append(body[h.end():end].strip())
    return out, order


def prefixes_in_readme(text):
    return set(re.findall(r"^\|\s*`([A-Z][A-Z0-9]*)`\s*\|", text, re.M))


def coverage_rows(text):
    got = set()
    for m in re.finditer(r"^\|\s*(\d\.\d\.\d+)(?:\s+to\s+(\d\.\d\.\d+))?[^|]*\|", text, re.M):
        a, b = m.group(1), m.group(2)
        if b:
            i, j = WCAG.index(a), WCAG.index(b)
            got.update(WCAG[i:j + 1])
        else:
            got.add(a)
    return got


def lint(files, root=ROOT, check_leak=True):
    """files: {relative path: text}. Returns (errors, rules)."""
    errs, rules = [], []
    scripts = known_scripts(root)
    readme = files.get("spec/README.md", "")
    prefixes = prefixes_in_readme(readme)
    seen = {}
    spec_files = sorted(p for p in files if p.startswith("spec/") and p.endswith(".md") and p != "spec/README.md" and p != "spec/coverage.md")
    for path in spec_files:
        rs, e = split_rules(path, files[path])
        errs += e
        for rid, title, body, line in rs:
            pre, num = rid.rsplit("-", 1)
            if pre not in prefixes:
                errs.append(("E-PREFIX", path, line, f"{rid}: prefix {pre} is not in spec/README.md's table"))
            if rid in seen:
                errs.append(("E-DUP", path, line, f"{rid} is also defined in {seen[rid]}"))
            seen[rid] = path
            fields, order = parse_fields(body)
            ok = True
            for f in FIELDS:
                n = len(fields.get(f, []))
                if n != 1:
                    errs.append(("E-FIELD", path, line, f"{rid}: field {f} appears {n} times (want exactly once)"))
                    ok = False
                elif not fields[f][0]:
                    errs.append(("E-FIELD", path, line, f"{rid}: field {f} is empty"))
                    ok = False
            if ok and [f for f in order] != FIELDS:
                errs.append(("E-FIELD", path, line, f"{rid}: fields are out of order (want {', '.join(FIELDS)})"))
            status = None
            if fields.get("Status"):
                w = re.match(r"([A-Za-z]+)", fields["Status"][0])
                status = w.group(1) if w else ""
                if status not in STATUSES:
                    errs.append(("E-STATUS", path, line, f"{rid}: Status {status!r} is not one of {', '.join(STATUSES)}"))
            verify = fields.get("Verify", [""])[0]
            refs = fields.get("Refs", [""])[0]
            default = fields.get("Default", [""])[0]
            for field_name, txt in (("Verify", verify), ("Default", default)):
                for ref in SCRIPT_RE.findall(txt):
                    if not script_exists(ref, scripts, root):
                        errs.append(("E-AUDIT", path, line, f"{rid}: {field_name} names `{ref}`, which does not exist"))
            wc = []
            for m in re.finditer(r"WCAG ([\d.,\s]+)", refs):
                for c in re.findall(r"\d\.\d\.\d+", m.group(1)):
                    wc.append(c)
                    if c not in WCAG:
                        errs.append(("E-WCAG", path, line, f"{rid}: {c} is not a WCAG 2.2 Level A or AA criterion"))
            audits = sorted({r for r in SCRIPT_RE.findall(verify) if script_exists(r, scripts, root)})
            axe = bool(re.search(r"\baxe\b", verify, re.I))
            manual = bool(re.search(r"\bmanual\b", verify, re.I))
            rules.append({
                "id": rid, "title": title, "file": path, "status": status,
                "audits": audits, "axe": axe, "manual": manual,
                "automated": bool(audits or axe),
                "wcag": sorted(set(wc)),
            })
    # gaps: IDs are never reused and never deleted
    by_prefix = {}
    for r in rules:
        pre, num = r["id"].rsplit("-", 1)
        by_prefix.setdefault(pre, []).append(int(num))
    for pre, nums in by_prefix.items():
        for want in range(1, max(nums) + 1):
            if want not in nums:
                errs.append(("E-GAP", "spec", 0, f"{pre}-{want:03d} is missing: IDs are never reused, so retire a rule instead of deleting it"))
    # the coverage table must list every one of the 55 criteria
    a11y = files.get("spec/accessibility.md")
    if a11y is not None:
        missing = [c for c in WCAG if c not in coverage_rows(a11y)]
        if missing:
            errs.append(("E-COVER", "spec/accessibility.md", 0, f"coverage table is missing: {', '.join(missing)}"))
    if check_leak:
        for path, text in sorted(files.items()):
            if not any(_glob_match(path, g) for g in LEAK_SCOPE):
                continue
            for n, line in enumerate(text.split("\n"), 1):
                # A link's target is a path, not prose: the archive folder and the ADR that
                # records the archiving have the app's name in their filenames, and pointing at
                # them is allowed. What the reader sees, the link text, is what is scanned.
                line = re.sub(r"\]\([^)]*\)", "]", line)
                for pat in LEAK_TERMS:
                    m = re.search(pat, line, re.I)
                    if m:
                        errs.append(("E-LEAK", path, n, f"Human Essentials content in normative text: {m.group(0)!r}"))
    if not rules:
        errs.append(("E-NONE", "spec", 0, "examined no rules at all"))
    return errs, rules


def _glob_match(path, pattern):
    rx = re.escape(pattern).replace(r"\*\*/", "(?:.*/)?").replace(r"\*\*", ".*").replace(r"\*", "[^/]*")
    return re.fullmatch(rx, path) is not None


def load_files(root=ROOT):
    files = {}
    for pat in ["design.md", "spec/**/*.md", "docs/adopting/**/*.md"]:
        for p in glob.glob(os.path.join(root, pat), recursive=True):
            files[os.path.relpath(p, root)] = open(p, encoding="utf-8").read()
    return files


def generate(rules):
    rj = json.dumps({"rules": rules}, indent=2, sort_keys=True) + "\n"
    n = len(rules)
    auto = [r for r in rules if r["automated"]]
    manual_only = [r for r in rules if not r["automated"]]
    o = ["# Rule coverage", "",
         "Generated by `bin/design/spec-lint.py --write`. Do not edit by hand.", "",
         f"{n} rules. {len(auto)} name at least one audit or axe rule in **Verify**; "
         f"{len(manual_only)} are verified by hand only. A rule with no automated verifier is listed "
         "here on purpose: it is a rule nothing fails when it is broken.", "",
         "## Rules with no automated verifier", ""]
    o += [f"- `{r['id']}` {r['title']}" for r in manual_only] or ["None."]
    o += ["", "## Rule to verifier", "", "| Rule | Audits | axe | Manual too |", "| --- | --- | --- | --- |"]
    for r in rules:
        o.append(f"| `{r['id']}` {r['title']} | {', '.join('`'+a+'`' for a in r['audits']) or '-'} | {'yes' if r['axe'] else '-'} | {'yes' if r['manual'] else '-'} |")
    cited = {}
    for r in rules:
        for c in r["wcag"]:
            cited.setdefault(c, []).append(r["id"])
    o += ["", "## WCAG criterion to rules", "",
          "Only criteria some rule cites. The full 55-criterion table, with what verifies each, is in "
          "[accessibility.md](accessibility.md#wcag-22-aa-coverage).", "",
          "| Criterion | Rules |", "| --- | --- |"]
    for c in WCAG:
        if c in cited:
            o.append(f"| {c} | {', '.join('`'+x+'`' for x in cited[c])} |")
    return rj, "\n".join(o) + "\n"


def report(errs):
    for code, path, line, msg in errs:
        print(f"  {code:9} {path}{(':'+str(line)) if line else ''}: {msg}")


def check(root=ROOT):
    files = load_files(root)
    errs, rules = lint(files, root)
    rj, cov = generate(rules)
    for name, want in (("spec/rules.json", rj), ("spec/coverage.md", cov)):
        p = os.path.join(root, name)
        have = open(p, encoding="utf-8").read() if os.path.exists(p) else None
        if have != want:
            errs.append(("E-STALE", name, 0, "is not what the spec generates; run `python3 bin/design/spec-lint.py --write`"))
    if errs:
        print(f"{len(errs)} problem(s):")
        report(errs)
        return 1
    auto = sum(1 for r in rules if r["automated"])
    print(f"ok  {len(rules)} rules examined across {len({r['file'] for r in rules})} chapter(s); "
          f"{auto} have an automated verifier, {len(rules) - auto} are manual only; "
          f"leak scan covered {sum(1 for p in files if any(_glob_match(p, g) for g in LEAK_SCOPE))} file(s)")
    return 0


def write(root=ROOT):
    files = load_files(root)
    errs, rules = lint(files, root)
    if errs:
        print("not writing: the spec has problems")
        report(errs)
        return 1
    rj, cov = generate(rules)
    open(os.path.join(root, "spec/rules.json"), "w", encoding="utf-8").write(rj)
    open(os.path.join(root, "spec/coverage.md"), "w", encoding="utf-8").write(cov)
    print(f"wrote spec/rules.json and spec/coverage.md ({len(rules)} rules)")
    return 0


# --- controls -------------------------------------------------------------------------------------
GOOD = """### TST-001 · A valid rule

**Rule.** Something that must be true.
**Why.** Because.
**Verify.** Manual. Also axe (`label`), and `keyboard-audit.js`.
**Decide.** Nothing: holds as written.
**Default.** `components/button.js` does this.
**Refs.** WCAG 2.4.7, 1.4.11.
**Status.** Stable. A trailing sentence is allowed.
"""
README = "| Prefix | Chapter |\n| --- | --- |\n| `TST` | [Test](test.md) |\n"
COVER = "| Criterion | L |\n| --- | --- |\n" + "\n".join(f"| {c} | A |" for c in WCAG) + "\n"


def _run(files, leak=True):
    return lint(files, ROOT, leak)[0]


def selftest():
    fails, n = [], {"pos": 0, "neg": 0}
    def expect(name, files, code, leak=True):
        n["neg" if code is None else "pos"] += 1
        got = [e[0] for e in _run(files, leak)]
        if code is None:
            if got:
                fails.append(f"negative control {name!r} should be silent, reported {got}")
        elif code not in got:
            fails.append(f"positive control {name!r} should report {code}, reported {got}")
    base = {"spec/README.md": README, "spec/test.md": GOOD}
    def with_rule(body):
        return {"spec/README.md": README, "spec/test.md": body}
    expect("baseline", base, None)
    # positive controls: the page is broken the way the code is about
    expect("duplicate id", with_rule(GOOD + "\n" + GOOD), "E-DUP")
    expect("missing field", with_rule(GOOD.replace("**Verify.** Manual. Also axe (`label`), and `keyboard-audit.js`.\n", "")), "E-FIELD")
    expect("empty field", with_rule(GOOD.replace("**Why.** Because.", "**Why.**")), "E-FIELD")
    swapped = GOOD.replace("**Why.** Because.\n**Verify.** Manual. Also axe (`label`), and `keyboard-audit.js`.\n",
                           "**Verify.** Manual. Also axe (`label`), and `keyboard-audit.js`.\n**Why.** Because.\n")
    assert swapped != GOOD
    expect("out of order", with_rule(swapped), "E-FIELD")
    expect("bad status", with_rule(GOOD.replace("Stable.", "Finished.")), "E-STATUS")
    expect("nonexistent audit", with_rule(GOOD.replace("`keyboard-audit.js`", "`no-such-audit.js`")), "E-AUDIT")
    expect("nonexistent component", with_rule(GOOD.replace("`components/button.js`", "`components/nope.js`")), "E-AUDIT")
    expect("unknown wcag", with_rule(GOOD.replace("2.4.7", "9.9.9")), "E-WCAG")
    expect("removed criterion", with_rule(GOOD.replace("2.4.7", "4.1.1")), "E-WCAG")
    expect("gap", with_rule(GOOD + "\n" + GOOD.replace("TST-001", "TST-003")), "E-GAP")
    expect("unlisted prefix", with_rule(GOOD.replace("TST-001", "ZZZ-001")), "E-PREFIX")
    expect("malformed heading", with_rule(GOOD.replace("### TST-001 · A valid rule", "### TST-1 A valid rule")), "E-HEAD")
    expect("leak: name", {**base, "spec/other.md": "This is how Human Essentials does it.\n"}, "E-LEAK")
    expect("leak: helper", {**base, "spec/other.md": "Call essentials_link_button here.\n"}, "E-LEAK")
    expect("leak: domain", {**base, "spec/other.md": "A diaper bank screen.\n"}, "E-LEAK")
    expect("no rules", {"spec/README.md": README, "spec/test.md": "# Nothing here\n"}, "E-NONE")
    expect("coverage incomplete", {**base, "spec/accessibility.md": COVER.replace("| 2.4.7 | A |\n", "")}, "E-COVER")
    # negative controls: changed in a way that is NOT a violation. These must stay silent.
    expect("manual-only verify", with_rule(GOOD.replace("Manual. Also axe (`label`), and `keyboard-audit.js`.", "Manual.")), None)
    expect("ordinary words", {**base, "spec/other.md": "Essential for a bank of switches, and a partner you trust.\n"}, None)
    expect("retired status", with_rule(GOOD.replace("Stable.", "Retired. Replaced by TST-002.")), None)
    expect("path-qualified script", with_rule(GOOD.replace("`keyboard-audit.js`", "`bin/design/keyboard-audit.js`")), None)
    expect("link target is a path", {**base, "spec/other.md": "See [the original](../archive/human-essentials/design.md).\n"}, None)
    expect("leak in link text", {**base, "spec/other.md": "See [Human Essentials' spec](../x.md).\n"}, "E-LEAK")
    expect("archive is out of scope", {**base, "archive/human-essentials/design.md": "Human Essentials diaper banks\n"}, None)
    expect("coverage complete", {**base, "spec/accessibility.md": COVER}, None)
    expect("coverage range row", {**base, "spec/accessibility.md": COVER.replace("\n| 1.2.2 | A |\n| 1.2.3 | A |\n| 1.2.4 | A |\n| 1.2.5 | A |", "").replace("| 1.2.1 | A |", "| 1.2.1 to 1.2.5 Media | A |")}, None)
    if fails:
        print(f"SELFTEST FAILED ({len(fails)}):")
        for f in fails:
            print("  " + f)
        return 1
    print(f"selftest ok: {n['pos']} positive and {n['neg']} negative controls behaved as intended")
    return 0


if __name__ == "__main__":
    if "--selftest" in sys.argv:
        sys.exit(selftest())
    sys.exit(write() if "--write" in sys.argv else check())
