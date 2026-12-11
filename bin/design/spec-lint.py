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
  E-VERIFY  a Verify line that is not a typed entry (`- audit:`, `- axe:`, `- manual:`), or none
  E-AUDIT   a script, or a `components/x.js`, named in Verify or Default that does not exist
  E-CHECK   `audit: file#check` where the file has no `// CHECK <check>` (or `# CHECK <check>`) marker. The marker sits
            directly above the code that does the check, so a check that was removed or renamed
            leaves the rule pointing at nothing. Existence only: it does not prove the check works
  E-AXE     an `axe:` rule id that is not in bin/design/axe-rules.json
  E-PROC    a `manual:` entry with no link to a procedure that exists (a file and an `<a id>` anchor)
  E-NOTRUN  every verifier a rule names is an axe rule this suite's own axe runs never execute
            (axe tags some rules `best-practice`; wcag-audit.js runs only the wcag2a, wcag2aa,
            wcag21a and wcag21aa tags)
  E-WCAG    a WCAG criterion that is not one of the 55 Level A and AA criteria in WCAG 2.2
  E-COVER   the coverage table in accessibility.md does not list all 55 criteria
  E-LEAK    Human Essentials content in normative text (see LEAK_TERMS and LEAK_SCOPE)
  E-NONE    examined no rules at all. A check that looked at nothing has not passed.
  E-FIXTURE spec/fixtures/manifest.json is malformed, or names a rule, check or page that does not
            exist, or a check the rule's Verify does not list, or has no fail-and-pass pair, or a
            fail run with no `contains` text, or a check with no mutant in fixture-tests.js. The lint checks the manifest's structure; running the
            fixtures is `node bin/design/fixture-tests.js`, which also proves each check is needed
  E-WEAK    a Beta or Experimental rule with no row in docs/portability/weak-rules.md, or a row for a rule that
            does not exist. Skipped when that file is not among those read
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
ENTRY = re.compile(r"^-\s+(audit|axe|manual):\s*(.*)$")
STACK = re.compile(r"\[stack:\s*([^\]]+)\]")
AUDIT_REF = re.compile(r"`([A-Za-z0-9_./-]+\.(?:js|rb|py))#([a-z0-9-]+)`")
AXE_REF = re.compile(r"`([a-z0-9-]+)`")
PROC_LINK = re.compile(r"\[[^\]]+\]\(([^)#\s]+)#([A-Za-z0-9_-]+)\)")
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


def load_axe(root):
    p = os.path.join(root, "bin/design/axe-rules.json")
    return json.load(open(p))["rules"] if os.path.exists(p) else {}


def suite_axe_tags(root):
    """The tag set this suite's own axe runs execute, read from wcag-audit.js."""
    p = os.path.join(root, "bin/design/wcag-audit.js")
    src = open(p).read() if os.path.exists(p) else ""
    tags = set()
    for name in ("WCAG_TAGS", "EXTRA_TAGS"):
        m = re.search(name + r"\s*=\s*\[([^\]]*)\]", src)
        if m:
            tags |= set(re.findall(r"\"([a-z0-9-]+)\"", m.group(1)))
    return tags


def read_target(files, root, rel):
    if rel in files:
        return files[rel]
    p = os.path.join(root, rel)
    return open(p, encoding="utf-8").read() if os.path.exists(p) else None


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
    axe_rules, axe_tags = load_axe(root), suite_axe_tags(root)
    readme = files.get("spec/README.md", "")
    prefixes = prefixes_in_readme(readme)
    seen = {}
    spec_files = sorted(p for p in files if p.startswith("spec/") and p.endswith(".md") and p not in ("spec/README.md", "spec/coverage.md", "spec/manual-checks.md"))
    for path in spec_files:
        rs, e = split_rules(path, files[path])
        errs += e
        for rid, title, body, line in rs:
            pre, num = rid.rsplit("-", 1)
            if pre not in prefixes:
                errs.append(("E-PREFIX", path, line, f"{rid}: prefix {pre} is not in spec/README.md's table"))
            if rid in seen:
                # CHECK id-unique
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
            for ref in SCRIPT_RE.findall(default):
                if not script_exists(ref, scripts, root):
                    errs.append(("E-AUDIT", path, line, f"{rid}: Default names `{ref}`, which does not exist"))
            wc = []
            for m in re.finditer(r"WCAG ([\d.,\s]+)", refs):
                for c in re.findall(r"\d\.\d\.\d+", m.group(1)):
                    wc.append(c)
                    if c not in WCAG:
                        errs.append(("E-WCAG", path, line, f"{rid}: {c} is not a WCAG 2.2 Level A or AA criterion"))
            entries = []
            for vline in [l.strip() for l in verify.split("\n") if l.strip()]:
                em = ENTRY.match(vline)
                if not em:
                    errs.append(("E-VERIFY", path, line, f"{rid}: Verify line is not a typed entry: {vline[:60]!r}"))
                    continue
                kind, rest = em.group(1), em.group(2)
                sm = STACK.search(rest)
                stack = sm.group(1).strip() if sm else None
                if kind == "audit":
                    am = AUDIT_REF.search(rest)
                    # CHECK verify-typed
                    if not am:
                        errs.append(("E-VERIFY", path, line, f"{rid}: audit entry needs `script#check`: {rest[:60]!r}"))
                        continue
                    ref, cid = am.groups()
                    if not script_exists(ref, scripts, root):
                        errs.append(("E-AUDIT", path, line, f"{rid}: Verify names `{ref}`, which does not exist"))
                        continue
                    rel = ref if "/" in ref else scripts[ref][0]
                    src = read_target(files, root, rel) or ""
                    # CHECK check-exists
                    if not re.search(r"^\s*(?://|#)\s*CHECK\s+" + re.escape(cid) + r"\b", src, re.M):
                        errs.append(("E-CHECK", path, line, f"{rid}: {ref} has no `// CHECK {cid}` marker"))
                    entries.append({"kind": "audit", "ref": ref, "check": cid, "stack": stack, "run": True})
                elif kind == "axe":
                    am = AXE_REF.search(rest)
                    if not am:
                        errs.append(("E-VERIFY", path, line, f"{rid}: axe entry needs a backticked rule id: {rest[:60]!r}"))
                        continue
                    ref = am.group(1)
                    if ref not in axe_rules:
                        errs.append(("E-AXE", path, line, f"{rid}: `{ref}` is not an axe rule (see bin/design/axe-rules.json)"))
                        continue
                    entries.append({"kind": "axe", "ref": ref, "check": None, "stack": None,
                                    "run": bool(set(axe_rules[ref]) & axe_tags)})
                else:
                    pm = PROC_LINK.search(rest)
                    tgt = None
                    if pm:
                        rel = os.path.normpath(os.path.join(os.path.dirname(path), pm.group(1)))
                        tgt = read_target(files, root, rel)
                    if not pm or tgt is None or not re.search(r'<a id="' + re.escape(pm.group(2)) + r'"', tgt):
                        errs.append(("E-PROC", path, line, f"{rid}: manual entry needs a link to a procedure that exists (file and <a id> anchor)"))
                        continue
                    entries.append({"kind": "manual", "ref": pm.group(1) + "#" + pm.group(2), "check": None, "stack": None, "run": True})
            if not entries and not any(e[0] == "E-VERIFY" and e[1] == path and e[2] == line for e in errs):
                errs.append(("E-VERIFY", path, line, f"{rid}: Verify has no entries"))
            if entries and not any(e["run"] for e in entries):
                errs.append(("E-NOTRUN", path, line, f"{rid}: every verifier is an axe rule this suite's axe runs never execute; add a manual procedure or an audit"))
            if any(e["kind"] == "audit" and not e["stack"] for e in entries) or any(e["kind"] == "axe" and e["run"] for e in entries):
                tier = "automated"
            elif any(e["kind"] == "audit" for e in entries):
                tier = "automated-one-stack"
            elif any(e["kind"] == "manual" for e in entries):
                tier = "manual"
            else:
                tier = "none"
            rules.append({
                "id": rid, "title": title, "file": path, "status": status, "tier": tier,
                "verify": entries, "wcag": sorted(set(wc)),
            })
    # fixtures: structure only here; running them is bin/design/fixture-tests.js
    manifest_text = files.get("spec/fixtures/manifest.json")
    if manifest_text is not None:
        by_id = {r["id"]: r for r in rules}
        runner = read_target(files, root, "bin/design/fixture-tests.js") or ""
        mutants = set(re.findall(r'audit:\s*"([^"]+)",\s*check:\s*"([^"]+)"', runner))
        try:
            fixtures = json.loads(manifest_text)["fixtures"]
        except (ValueError, KeyError) as ex:
            fixtures = []
            errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"cannot read the manifest: {ex}"))
        for fx in fixtures:
            audit = os.path.basename(fx.get("audit", ""))
            where = f"{fx.get('rules')} {audit}#{fx.get('checks') or fx.get('axe')}"
            runs = fx.get("runs", [])
            if not (fx.get("rules") and audit and (fx.get("checks") or fx.get("axe")) and runs):
                errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{where}: needs rules, audit, checks (or axe) and runs"))
                continue
            for rid in fx["rules"]:
                rule = by_id.get(rid)
                if not rule:
                    errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{where}: rule {rid} does not exist"))
                    continue
                for ax in fx.get("axe", []):
                    hit = [e for e in rule["verify"] if e["kind"] == "axe" and e["ref"] == ax]
                    if not hit:
                        errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{rid}: Verify does not list `axe: {ax}`, so a fixture cannot claim it"))
                    for e in hit:
                        e["fixture_tested"] = True
                for chk in fx.get("checks", []):
                    hit = [e for e in rule["verify"] if e["kind"] == "audit" and os.path.basename(e["ref"]) == audit and e["check"] == chk]
                    if not hit:
                        errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{rid}: Verify does not list `{audit}#{chk}`, so a fixture cannot claim it"))
                    if (audit, chk) not in mutants:
                        errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{audit}#{chk} has fixtures but no mutant in bin/design/fixture-tests.js, so nothing shows the fixtures depend on the check"))
                    for e in hit:
                        e["fixture_tested"] = True
            kinds = {run.get("expect") for run in runs}
            if not {"pass", "fail"} <= kinds:
                # CHECK fixture-pair
                errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{where}: needs at least one fail run and one pass run"))
            for run in runs:
                if run.get("expect") == "fail" and not (run.get("contains") or run.get("axeRule")):
                    errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{where}: a fail run must say what the report contains, or it can fail for the wrong reason"))
                for pg in (run.get("pages") or [run.get("page", "")]):
                    if read_target(files, root, "spec/fixtures/" + pg) is None:
                        errs.append(("E-FIXTURE", "spec/fixtures/manifest.json", 0, f"{where}: page {pg!r} does not exist"))
    for rule in rules:
        for e in rule["verify"]:
            if e["kind"] in ("audit", "axe"):
                e.setdefault("fixture_tested", False)
        rule["fixture_tested"] = any(e.get("fixture_tested") for e in rule["verify"])
    # gaps: IDs are never reused and never deleted
    by_prefix = {}
    for r in rules:
        pre, num = r["id"].rsplit("-", 1)
        by_prefix.setdefault(pre, []).append(int(num))
    for pre, nums in by_prefix.items():
        for want in range(1, max(nums) + 1):
            if want not in nums:
                # CHECK id-gap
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
                        # CHECK leak-scan
                        errs.append(("E-LEAK", path, n, f"Human Essentials content in normative text: {m.group(0)!r}"))
    weak = files.get("docs/portability/weak-rules.md")
    if weak is not None and rules:
        # CHECK weak-listed
        listed = {}
        for line in weak.split("\n"):
            m = re.match(r"\|\s*([A-Z0-9]+-\d{3})\s*\|\s*(\w+)\s*\|", line)
            if m:
                listed[m.group(1)] = m.group(2)
        status = {r["id"]: r["status"] for r in rules}
        for rid, st in sorted(status.items()):
            if st in ("Beta", "Experimental") and rid not in listed:
                errs.append(("E-WEAK", "docs/portability/weak-rules.md", 0, f"{rid} is {st} and has no row: add one in the commit that wrote the rule"))
        for rid, st in sorted(listed.items()):
            if rid not in status:
                errs.append(("E-WEAK", "docs/portability/weak-rules.md", 0, f"{rid} has a row but is no rule"))
    if not rules:
        # CHECK none-examined
        errs.append(("E-NONE", "spec", 0, "examined no rules at all"))
    return errs, rules


def _glob_match(path, pattern):
    rx = re.escape(pattern).replace(r"\*\*/", "(?:.*/)?").replace(r"\*\*", ".*").replace(r"\*", "[^/]*")
    return re.fullmatch(rx, path) is not None


def load_files(root=ROOT):
    files = {}
    for pat in ["design.md", "spec/**/*.md", "docs/adopting/**/*.md", "spec/fixtures/manifest.json", "docs/portability/weak-rules.md"]:
        for p in glob.glob(os.path.join(root, pat), recursive=True):
            files[os.path.relpath(p, root)] = open(p, encoding="utf-8").read()
    return files


def generate(rules):
    rj = json.dumps({"rules": rules}, indent=2, sort_keys=True) + "\n"
    n = len(rules)
    tiers = {t: [r for r in rules if r["tier"] == t] for t in ("automated", "automated-one-stack", "manual", "none")}
    notrun = sorted({e["ref"] for r in rules for e in r["verify"] if e["kind"] == "axe" and not e["run"]})
    aud = [e for r in rules for e in r["verify"] if e["kind"] == "audit" or (e["kind"] == "axe" and e["run"])]
    total_audit = len({(e["ref"], e["check"]) for e in aud})
    tested = len({(e["ref"], e["check"]) for e in aud if e.get("fixture_tested")})
    o = ["# Rule coverage", "",
         "Generated by `bin/design/spec-lint.py --write`. Do not edit by hand.", "",
         f"{n} rules, by the strongest way each is verified:", "",
         "| Tier | Rules | Meaning |", "| --- | --- | --- |",
         f"| Automated | {len(tiers['automated'])} | An audit check, or an axe rule this suite runs, that works on any stack |",
         f"| Automated, one stack | {len(tiers['automated-one-stack'])} | The audit check only works on one framework; manual on any other |",
         f"| Manual, with a procedure | {len(tiers['manual'])} | Nothing fails when it is broken; a written procedure says how to check |",
         f"| None | {len(tiers['none'])} | No verifier (the lint rejects this) |", "",
         f"**Fixture-tested:** {sum(1 for r in rules if r['fixture_tested'])} of {n} rules have at least one "
         f"check with a fail page, a pass page and a mutant ({tested} of {total_audit} named audit checks "
         "and axe rules this suite runs). The lint confirms those exist; CI runs them (`node bin/design/fixture-tests.js`, "
         "with `--selftest` and `--mutants`). The rest name a check that exists, which the lint confirms, "
         "but nothing has shown that it fires.", "",
         "## Manual, with a procedure", ""]
    o += [f"- `{r['id']}` {r['title']}" for r in tiers["manual"]] or ["None."]
    o += ["", "## Automated on one stack only", ""]
    o += [f"- `{r['id']}` {r['title']} ({', '.join(sorted({e['stack'] for e in r['verify'] if e['stack']}))})" for r in tiers["automated-one-stack"]] or ["None."]
    o += ["", "## Axe rules named but not run by this suite", "",
          "Rules whose axe tags are outside the set `wcag-audit.js` runs (`WCAG_TAGS` and `EXTRA_TAGS`: the "
          "WCAG 2.1 A/AA tags, `best-practice` and `wcag22aa`), such as AAA or experimental rules. They are "
          "listed as available and are not counted as verifying anything here.", ""]
    o += [f"- `{x}`" for x in notrun] or ["None."]
    o += ["", "## Rule to verifier", "", "| Rule | Tier | Verified by |", "| --- | --- | --- |"]
    for r in rules:
        parts = []
        for e in r["verify"]:
            if e["kind"] == "audit":
                parts.append(f"`{e['ref'].split('/')[-1]}#{e['check']}`" + (f" ({e['stack']} only)" if e["stack"] else "") + (" [fixture-tested]" if e.get("fixture_tested") else ""))
            elif e["kind"] == "axe":
                parts.append(f"axe `{e['ref']}`" + ("" if e["run"] else " (not run here)") + (" [fixture-tested]" if e.get("fixture_tested") else ""))
            else:
                parts.append("manual procedure")
        o.append(f"| `{r['id']}` {r['title']} | {r['tier']} | {'; '.join(parts)} |")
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
            # CHECK generated-fresh
            errs.append(("E-STALE", name, 0, "is not what the spec generates; run `python3 bin/design/spec-lint.py --write`"))
    if errs:
        print(f"{len(errs)} problem(s):")
        report(errs)
        return 1
    t = lambda k: sum(1 for r in rules if r["tier"] == k)
    print(f"ok  {len(rules)} rules examined across {len({r['file'] for r in rules})} chapter(s): "
          f"{t('automated')} automated, {t('automated-one-stack')} automated on one stack, {t('manual')} manual with a procedure; "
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
**Verify.**
- audit: `keyboard-audit.js#positive-tabindex`
- axe: `label`
- manual: [procedure](manual-checks.md#tst-001)
**Decide.** Nothing: holds as written.
**Default.** `components/button.js` does this.
**Refs.** WCAG 2.4.7, 1.4.11.
**Status.** Stable. A trailing sentence is allowed.
"""
README = "| Prefix | Chapter |\n| --- | --- |\n| `TST` | [Test](test.md) |\n"
PROC = '<a id="tst-001"></a>\n## Procedure\n'
COVER = "| Criterion | L |\n| --- | --- |\n" + "\n".join(f"| {c} | A |" for c in WCAG) + "\n"
VERIFY_BLOCK = GOOD[GOOD.index("**Verify.**"):GOOD.index("**Decide.**")]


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
    base = {"spec/README.md": README, "spec/test.md": GOOD, "spec/manual-checks.md": PROC}
    def with_rule(body, **extra):
        return {**base, "spec/test.md": body, **extra}
    def with_verify(lines):
        return with_rule(GOOD.replace(VERIFY_BLOCK, "**Verify.**\n" + "\n".join(lines) + "\n"))
    expect("baseline", base, None)
    # positive controls: broken the way the code is about; it must report
    expect("duplicate id", with_rule(GOOD + "\n" + GOOD), "E-DUP")
    weak_ok = "| TST-001 | Beta | one product | a source |\n"
    beta = GOOD.replace("**Status.** Stable.", "**Status.** Beta.")
    expect("weak: a beta rule with no row", with_rule(beta, **{"docs/portability/weak-rules.md": "| Rule | Status |\n"}), "E-WEAK")
    expect("weak: a beta rule with its row", with_rule(beta, **{"docs/portability/weak-rules.md": weak_ok}), None)
    expect("weak: a stable rule needs no row", with_rule(GOOD, **{"docs/portability/weak-rules.md": "| Rule | Status |\n"}), None)
    expect("weak: a row for a rule that does not exist", with_rule(GOOD, **{"docs/portability/weak-rules.md": "| TST-009 | Beta | x | y |\n"}), "E-WEAK")
    expect("missing field", with_rule(GOOD.replace("**Why.** Because.\n", "")), "E-FIELD")
    expect("empty field", with_rule(GOOD.replace("**Why.** Because.", "**Why.**")), "E-FIELD")
    swapped = GOOD.replace("**Why.** Because.\n" + VERIFY_BLOCK, VERIFY_BLOCK + "**Why.** Because.\n")
    assert swapped != GOOD
    expect("out of order", with_rule(swapped), "E-FIELD")
    expect("bad status", with_rule(GOOD.replace("Stable.", "Finished.")), "E-STATUS")
    expect("nonexistent component in Default", with_rule(GOOD.replace("`components/button.js`", "`components/nope.js`")), "E-AUDIT")
    expect("unknown wcag", with_rule(GOOD.replace("2.4.7", "9.9.9")), "E-WCAG")
    expect("removed criterion", with_rule(GOOD.replace("2.4.7", "4.1.1")), "E-WCAG")
    expect("gap", with_rule(GOOD + "\n" + GOOD.replace("TST-001", "TST-003")), "E-GAP")
    expect("unlisted prefix", with_rule(GOOD.replace("TST-001", "ZZZ-001")), "E-PREFIX")
    expect("malformed heading", with_rule(GOOD.replace("### TST-001 · A valid rule", "### TST-1 A valid rule")), "E-HEAD")
    expect("leak: name", {**base, "spec/other.md": "This is how Human Essentials does it.\n"}, "E-LEAK")
    expect("leak: helper", {**base, "spec/other.md": "Call essentials_link_button here.\n"}, "E-LEAK")
    expect("leak: domain", {**base, "spec/other.md": "A diaper bank screen.\n"}, "E-LEAK")
    expect("leak in link text", {**base, "spec/other.md": "See [Human Essentials' spec](../x.md).\n"}, "E-LEAK")
    expect("no rules", {"spec/README.md": README, "spec/test.md": "# Nothing here\n"}, "E-NONE")
    expect("coverage incomplete", {**base, "spec/accessibility.md": COVER.replace("| 2.4.7 | A |\n", "")}, "E-COVER")
    expect("bare Manual", with_verify(["Manual."]), "E-VERIFY")
    expect("no verify entries", with_verify(["Some prose that is not an entry."]), "E-VERIFY")
    expect("audit without a check id", with_verify(["- audit: `keyboard-audit.js`"]), "E-VERIFY")
    expect("nonexistent audit", with_verify(["- audit: `no-such-audit.js#x`"]), "E-AUDIT")
    expect("nonexistent check marker", with_verify(["- audit: `keyboard-audit.js#no-such-check`"]), "E-CHECK")
    expect("a # comment marker in a Python script is accepted", with_verify(["- audit: `spec-lint.py#verify-typed`"]), None)
    expect("unknown axe rule", with_verify(["- axe: `not-an-axe-rule`"]), "E-AXE")
    expect("manual with no link", with_verify(["- manual: just check it by hand"]), "E-PROC")
    expect("manual link to a missing anchor", with_verify(["- manual: [procedure](manual-checks.md#nope)"]), "E-PROC")
    expect("manual link to a missing file", with_verify(["- manual: [procedure](nowhere.md#tst-001)"]), "E-PROC")
    expect("only an axe rule this suite does not run (AAA, outside the tag set)", with_verify(["- axe: `color-contrast-enhanced`"]), "E-NOTRUN")
    # fixture manifest controls
    pages = {"spec/fixtures/TST-001/fail.html": "x", "spec/fixtures/TST-001/pass.html": "x"}
    def manifest(**o):
        fx = {"rules": ["TST-001"], "audit": "keyboard-audit.js", "checks": ["positive-tabindex"],
              "runs": [{"page": "TST-001/fail.html", "expect": "fail", "contains": "positive tabindex"},
                       {"page": "TST-001/pass.html", "expect": "pass"}]}
        fx.update(o)
        return {**base, **pages, "spec/fixtures/manifest.json": json.dumps({"fixtures": [fx]})}
    expect("fixture: unknown rule", manifest(rules=["TST-009"]), "E-FIXTURE")
    expect("fixture: check the rule does not list", manifest(checks=["inert-aware"]), "E-FIXTURE")
    expect("fixture: no pass run", manifest(runs=[{"page": "TST-001/fail.html", "expect": "fail", "contains": "x"}]), "E-FIXTURE")
    expect("fixture: no fail run", manifest(runs=[{"page": "TST-001/pass.html", "expect": "pass"}]), "E-FIXTURE")
    expect("fixture: fail run with no contains", manifest(runs=[{"page": "TST-001/fail.html", "expect": "fail"}, {"page": "TST-001/pass.html", "expect": "pass"}]), "E-FIXTURE")
    expect("fixture: page does not exist", manifest(runs=[{"page": "TST-001/nope.html", "expect": "fail", "contains": "x"}, {"page": "TST-001/pass.html", "expect": "pass"}]), "E-FIXTURE")
    expect("fixture: malformed json", {**base, "spec/fixtures/manifest.json": "{not json"}, "E-FIXTURE")
    expect("fixture: check with no mutant", {**manifest(), "bin/design/fixture-tests.js": "const MUTANTS = [];"}, "E-FIXTURE")
    expect("fixture: a multi-page run with a missing page", manifest(runs=[{"pages": ["TST-001/fail.html", "TST-001/nope.html"], "expect": "fail", "contains": "x"}, {"page": "TST-001/pass.html", "expect": "pass"}]), "E-FIXTURE")
    expect("fixture: a valid multi-page run", manifest(runs=[{"pages": ["TST-001/fail.html", "TST-001/pass.html"], "expect": "fail", "contains": "x"}, {"page": "TST-001/pass.html", "expect": "pass"}]), None)
    axe_fx = {"rules": ["TST-001"], "audit": "wcag-audit.js", "axe": ["label"],
              "runs": [{"page": "TST-001/fail.html", "expect": "fail", "axeRule": "label"}, {"page": "TST-001/pass.html", "expect": "pass"}]}
    expect("fixture: an axe fixture for a rule the Verify lists", {**base, **pages, "spec/fixtures/manifest.json": json.dumps({"fixtures": [axe_fx]})}, None)
    expect("fixture: an axe fixture for a rule the Verify does not list", {**base, **pages, "spec/fixtures/manifest.json": json.dumps({"fixtures": [{**axe_fx, "axe": ["button-name"]}]})}, "E-FIXTURE")
    expect("fixture: an axe fail run that names no rule", {**base, **pages, "spec/fixtures/manifest.json": json.dumps({"fixtures": [{**axe_fx, "runs": [{"page": "TST-001/fail.html", "expect": "fail"}, {"page": "TST-001/pass.html", "expect": "pass"}]}]})}, "E-FIXTURE")
    expect("fixture: a valid manifest", manifest(), None)
    expect("fixture: path-qualified audit in Verify matches by name", {**manifest(), "spec/test.md": GOOD.replace("`keyboard-audit.js#positive-tabindex`", "`bin/design/keyboard-audit.js#positive-tabindex`")}, None)
    # negative controls: changed in a way that is NOT a violation; it must stay silent
    expect("manual only, with a procedure", with_verify(["- manual: [procedure](manual-checks.md#tst-001)"]), None)
    expect("an axe rule this suite runs", with_verify(["- axe: `label`"]), None)
    expect("a best-practice axe rule this suite now runs", with_verify(["- axe: `landmark-unique`"]), None)
    expect("an axe rule this suite does not run, beside a manual procedure", with_verify(["- axe: `color-contrast-enhanced`", "- manual: [procedure](manual-checks.md#tst-001)"]), None)
    expect("stack-annotated audit", with_verify(["- audit: `keyboard-audit.js#mouse-only` [stack: Stimulus]"]), None)
    expect("path-qualified audit", with_verify(["- audit: `bin/design/keyboard-audit.js#positive-tabindex`"]), None)
    expect("trailing explanation on an entry", with_verify(["- audit: `keyboard-audit.js#viewport-width` (a width option; run once per layout)"]), None)
    expect("retired status", with_rule(GOOD.replace("Stable.", "Retired. Replaced by TST-002.")), None)
    expect("ordinary words", {**base, "spec/other.md": "Essential for a bank of switches, and a partner you trust.\n"}, None)
    expect("link target is a path", {**base, "spec/other.md": "See [the original](../archive/human-essentials/design.md).\n"}, None)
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
