"""Creates a new account from the template.

Copies accounts/_template/ to accounts/<id>/ (every file except agent.md), and accounts/_template/agent.md to
.claude/agents/account-<id>.md, replacing every "<id>" placeholder with the account id.
Refuses if the account folder or its agent file already exists. Nothing else is touched.

The id is the account's short name: lowercase letters, digits and hyphens, starting with a letter or digit
(for example "space-facts" or "quiz42").

Usage: python3 tools/new_account.py <id>
"""
import argparse
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ID_PATTERN = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
PLACEHOLDER = "<id>"


def fill(path: Path, account: str) -> None:
    """Replaces the placeholder in a text file; binary files are left as they are."""
    try:
        text = path.read_text(encoding="utf-8")
    except (UnicodeDecodeError, OSError):
        return
    if PLACEHOLDER in text:
        path.write_text(text.replace(PLACEHOLDER, account), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(
        description="Create accounts/<id>/ and .claude/agents/account-<id>.md from accounts/_template/.",
        epilog="Example: python3 tools/new_account.py space-facts",
    )
    ap.add_argument("id", help="account id: lowercase letters, digits and hyphens (e.g. space-facts)")
    account = ap.parse_args().id

    if not ID_PATTERN.match(account) or len(account) > 40:
        sys.exit(f'Invalid id "{account}": use lowercase letters, digits and single hyphens, at most 40 characters (e.g. space-facts).')
    template = ROOT / "accounts" / "_template"
    agent_template = template / "agent.md"
    if not template.is_dir():
        sys.exit(f"Template not found: {template.relative_to(ROOT)}/")
    if not agent_template.is_file():
        sys.exit(f"Agent template not found: {agent_template.relative_to(ROOT)}")
    target = ROOT / "accounts" / account
    agent = ROOT / ".claude" / "agents" / f"account-{account}.md"
    for existing in (target, agent):
        if existing.exists():
            sys.exit(f"{existing.relative_to(ROOT)} already exists: nothing was changed.")

    shutil.copytree(template, target, ignore=lambda d, names: ["agent.md"] if Path(d) == template else [])
    for f in sorted(target.rglob("*")):
        if f.is_file():
            fill(f, account)
    agent.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(agent_template, agent)
    fill(agent, account)

    print(f"Created {target.relative_to(ROOT)}/")
    for f in sorted(target.rglob("*")):
        if f.is_file():
            print(f"  {f.relative_to(ROOT)}")
    print(f"Created {agent.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
