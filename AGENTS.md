# AGENTS.md: operating manual for AI agents

This repository is a factory of vertical short videos (1080×1920, 30 to 90 s) for TikTok, YouTube Shorts and Instagram Reels. It runs several accounts, each on its own theme. **You, the AI agent, do the work**: research, scripts, narration, Remotion compositions, renders, quality control, delivery, and publishing through the user's browser. **The user decides**: themes, art direction, voice, and the approval of every video before it is published.

`CLAUDE.md` imports this file for Claude Code. Other agents read it directly.

## Read order

1. This file.
2. `FACTORY-SPEC.md`: the factory rules (non-negotiable rules, factory defaults, formats, production chain, tester, sound, validation, publishing).
3. For any task about an account: `accounts/<id>/ACCOUNT.md`, and the account's agent `.claude/agents/account-<id>.md`.
4. The generic skill(s) for the task, `.claude/skills/<skill>/SKILL.md`, **then** the account's override `accounts/<id>/skills/<skill>.md` if it exists.
5. When choosing or writing a topic: `accounts/<id>/research.md` and `accounts/<id>/fact-sheet.md`.
6. Before running a tool: the header of `tools/<tool>.py` (exact usage line and dependencies).
7. Before writing a composition: the header comments of the format in `engine/src/formats/` and of the components in `engine/src/core/` you use.

## Precedence

Three levels; **the most specific wins**:

1. `FACTORY-SPEC.md` (factory rules),
2. generic skills in `.claude/skills/` (how to write and stage each format),
3. the account: `accounts/<id>/ACCOUNT.md` and its overrides `accounts/<id>/skills/<skill>.md`.

The **non-negotiable rules** (`FACTORY-SPEC.md`, section 1.1) and the **guardrails** below apply at every level and cannot be overridden by an account file. The user's explicit instruction in the conversation beats the docs, except for the guardrails. When two documents of the same level contradict each other, ask the user, then fix the document.

## Working with different agents

- **Claude Code**: `CLAUDE.md` loads this file. Skills in `.claude/skills/` are discovered automatically from their `description`. Agents in `.claude/agents/` (`video-tester`, `account-<id>`) can be launched as sub-agents by name.
- **Other agents**: each `SKILL.md` is a plain Markdown instruction file with a YAML header; read the one whose `description` matches the task. Each file in `.claude/agents/` is a role: when you cannot launch it as a sub-agent, play it in a separate pass. For the tester, use a fresh session or context if you can, so that you look at the video as a newcomer.

| Task | Skill or agent |
|---|---|
| Start an account on a new theme | skill `new-account` |
| Choose, apply or judge a look | skill `art-direction` |
| Write an anecdote or a deep dive | skill `writing-anecdote` |
| Write a quiz | skill `writing-quiz` |
| Write a "What if…?" episode | skill `writing-scenario` |
| Split into shots, objects on screen, subtitles, gaps | skill `staging` |
| Animate a video, make a render more dynamic, write an animation brief | skill `motion-design` |
| Build a 3D scene (three.js) | skill `scene-3d` |
| Speed up or tighten the voice, re-time the subtitles | skill `voice-pacing` |
| Caption, credits, hashtags, thumbnail | skill `writing-caption` |
| Test a rendered video | agent `video-tester` |
| First comment under each video (write it, post it, pin it) | skill `first-comment` |
| Publish an approved video | skill `publishing` |
| Free disk space after publishing | skill `storage-cleanup` |
| Anything about one account | agent `account-<id>` |

## Conventions

- **Account id**: short, lowercase, letters, digits and hyphens (`kitchen-chem`). It names `accounts/<id>/`, the theme in `engine/src/core/themes.ts`, `engine/src/accounts/<id>/`, `engine/public/accounts/<id>/` and the agent `account-<id>`.
- **Episode name**: `<episode>` = `<format>-<topic>`, lowercase with hyphens (`quiz-chemistry-03`, `anecdote-printing-press`). Keep `<topic>` unique across all accounts. The same name is used for:
  - the narration `engine/scripts/<episode>.voice.json`,
  - the voice folder `engine/public/voice/<episode>/`,
  - the Remotion composition id (letters, digits and hyphens only),
  - the renders `engine/render/<episode>-raw.mp4` and `engine/render/<episode>.mp4`,
  - the QC folder `qc/check-<episode>/` written by `tools/check_video.py`,
  - the delivery folder `final/YYYY-MM-DD-<episode>/`, dated with the **planned publication date**.
  `tools/cleanup.py` finds an episode's work files by this name: do not rename half-way.
- **Languages**: repository docs, code and comments in English; everything the audience sees or hears (narration, on-screen text, captions) in the account's language. The account agent answers in the account's language.
- **Dates**: ISO (`YYYY-MM-DD`), times with their time zone.

## Workflows

### Create a new account

Follow the skill `new-account`. In short: theme brief and audience → `tools/new_account.py <id>` → research of 2 or 3 neighbouring accounts → art direction compared on still images → theme in `engine/src/core/themes.ts` → a licensed voice the user chose by ear → signature phrases → profile picture and thumbnail → one episode of each format, validated by the user before anything is published.

### Make an episode

1. **Read** `ACCOUNT.md` (settings, signatures, voice, register), `research.md` and `fact-sheet.md`, the format's skill and `staging`, and their overrides.
2. **Topic**: if the user gave none, propose two or three, checked against the register (no repeats), the research file (not a neighbour's video) and the calendar (seasonal topics are ready three days ahead).
3. **Facts**: write the episode's section in `accounts/<id>/fact-sheet.md`: two sources per fact, licences of every asset, rejected facts.
4. **Script**: following the format's skill, in the account's language and tone, with its signatures word for word.
5. **Narration**: `engine/scripts/<episode>.voice.json`, with an `engine` block (the account's ElevenLabs or Piper settings, copied from `ACCOUNT.md`) and a `lines` object, one line per shot. Key names are those the format expects (for example `q1` for a question read aloud and `a1` for its answer in a quiz). `engine/scripts/example-anecdote.voice.json` and `example-quiz.voice.json` show the shape; the header of `tools/voice.py` is the reference.
6. **Voice**: from the repository root, `python3 tools/voice.py engine/scripts/<episode>.voice.json engine/public/voice/<episode>` (ElevenLabs; for a Piper voice, `uv run --python 3.11 --with piper-tts tools/voice.py ...`; the header of the tool is the reference). Check the printed durations and levels. A voice API error is reported, never retried in a loop (each call costs credits).
7. **Assets**: prepared images and data in `engine/public/accounts/<id>/`, each one listed with its licence in the fact sheet.
8. **Composition**: the episode's props (shots or questions, labels, theme `"<id>"`, `episode: "<episode>"`, the narration `lines`) in `engine/src/accounts/<id>/`, for a generic format from `engine/src/formats/` (props documented at the top of each file) or for an account scene. Register it in `engine/src/Root.tsx` with id `<episode>` and the format's `calculateMetadata`, so the duration follows the narration. `engine/src/examples.ts` and the `example-anecdote` / `example-quiz` compositions show the pattern; `engine/src/accounts/README.md` explains the account folder.
9. **Test stills**: before any full render, render four to eight key frames from `engine/` with `npx remotion still src/index.ts <episode> render/<episode>-still-<frame>.png --frame=<frame>` (opening, a shot with text, a subtitle, the reveal, the end), look at them side by side, and fix what is wrong. The studio (`npx remotion studio`) helps to scrub through the timeline.
10. **Render**: see "Render" below.
11. **Test**: see "Test" below.
12. **Deliver**: see "Deliver to final/" below.
13. **Tell the user**: the folder, the verdict, the reservations, and what to watch for. Then wait for their approval.

### Render (with the lock)

One full render at a time across the whole repository, whatever the account. The lock is the directory `engine/.render-lock`: `mkdir` is atomic, so it fails if someone else holds the lock.

```
cd engine
if mkdir .render-lock; then
  npx remotion render src/index.ts <episode> render/<episode>-raw.mp4 --concurrency=2 --timeout=300000
  status=$?
  rmdir .render-lock
  [ $status -eq 0 ] && ffmpeg -y -loglevel error -i render/<episode>-raw.mp4 -c copy -movflags +faststart render/<episode>.mp4
else
  echo "Another render is running: wait and retry"
fi
```

- Always release the lock (`rmdir`), whether the render succeeded or failed.
- Renders take minutes (about 4 minutes per 30 s of video): run them in the background if your tool times out on long commands, and keep the lock until the render ends.
- If `mkdir` fails, wait and retry every minute. If no render is running (`pgrep -fl "remotion.*render"` shows nothing) and the lock is old, it is stale: remove it with `rmdir` and tell the user.
- Keep `--concurrency=2` and `--timeout=300000`: default parallelism once crashed for an unidentified reason.
- **Never kill `chrome-headless-shell`** or any Chrome process: other renders, the studio and the user's browser depend on them. If your render hangs, stop your own command only.

### Test

Hand the rendered video to the `video-tester` agent (Claude Code: launch it by name; other agents: a separate pass following `.claude/agents/video-tester.md`). Give it the account id, the episode name, the video path (`engine/render/<episode>.mp4`) and the delivery folder name. It runs `tools/check_video.py`, reviews every contact sheet, fixes code within **three re-renders at most**, never changes art direction, script or facts (it reports them), and writes `final/<folder>/TESTER-REPORT.md` with a verdict: "Ready to publish", "Ready with reservations" or "Do not publish". No video is delivered without this verdict.

### Deliver to final/

Folder `final/YYYY-MM-DD-<episode>/`. With a "Do not publish" verdict, deliver only the report and tell the user.

```
F=final/YYYY-MM-DD-<episode>
mkdir -p "$F"
cp engine/render/<episode>.mp4 "$F/video.mp4"

# upload copy under 10 MB (browser upload limit): two-pass H.264, 9.2 MB budget
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$F/video.mp4")
V=$(python3 -c "print(int(9.2 * 8000 / $D - 128))")     # video kbit/s, leaving 128 kbit/s for audio
P="${TMPDIR:-/tmp}/vf-2pass"
ffmpeg -y -loglevel error -i "$F/video.mp4" -c:v libx264 -preset slow -b:v ${V}k -pix_fmt yuv420p -pass 1 -passlogfile "$P" -an -f mp4 /dev/null
ffmpeg -y -loglevel error -i "$F/video.mp4" -c:v libx264 -preset slow -b:v ${V}k -pix_fmt yuv420p -pass 2 -passlogfile "$P" -c:a aac -b:a 128k -movflags +faststart "$F/video-upload.mp4"
ls -l "$F/video-upload.mp4"     # must be under 10,000,000 bytes; if not, lower the 9.2 budget and redo

# preview: key frames side by side
ffmpeg -y -loglevel error -i "$F/video.mp4" -vf "fps=1/5,scale=216:-1,tile=6x2" -frames:v 1 -q:v 3 "$F/preview.jpg"
```

Then add:

- `thumbnail.jpg`: from `engine/`, render the generic `thumbnail` still with the account's theme and the episode's title in brand labels, for example `npx remotion still src/index.ts thumbnail ../final/<folder>/thumbnail.jpg --props='{"theme":"<id>","labels":[{"text":"First line"},{"text":"second line","accent":true}],"image":"accounts/<id>/<picture>"}'` (props in `engine/src/core/Thumbnail.tsx`), then check it at 200 px wide (skill `writing-caption`);
- `caption.txt`: skill `writing-caption`;
- `comment.txt`: the account's first comment, posted and pinned after publishing (skill `first-comment`);
- `fact-sheet.md`: the episode's section of `accounts/<id>/fact-sheet.md`;
- `TESTER-REPORT.md`: already written by the tester.

Update the episode's row in the account register ("delivered") and tell the user.

### Publish

Only after the user's explicit approval of that video (or of a batch they named): skill `publishing`. It covers TikTok Studio, YouTube Studio and Instagram on the web, scheduling, the AI-content labels, reading and verifying the exact URLs, `PUBLISHED.md` and the register. Then post and pin the first comment (skill `first-comment`).

### Clean up storage

After every publication: skill `storage-cleanup`. Run `tools/cleanup.py` as a dry run, read the list, then run it with `--go`. Report how many MB went to the Trash.

### Change shared engine code

`engine/src/core/`, `engine/src/formats/`, `engine/src/Root.tsx` and the tools are shared by every account:

- **Backward-compatible only**: new props and options are optional, with defaults that reproduce today's output exactly. Never rename or remove a prop, a theme field or a component another account uses.
- An account-specific need goes in `engine/src/accounts/<id>/`, not in `core/`.
- Never edit another account's theme, scenes or assets.
- After a change, render a still of another account's composition (or of `example-anecdote` and `example-quiz`) to check that nothing else moved, and type-check the project (`npx tsc --noEmit` in `engine/`).

## Guardrails

- **Nothing is published without explicit approval**, video by video or for a batch the user names. A schedule discussed earlier is not an approval.
- **Never handle passwords**: never type a password, an SMS code or a two-factor code, never create a platform account, never read or store credentials. Stop on any login page, CAPTCHA or verification and hand over to the user.
- **The Trash only, never permanent deletion**: files are removed with `tools/cleanup.py` or the system Trash (`trash <path>` on macOS, `gio trash <path>` on Linux), never with `rm`. The only exception is the render lock directory, released with `rmdir`. Emptying the Trash is the user's decision.
- **The render lock**: one full render at a time (`engine/.render-lock`), always released.
- **Never kill `chrome-headless-shell`** (or any Chrome process).
- **Keep shared engine files backward-compatible** (see above).
- **Secrets stay out of the repository**: the ElevenLabs key lives in `ELEVENLABS_API_KEY` or `~/.config/video-factory/elevenlabs.key`. Never print it, copy it, commit it, or ask the user to paste it into the conversation.
- **Facts and licences**: two sources per displayed fact; licensed assets only, with their attribution; never a clone of a third party's voice.
- **The account's identity** (art direction, voice, signature phrases) changes only at the user's request.
- **Platforms**: publish only; never like, follow, comment or message from an account, never change account settings that were not asked for, and decline optional cookies.
- **Git**: do not commit or push unless the user asks.
