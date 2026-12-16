#!/usr/bin/env python3
"""Check commit messages and PR titles against Conventional Commits, and reject AI attribution.

Header format:  type(scope)!: subject
  - type:    one of TYPES below
  - scope:   optional, lowercase kebab-case (e.g. issues-to-roadmap)
  - !:       optional, marks a breaking change
  - subject: imperative, no trailing period, header at most MAX_HEADER chars

Attribution (see .claude/rules/no-attribution.md): commit messages must not carry Claude
co-author or session trailers, "Generated with/by Claude Code" lines or session links; PR bodies
must not carry those, "Requested by ... [project thread]" lines or claude-projects-attribution
comments. Human Co-Authored-By trailers are allowed.

Usage:
  python3 scripts/commit_lint.py --title "feat(x): add y"   # one header (PR title)
  python3 scripts/commit_lint.py --file .git/COMMIT_EDITMSG # commit-msg hook
  python3 scripts/commit_lint.py --range origin/main..HEAD  # every non-merge commit
  python3 scripts/commit_lint.py --pr-body-file body.md     # PR body ("-" reads stdin)
  python3 scripts/commit_lint.py --strip-pr-body-file body.md  # print the body without attribution

Exit code 0 when all messages pass, 1 otherwise. Standard library only.
"""

from __future__ import annotations

import argparse
import re
import subprocess
import sys

TYPES = (
    "feat",
    "fix",
    "docs",
    "refactor",
    "test",
    "ci",
    "build",
    "perf",
    "style",
    "chore",
    "revert",
)
MAX_HEADER = 72

HEADER_RE = re.compile(
    r"^(?P<type>[a-z]+)"
    r"(?:\((?P<scope>[^()]*)\))?"
    r"(?P<breaking>!)?"
    r": (?P<subject>\S.*)$"
)
SCOPE_RE = re.compile(r"^[a-z0-9]+(?:[-/.][a-z0-9]+)*$")
# Squash merges append " (#123)"; it does not count toward the limit.
PR_SUFFIX_RE = re.compile(r" \(#\d+\)$")
# Messages git or GitHub write on their own; skipped, not judged.
AUTO_RE = re.compile(r'^(Merge |Revert "|fixup! |squash! |amend! )')

# Attribution lines Claude Code or the platform add. Matched per line, case-insensitively, at the
# start of the line (except session links), so prose that quotes a pattern passes.
COMMIT_ATTRIBUTION = (
    (re.compile(r"^co-authored-by:.*<noreply@anthropic\.com>", re.I), "Claude Co-Authored-By trailer"),
    (re.compile(r"^claude-session:", re.I), "Claude-Session trailer"),
    (re.compile(r"^[_*]*(?:\U0001F916\s*)?generated (?:with|by) \[?claude code", re.I), "'Generated with Claude Code' line"),
    (re.compile(r"claude\.ai/code/session_", re.I), "Claude session link"),
)
PR_ATTRIBUTION = COMMIT_ATTRIBUTION + (
    (re.compile(r"^<!--\s*claude-projects-attribution", re.I), "claude-projects-attribution comment"),
    (re.compile(r"^[_*]*requested by .*\[project thread\]", re.I), "'Requested by' line"),
)


def check_attribution(text: str, patterns=COMMIT_ATTRIBUTION) -> list[str]:
    """Return one problem per attribution line found in a commit message or PR body."""
    problems = []
    for line in text.splitlines():
        if line.startswith("#"):
            continue
        for pattern, name in patterns:
            if pattern.search(line.strip()):
                problems.append(f"remove the {name}: {line.strip()[:80]}")
                break
    return problems


def strip_attribution(text: str, patterns=PR_ATTRIBUTION) -> str:
    """Return text without attribution lines, and without a `---` rule left dangling at the end."""
    kept = [
        line for line in text.splitlines()
        if line.startswith("#") or not any(p.search(line.strip()) for p, _ in patterns)
    ]
    while kept and kept[-1].strip() in ("", "---"):
        kept.pop()
    while kept and not kept[0].strip():
        kept.pop(0)
    return "\n".join(kept) + ("\n" if kept and text.endswith("\n") else "")


def check_header(header: str) -> list[str]:
    """Return a list of problems with one header line (empty when valid)."""
    if AUTO_RE.match(header):
        return []
    match = HEADER_RE.match(header)
    if not match:
        return [
            "header must look like 'type(scope): subject' "
            f"(types: {', '.join(TYPES)})"
        ]
    problems = []
    if match["type"] not in TYPES:
        problems.append(f"unknown type '{match['type']}' (use one of: {', '.join(TYPES)})")
    scope = match["scope"]
    if scope is not None and not SCOPE_RE.match(scope):
        problems.append(f"scope '{scope}' must be lowercase kebab-case")
    subject = match["subject"].rstrip()
    if subject.endswith("."):
        problems.append("subject must not end with a period")
    length = len(PR_SUFFIX_RE.sub("", header))
    if length > MAX_HEADER:
        problems.append(f"header is {length} chars, limit is {MAX_HEADER}")
    return problems


def first_line(message: str) -> str:
    for line in message.splitlines():
        if line.strip() and not line.startswith("#"):
            return line.rstrip()
    return ""


def commits_in_range(rev_range: str) -> list[tuple[str, str]]:
    """Return (short sha, full message) for every non-merge commit in the range."""
    out = subprocess.run(
        ["git", "log", "--no-merges", "--format=%h%x00%B%x1e", rev_range],
        check=True,
        capture_output=True,
        text=True,
    ).stdout
    commits = []
    for record in out.split("\x1e"):
        record = record.strip("\n")
        if record:
            sha, message = record.split("\x00", 1)
            commits.append((sha, message))
    return commits


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    group = parser.add_mutually_exclusive_group(required=True)
    group.add_argument("--title", help="check one header, e.g. a PR title")
    group.add_argument("--file", help="check the first line of a commit message file")
    group.add_argument("--range", help="check every non-merge commit in a git range")
    group.add_argument("--pr-body-file", help="check a PR body for attribution ('-' reads stdin)")
    group.add_argument("--strip-pr-body-file", help="print a PR body with attribution removed ('-' reads stdin)")
    args = parser.parse_args()

    if args.strip_pr_body_file is not None:
        if args.strip_pr_body_file == "-":
            body = sys.stdin.read()
        else:
            with open(args.strip_pr_body_file, encoding="utf-8") as fh:
                body = fh.read()
        sys.stdout.write(strip_attribution(body))
        return 0

    if args.pr_body_file is not None:
        if args.pr_body_file == "-":
            body = sys.stdin.read()
        else:
            with open(args.pr_body_file, encoding="utf-8") as fh:
                body = fh.read()
        problems = check_attribution(body, PR_ATTRIBUTION)
        for problem in problems:
            print(f"FAIL PR body: {problem}")
        if problems:
            print("\nSee .claude/rules/no-attribution.md. Edit the PR body; the check runs again.")
            return 1
        print("OK: PR body has no attribution")
        return 0

    if args.title is not None:
        items = [("title", args.title.strip())]
    elif args.file is not None:
        with open(args.file, encoding="utf-8") as fh:
            # `git commit -v` appends the diff below a scissors line; it is not the message.
            items = [("message", fh.read().split("# ------------------------ >8", 1)[0])]
    else:
        items = commits_in_range(args.range)

    failed = 0
    for label, message in items:
        header = first_line(message)
        problems = check_header(header)
        if label != "title":
            problems += check_attribution(message)
        if problems:
            failed += 1
            print(f"FAIL {label}: {header}")
            for problem in problems:
                print(f"  - {problem}")
    if failed:
        print(f"\n{failed} of {len(items)} failed. See CONTRIBUTING.md#commit-messages.")
        return 1
    print(f"OK: {len(items)} checked")
    return 0


if __name__ == "__main__":
    sys.exit(main())
