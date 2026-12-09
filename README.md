# Video factory

An AI-operated factory for vertical short videos (TikTok, YouTube Shorts, Instagram Reels), on any theme, for as many accounts as you like.

An AI agent (built for Claude Code; any agent that can read files, run commands and drive a browser can follow it) researches the facts, writes the script, generates a synthetic voice, builds the video in [Remotion](https://www.remotion.dev/) (React), renders it, runs an automatic quality check with a separate tester agent, and drops the finished video in `final/` with its thumbnail, caption and fact sheet. **The human validates every video and gives the go-ahead**; the agent then publishes it from the human's own browser.

- **For humans**: read this file, then talk to the agent (see [Quickstart](#quickstart)).
- **For AI agents**: read [`AGENTS.md`](AGENTS.md) first, then [`FACTORY-SPEC.md`](FACTORY-SPEC.md).

## What it makes

Every video is 1080×1920, 30 fps, H.264, with a synthetic narration, word-by-word subtitles, no gap of silence longer than 0.5 s, and a loop between the last frame and the first.

| Format | Length | What it is |
|---|---|---|
| **Anecdote** | about 45 s by default (about 60 s when the topic has a real thread; set per account) | One surprising fact, proven by the image, told as a single thread |
| **Quiz** | about 55 s | 7 questions with three choices, rising difficulty (2 medium, 3 hard, 2 expert), a countdown, then the answer; viewers comment their score |
| **Deep dive** | 65 to 90 s | A three-act story; rare |
| **Scenario** (trial) | 45 to 70 s | A "What if…?" hypothesis with verified figures and strict guardrails |

Each account has its own theme, art direction, voice and signature phrases; the rules common to every account live in [`FACTORY-SPEC.md`](FACTORY-SPEC.md). Some of them are **non-negotiable** (two sources per displayed fact; nothing published without your go-ahead; licensed material only; no cloned third-party voice; secrets out of the repository), others are **factory defaults** an account can change (minimal budget, no AI-generated images, no music, almost no sound effects).

## How it works

```
you name a theme ──► the agent sets up the account (look, voice, signatures) ──► you validate the first episodes
                                                                                         │
     ┌───────────────────────────────────────────────────────────────────────────────────┘
     ▼
 topic + facts (2 sources) ─► script ─► voice (tools/voice.py) ─► Remotion composition ─► test stills
     ─► render ─► video-tester agent (tools/check_video.py, fixes, max 3 re-renders) ─► final/<folder>/
     ─► you watch and approve ─► agent publishes from your browser ─► PUBLISHED.md ─► tools/cleanup.py
```

## Prerequisites

| What | Why | Install |
|---|---|---|
| macOS or Linux | The tools and paths assume a Unix shell; the storage cleanup uses the system Trash (macOS, or `gio trash` on Linux) | |
| Node.js 18 or later | Remotion | [nodejs.org](https://nodejs.org/), or `brew install node` |
| ffmpeg (with ffprobe) | Audio processing, QC, final encodes | `brew install ffmpeg` or `sudo apt install ffmpeg` |
| `uv` and Python 3.11 | The Python tools run with `uv run --with <deps> ...`, no virtualenv to manage | `brew install uv` or see [docs.astral.sh/uv](https://docs.astral.sh/uv/); then `uv python install 3.11` |
| An ElevenLabs account (optional) | Natural voices with word timings for the subtitles; paid plans grant commercial use | [elevenlabs.io](https://elevenlabs.io/). Without it, use Piper (local, free; no word timings) |
| Chrome with the Claude in Chrome extension | Publishing from your browser, where you are logged in to each platform | Chrome Web Store |
| An AI agent | Operates the factory | [Claude Code](https://docs.claude.com/en/docs/claude-code/overview) recommended |

Remotion downloads its own headless browser (`chrome-headless-shell`) on the first render.

## Setup

```
git clone <this repository> video-factory
cd video-factory/engine && npm install
```

**Voice key (ElevenLabs).** The key never goes in the repository. Either export it in your shell profile:

```
export ELEVENLABS_API_KEY=...
```

or store it in a file only you can read (typed without echo, so it stays out of your shell history):

```
mkdir -p ~/.config/video-factory
read -rs KEY && printf '%s' "$KEY" > ~/.config/video-factory/elevenlabs.key && unset KEY
chmod 600 ~/.config/video-factory/elevenlabs.key
```

Do not paste the key into the conversation with the agent.

**Check the engine.** From `engine/`, `npx remotion studio` opens the preview in your browser.

**Open the repository with your agent** (for Claude Code: `claude` at the repository root). It reads `CLAUDE.md`, which loads `AGENTS.md`.

## Quickstart

You drive the factory by talking to the agent. Examples:

- "Create a new account about **the history of everyday objects**." The agent follows the `new-account` skill: brief, research of neighbouring accounts, three looks to choose from on still images, voices for you to listen to, signature phrases, profile picture, then a first anecdote and a first quiz for you to validate.
- "Make today's anecdote for **old-objects**."
- "Make a quiz for **kitchen-chem** on acids and bases."
- "Run the tester on `final/2027-01-10-quiz-chemistry-03`."
- "I approve `final/2027-01-10-quiz-chemistry-03`. Publish it at 17:00 on TikTok, YouTube and Instagram."
- "Clean up storage."
- "What did we publish this week for **old-objects**, and what's in reserve?"

What you do yourself: choose the themes and looks, listen to the voices, create the platform accounts and stay logged in to them in Chrome, watch every video before approving it, handle any login, CAPTCHA or verification, and empty the Trash when you want the space back.

## Folder map

```
video-factory/
  README.md              this file
  AGENTS.md              operating manual for AI agents (read order, rules, workflows, guardrails)
  CLAUDE.md              imports AGENTS.md for Claude Code
  FACTORY-SPEC.md        the factory rules, common to every account
  accounts/
    _template/           template of a new account (ACCOUNT.md, agent.md, research.md, fact-sheet.md, skills/)
    <id>/                one folder per account: sheet, overrides, research, facts, profile, art-direction boards
  .claude/
    agents/              video-tester, and one account-<id> agent per account
    skills/              generic skills: art-direction, writing-anecdote, writing-quiz, writing-scenario,
                         staging, motion-design, scene-3d, voice-pacing, writing-caption, first-comment,
                         publishing, storage-cleanup, new-account
  engine/                Remotion project
    src/core/            shared components: themes, subtitles, labels, stamp, counter, thumbnail, avatar, timing
    src/formats/         generic, theme-agnostic templates: Anecdote, Quiz
    src/accounts/<id>/   account-specific scenes and compositions
    src/Root.tsx         registers the compositions
    scripts/             narration, one <episode>.voice.json per episode
    public/              generated voice (voice/<episode>/) and account assets (accounts/<id>/)
    render/              work renders (not in git)
    sandbox/<name>/      trial scenes kept outside the shared code, created on demand (skill scene-3d)
  tools/
    voice.py             narration generator (ElevenLabs or Piper)
    voice_pace.py        measures and tightens an existing narration (pauses, tempo), without generating again
    check_video.py       automatic QC: format, duration, loudness, silences, black/frozen frames, contact sheets
    cleanup.py           moves published episodes' heavy files to the Trash (dry run by default, --go to act)
    new_account.py       scaffolds a new account and its agent
    make_tick.py         generates the quiz countdown tick
  qc/                    QC folders written by check_video.py (not in git)
  final/                 one finished video per folder: final/YYYY-MM-DD-<format>-<topic>/
```

A delivery folder holds `video.mp4`, `video-upload.mp4` (under 10 MB, for browser upload), `thumbnail.jpg`, `caption.txt`, `comment.txt` (the account's first comment), `fact-sheet.md`, `TESTER-REPORT.md`, `preview.jpg`, and `PUBLISHED.md` once published.

## Licensing notes

- **Remotion** is not open source in the usual sense: its licence is free for individuals and small companies, and a company licence is required above that size. Check the current terms at [remotion.dev/license](https://www.remotion.dev/license) before using this for a business.
- **Voice**: use only voices whose licence covers commercial use on social platforms. On ElevenLabs this depends on your plan (free plans do not include commercial rights); each Piper voice model has its own licence, listed on its model card, and some are non-commercial. Never clone someone else's voice.
- **Data, images and fonts**: every asset needs a licence that covers the use, recorded in the episode's fact sheet, and the attribution it requires appears in the video and in the caption (for example "© OpenStreetMap contributors", or the author and licence of a Wikimedia Commons file). The engine uses Google Fonts, under the SIL Open Font License.
- **This repository** has no licence file yet: add one before publishing it.

## Secrets and privacy

- API keys stay out of the repository: environment variables or `~/.config/video-factory/`.
- The agent never types passwords or verification codes; you stay logged in to the platforms in your own browser.
- Work outputs (`engine/render/`, `qc/`) and the finished videos are meant to stay out of git: check `.gitignore` before pushing.
- Before pushing, check that no account folder contains personal data you do not want public. The non-video files of `final/` (captions, fact sheets, `PUBLISHED.md` with your platform URLs) are committed by default; ignore `final/` entirely if you prefer.
