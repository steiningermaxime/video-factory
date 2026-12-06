"""Storage cleanup: moves the heavy files of already published episodes to the Trash.

An episode counts as published when final/<folder>/PUBLISHED.md contains its three URLs:
a YouTube Short (youtube.com/shorts/...), a TikTok video (tiktok.com/@account/video/...) and an Instagram reel
(instagram.com/reel/... or instagram.com/<account>/reel/...). For each published episode:
  - right away: final/<folder>/video.mp4 (the master, tens of MB), its working renders in engine/render/, and its check
    folders or logs in engine/qc/ and qc/ (any file or folder whose name contains the episode name as a whole word;
    when two episode names match, such as quiz-planets and quiz-planets-2, the longer one owns the file; episode names
    come from final/ and from the narration scripts engine/scripts/<episode>.voice.json);
  - 7 days after the date in the folder name: video-upload.mp4, the light copy of what is online, kept a week
    to re-upload quickly if a platform has a problem.
Always kept: caption, thumbnail, preview, fact sheet, tester report, PUBLISHED.md, and everything needed to render again
(engine/src, engine/scripts, engine/public).

Folders are named final/YYYY-MM-DD-<format>-<topic>/; the episode name is <format>-<topic>.
Nothing is deleted for good: everything goes to the Trash (macOS: the `trash` command, or the Finder;
Linux: `gio trash`). Space is freed only when the Trash is emptied.

Usage: python3 tools/cleanup.py          (dry run: lists what would go)
       python3 tools/cleanup.py --go     (moves it to the Trash)
"""
import datetime
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPLOAD_COPY_DAYS = 7  # days video-upload.mp4 is kept after publication
PLATFORMS = {
    "YouTube": r"youtube\.com/shorts/[\w-]+",
    "TikTok": r"tiktok\.com/@[\w.-]+/video/\d+",
    "Instagram": r"instagram\.com/(?:[\w.]+/)?reels?/[\w-]+",
}
WORK_DIRS = ("engine/render", "engine/qc", "qc")


def size(p: Path) -> int:
    if p.is_dir():
        return sum(f.stat().st_size for f in p.rglob("*") if f.is_file())
    return p.stat().st_size


def owner(name: str, episodes: list[str]) -> str | None:
    """The episode a working file belongs to: its name must contain the episode name as a whole word
    (quiz-planets-01 does not catch quiz-planets-010). If several match (quiz-planets and quiz-planets-2 both match
    "quiz-planets-2.mp4"), the longest one owns it."""
    matches = [e for e in episodes if re.search(rf"(^|[-_]){re.escape(e)}([-_.]|$)", name)]
    return max(matches, key=len) if matches else None


def trash_command() -> list[str] | None:
    """The command that moves a path to the Trash on this system, or None if there is none (then nothing is deleted)."""
    if sys.platform == "darwin":
        return ["trash"] if shutil.which("trash") else ["osascript"]
    if sys.platform.startswith("linux") and shutil.which("gio"):
        return ["gio", "trash"]
    return None


def to_trash(p: Path, cmd: list[str]) -> None:
    if cmd == ["osascript"]:  # macOS before the `trash` command (macOS 14 and earlier)
        path = str(p).replace("\\", "\\\\").replace('"', '\\"')
        subprocess.run(["osascript", "-e", f'tell application "Finder" to delete POSIX file "{path}"'], check=True, capture_output=True)
    else:
        subprocess.run([*cmd, str(p)], check=True)


def main() -> None:
    if any(a in ("-h", "--help") for a in sys.argv[1:]):
        print(__doc__)
        return
    go = "--go" in sys.argv
    cmd = trash_command()
    if cmd is None:
        msg = "No Trash command on this system (macOS `trash`/Finder, or Linux `gio trash`): refusing to delete anything."
        if go:
            sys.exit(msg)
        print("warning:", msg, "(dry run continues)")

    final = ROOT / "final"
    folders = sorted(p for p in final.iterdir() if p.is_dir()) if final.exists() else []
    # every known episode name: delivered ones (final/) and ones in progress (a narration script in engine/scripts/)
    episodes = [re.sub(r"^\d{4}-\d{2}-\d{2}-", "", f.name) for f in folders if re.match(r"\d{4}-\d{2}-\d{2}-.", f.name)]
    episodes += [f.name.removesuffix(".voice.json") for f in (ROOT / "engine" / "scripts").glob("*.voice.json")]
    today = datetime.date.today()
    to_go: list[Path] = []
    for folder in folders:
        m = re.match(r"(\d{4}-\d{2}-\d{2})-(.+)", folder.name)
        if not m:
            continue
        published = folder / "PUBLISHED.md"
        if not published.exists():
            print(f"keep   {folder.name}: not published yet")
            continue
        text = published.read_text()
        missing = [name for name, pattern in PLATFORMS.items() if not re.search(pattern, text)]
        if missing:
            print(f"keep   {folder.name}: PUBLISHED.md has no {', '.join(missing)} URL")
            continue
        try:
            date = datetime.date.fromisoformat(m.group(1))
        except ValueError:
            print(f"keep   {folder.name}: invalid date in the folder name")
            continue
        episode = m.group(2)
        candidates = [folder / "video.mp4"]
        for work in (ROOT / d for d in WORK_DIRS):
            if work.exists():
                candidates += [p for p in sorted(work.iterdir()) if owner(p.name, episodes) == episode]
        if (today - date).days >= UPLOAD_COPY_DAYS:
            candidates.append(folder / "video-upload.mp4")
        to_go += [p for p in candidates if p.exists()]

    to_go = list(dict.fromkeys(to_go))  # a working file listed twice is trashed once
    total = 0
    for p in to_go:
        s = size(p)
        total += s
        print(f"{'trashed' if go else 'to trash'}  {s / 1e6:7.1f} MB  {p.relative_to(ROOT)}")
        if go and cmd is not None:
            to_trash(p, cmd)
    if not folders:
        print("No episode folders in final/: nothing to clean.")
    print(f"total: {total / 1e6:.0f} MB " + ("moved to the Trash (empty the Trash to free the space)" if go else "to free; run again with --go to move it to the Trash"))


if __name__ == "__main__":
    main()
