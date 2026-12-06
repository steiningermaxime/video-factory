---
name: storage-cleanup
description: Free disk space after publishing by moving the videos of already-published episodes and their work files (renders, QC folders) to the Trash. Use after every publication, once PUBLISHED.md is written, or whenever the user mentions space, storage or old videos.
---

# Storage cleanup

A finished video weighs 20 to 90 MB, and its work renders add as much again, three or four times over. At two videos per day per account, that is several gigabytes per month. This skill keeps the disk under control without ever losing anything that cannot be rebuilt.

## When

After every publication, right after writing `PUBLISHED.md` and updating the account register (`FACTORY-SPEC.md`, section 12, step 8). It can also be run at any time: the tool only touches published episodes.

## How

Run `python3 tools/cleanup.py` from the repository root (usage line at the top of the tool):

- without arguments, it is a **dry run**: it lists what would go, with sizes, and what it keeps and why;
- with `--go`, it moves those files to the Trash.

Always run the dry run first, read its output, then run `--go`.

The tool only handles an episode when `final/<folder>/PUBLISHED.md` contains the **three exact URLs** (the YouTube video, the TikTok video, the Instagram reel; the expected URL forms are in the tool's header). A profile URL is not enough. Otherwise it keeps the episode and says why.

| File | Fate |
|---|---|
| `final/<folder>/video.mp4` (the original) | Trash as soon as the episode is published |
| `engine/render/*<episode>*` (raw and intermediate renders) | Trash as soon as the episode is published |
| `qc/*<episode>*` and `engine/qc/*<episode>*` (contact sheets and QC logs, such as `qc/check-<episode>/`) | Trash as soon as the episode is published |
| `final/<folder>/video-upload.mp4` (light copy of what is online) | Trash 7 days after the folder's date, so it can be re-uploaded quickly if a platform has a problem |
| caption, thumbnail, preview, fact sheet, tester's report, `PUBLISHED.md` | Kept: a few MB, they are the account's memory |
| `engine/src`, `engine/scripts`, `engine/public` (voice, assets) | Kept: they allow any video to be rendered again |

Episode work files are found by the episode name (`<format>-<topic>`, the folder name without its date), matched as a whole word: name renders and QC folders with it (see `AGENTS.md`, naming).

## Rules

- **Never delete permanently**: everything goes through the system Trash (on macOS, the `trash` command or the Finder; on Linux, `gio trash`). Space is only freed once the Trash is emptied. Emptying it is the user's call, or the Finder's if they enabled "Remove items from the Trash after 30 days". Never change that setting for them, never run `rm` on these files.
- Never move to the Trash the video of an episode that is not yet published on all three platforms, however old it is.
- Do not run the cleanup while a render is running (the lock `engine/.render-lock` exists): the running render's files are not concerned, but it is safer to wait.
- After the cleanup, tell the user how many MB went to the Trash, and remind them that the space is freed when the Trash is emptied.
- An account that publishes on fewer than three platforms needs the tool's rule adapted first; until then, its episodes are kept and cleaned by hand, through the Trash, with the user's approval.
