# Video factory specification

This document holds the rules that apply to **every account**. It never names a particular account: whatever belongs to one account (theme, art direction, tone, voice, episodes) lives in `accounts/<id>/`.

**Three levels, from the most general to the most specific; the most specific wins:**

1. this document, for the factory rules;
2. the generic skills in `.claude/skills/`, for how to write and stage each format;
3. the account folder: its sheet `accounts/<id>/ACCOUNT.md` and its skill overrides `accounts/<id>/skills/<skill>.md`.

One exception: the **non-negotiable rules** of section 1.1 cannot be overridden at any level.

These rules come from producing real episodes and from what was learned while making them. What is not proven yet is listed in the last section.

## 1. Principles

### 1.1 Non-negotiable

- **Two sources per displayed fact.** Every fact shown on screen or said by the voice has two independent sources in the episode's fact sheet. When sources disagree, the screen shows a range ("about", "between X and Y"). Doubtful facts are dropped and noted as rejected. One fact sheet per episode.
- **Nothing is published without the user's go-ahead.** The factory drops each finished video in `final/`; the user watches it and approves it, video by video (or for a batch they name); only then is it published on the platforms (section 12).
- **Licensed material only.** Every source, image, data set, font and voice has a licence that covers the use. The licence is noted in the fact sheet; the attribution it requires appears on screen and in the caption.
- **No third-party voice.** Only voices whose licence covers the use; never a clone of someone else's voice.
- **Secrets stay out of the repository.** API keys live in environment variables or in `~/.config/video-factory/`. The factory never types a password or a verification code.

### 1.2 Factory defaults (an account may override them)

These are choices, not laws. An account that wants something else writes it in the "Overrides of factory defaults" table of its `ACCOUNT.md`, with the reason.

| Default | Rule | Why |
|---|---|---|
| **Minimal budget** | Free tools and free data. The only accepted expense is the synthetic-voice subscription, recorded in `ACCOUNT.md`. | Keeps an account viable before it earns anything. |
| **No AI-generated images** | Visuals are built from code, data and licensed images. The voice is the only synthetic element. | Trust, and clean licensing. An account that overrides this must also label its videos as AI-generated wherever the platform allows. |
| **No music** | The soundtrack is the voice. | Music needs a licence valid on every platform, and a mix that covers the voice hurts comprehension. |
| **Almost no sound effects** | Only the quiz countdown tick, one per digit. | Early test effects sounded cheap. If effects return, they follow the image (section 6). |
| **Cadence** | About 2 videos per day per account: one anecdote (or scenario) and one quiz. | A benchmark, set per account. |

### 1.3 Working method

- **A pilot before a template**: build one video end to end, judge it, then generalize.
- **Compare art directions on still images**: one still per proposal, assembled on one board, never a full video per proposal.
- **Inspiration, never copying**: study what works in neighbouring accounts (method, rhythm, formats); never copy their look, titles, topics or phrases.

## 2. Formats

The cadence is decided per account and written in its sheet (benchmark: 2 videos per day, one anecdote or scenario plus one quiz).

| Format | Duration | Role | Cadence before 10,000 followers |
|---|---|---|---|
| **Anecdote** | Per-account setting in `ACCOUNT.md`. Default about **45 s** (40 to 50 s); about **60 s** when the topic has a real thread. | One counter-intuitive fact, proven by the image, unrolled as a single thread. | Regular |
| **Quiz** | About **55 s**: 7 questions, raised level (2 medium, 3 hard, 2 expert). | Participation and comments (viewers post their score). | Regular |
| **Deep dive** | 65 to 90 s | A story in three acts; the longest format. Written with the anecdote skill, with three acts instead of one thread. | Rare |
| **Scenario** (trial) | 45 to 70 s | A "What if…?" hypothesis told with verified figures. Riskier than the others: see its guardrails. | Case by case |

Why the cadence favours short formats: TikTok's creator rewards only pay for videos longer than one minute, and only once an account has 10,000 followers and 100,000 views over 30 days (figures from third-party guides; check the current terms in the app). Before that threshold, length earns nothing; reach does.

| Skill | Use |
|---|---|
| `writing-anecdote` | Script of an anecdote (and of a deep dive) |
| `writing-quiz` | Questions, levels and timing of a quiz |
| `writing-scenario` | "What if…?" episodes and their guardrails |
| `staging` | Objects and rhythm on screen, word-by-word subtitles, "never a gap" |
| `motion-design` | Animation: rhythm on the voice, motion, camera and transitions, text placement, choice of a technique, vocabulary for briefs |
| `scene-3d` | A 3D scene in three.js (lighting, materials, camera, rendering), with a tested starter scene |
| `voice-pacing` | Measuring and tightening the voice: gaps, speed, pauses, subtitle timing |
| `art-direction` | Visual principle, palette, typography, safe zones; creating and judging an art direction |
| `writing-caption` | Caption, credits, hashtags, thumbnail |
| `publishing` | Browser publishing on TikTok, YouTube Shorts and Instagram |
| `first-comment` | The account's own first comment under each video: written at delivery, posted and pinned after publishing |
| `storage-cleanup` | Moving heavy files of published episodes to the Trash |
| `new-account` | From "the user names a theme" to the first validated episode |

Each account keeps a survey of neighbouring accounts in `accounts/<id>/research.md`.

## 3. Common rules for every episode

- **Opening signature**: the same phrase in every episode of the account, within the first second.
- **Closing signature**: the same phrase every time, on the framing of the first image, so the video loops cleanly.
- **Rhythm**: hard cuts; at most one zoom per video, shorter than one second; otherwise a slow camera drift.
- **Never a gap**: no more than 0.5 s of silence between two sentences of the voice, and the video ends on the last word (skill `staging`).
- **A voice that acts**: every sentence of the narration carries an intention; a calm narration from start to finish is a defect.
- **A thumbnail** per episode, with the title in the account's brand labels.
- **Word-by-word subtitles** of everything the voice says, timed on the real instant of each word, with the spoken word highlighted (skill `staging`).
- **Text**: readable without sound; safe zones respected (nothing important in the bottom 320 px or in the right-hand band; skill `art-direction`); centred texts centred on the middle of the frame, with equal margins (skill `motion-design`, "Text placement").
- **Subscribe mention**: see section 7.
- **Ending**: a question or a call to comment tied to the content (score, guess, personal experience).

## 4. Production chain

Use one episode name everywhere: `<episode>` = `<format>-<topic>` (for example `quiz-chemistry-03` or `anecdote-printing-press`). It names the narration script, the voice folder, the composition, the render files, the QC folder and the delivery folder. `tools/cleanup.py` relies on it to find an episode's work files.

1. **Topic and facts**: research; the episode's section in `accounts/<id>/fact-sheet.md`, with two sources per fact, the licence of every asset, and the rejected facts.
2. **Script**: following the format's skill. The narration goes in `engine/scripts/<episode>.voice.json`, one line per shot.
3. **Voice**: `tools/voice.py` generates `engine/public/voice/<episode>/` (`<key>.wav` per line, `durations.json`, and `words.json` with word timings when the engine provides them). Shot durations are computed from these files.
4. **Data and assets**: preparation scripts run with `uv run --with <deps> ...`. Prepared assets go to `engine/public/accounts/<id>/`; large raw downloads stay out of git.
5. **Composition**: Remotion (React). Either a generic format from `engine/src/formats/` or an account scene in `engine/src/accounts/<id>/`, with the account's theme from `engine/src/core/themes.ts` passed as a prop, registered in `engine/src/Root.tsx`.
6. **Test stills**: a few frames rendered with `npx remotion still` and reviewed side by side **before** any full render.
7. **Render**: under the render lock (`engine/.render-lock`, see `AGENTS.md`), from `engine/`: `npx remotion render src/index.ts <composition> render/<episode>-raw.mp4 --concurrency=2 --timeout=300000`, then `ffmpeg -i render/<episode>-raw.mp4 -c copy -movflags +faststart render/<episode>.mp4`. Default parallelism once crashed for an unidentified reason, hence `--concurrency=2`. Expect about 4 minutes per 30 s of video.
8. **Test**: the `video-tester` agent reviews the rendered video, fixes, re-renders and re-checks (section 5). No video is delivered without its verdict.
9. **Delivery**: the folder `final/YYYY-MM-DD-<episode>/` (section 11) with the MP4 (1080×1920, 30 fps, H.264 + AAC, `faststart`), the upload copy, the thumbnail, the caption, the fact sheet, the tester's report and a preview.

## 5. The tester

A separate agent from the one that produced the video: `.claude/agents/video-tester.md`, shared by all accounts. It watches the video as a viewer who discovers it on a phone.

- **Tool**: `tools/check_video.py` checks the file (format, duration, loudness, gaps in the sound, black or frozen frames) and extracts contact sheets at 2 frames per second, the frames around each cut, and the first and last frames, into `qc/check-<episode>/` with a `report.json`.
- **Review**: it opens every contact sheet and looks for readability, image, art-direction, fact-sheet and sound defects.
- **Fixes**: it fixes the code, re-renders and re-checks, **three re-renders at most**. It never changes the art direction, the script or the facts: it reports them.
- **Verdict**: "Ready to publish", "Ready with reservations" or "Do not publish", in `final/<folder>/TESTER-REPORT.md`.
- **Limit**: it only sees still frames and measurements. Motion and sound by ear are checked by a human, at least once a week.

## 6. Sound

- **Voice**: one synthetic voice per account, recorded in its sheet (engine, voice ID, model, settings, licence, cost). The narration is written sentence by sentence in `engine/scripts/<episode>.voice.json` and generated by `tools/voice.py` (ElevenLabs API, paid, with word timings; or Piper, local and free). The video's timing is computed from the length of each sentence. Only voices whose licence covers the use; never a clone of a third party; the API key stays outside the repository.
- **In the quiz, the voice reads each question, then gives the answer**; the viewer keeps at least **2.7 s** to answer after the question has been read.
- **Sound effects** (factory default): almost none. Only the quiz countdown tick remains, one per digit, from the engine's sound assets. If an account brings effects back, each one matches what is on screen (a continuous sound for a continuous movement, a one-off sound for a one-off event), stays discreet, never covers the voice, and the user hears it before it is adopted.
- **Music** (factory default): none.
- **Levels**: each sentence of the voice averages about -21 dB; the video's peak sits between -14 and -1 dB. `tools/voice.py` normalizes each line; `tools/check_video.py` measures the result.

## 7. Subscribe mention

No serious study was found on the best moment to ask. Practitioners agree on two points only: a mention at the end only reaches those who watch to the end, and a mention in the middle works better when it does not stop the content and promises the viewer something.

Default rule, to be confirmed by an A/B test (subscriptions per view):

- **Mid-video**: a discreet badge that interrupts nothing, at the moment tension rises (quiz: when the level switches to hard).
- **End of video**: one line after the call to comment, phrased as a promise ("Follow for tomorrow's quiz").
- Never in the first three seconds, never full screen.

The generic formats render the end line through their `subscribe` prop (`engine/src/formats/Anecdote.tsx`, `Quiz.tsx`); leaving the prop out gives the "none" variant. The mid-video badge is not built yet: an account that runs the A/B test adds it as an optional prop, off by default, so other accounts' videos do not change. The exact phrase of each account is in its `ACCOUNT.md`.

## 8. Seasonal topics

Topics follow the calendar when the account has its own angle on the date (a cooking account: the dish of the season and where it comes from; a science account: why the solstice falls on that day; a history account: what happened on that date; a geography account: where, how far, at what latitude). Civil and religious holidays are treated alike: facts checked with two sources, neutral and respectful tone, no ranking of religions against each other, and dates given with their uncertainty (some calendars depend on observing the moon). A seasonal episode is ready at least three days before the date.

## 9. Validation

The user watches and listens in full to the **first episode of each format** of each account: they judge the voice, the rhythm and the motion, which neither the tester nor the producing agent can perceive. After that, every video goes through the tester, is dropped in `final/`, and waits for the user's approval before publication (section 12). The user should still watch at least one video per week in full.

## 10. Accounts

### What an account contains

| File | Role |
|---|---|
| `accounts/<id>/ACCOUNT.md` | Theme and audience, language, platform profiles, settings (cadence, durations, quiz), overrides of factory defaults, art direction summary, tone and signature phrases, voice, formats, episode register, topics in reserve, licences |
| `accounts/<id>/skills/<skill>.md` | Overrides: only what differs from the generic skills for this account. `art-direction.md` is almost always there |
| `accounts/<id>/research.md` | What works in neighbouring accounts, and topics they already covered |
| `accounts/<id>/fact-sheet.md` | Facts and sources of every episode of the account |
| `accounts/<id>/profile/`, `art-direction/` | Profile picture, art-direction boards |
| `.claude/agents/account-<id>.md` | The account's dedicated agent, which reads all of the above before working |
| A theme named `<id>` in `engine/src/core/themes.ts` | The account's palette and style options |
| `engine/src/accounts/<id>/`, `engine/public/accounts/<id>/` | Account-specific scenes and assets, when the generic formats are not enough |

### Creating an account

Follow the skill `new-account`. In short: theme brief and audience, research of two or three neighbouring accounts, `tools/new_account.py <id>` to scaffold the folders and the agent, art direction chosen on still images, a theme in `themes.ts`, a licensed voice chosen by ear by the user, signature phrases, profile picture and thumbnail template, then a first episode of each format, tested and **validated by the user** before anything is published.

Add a skill override only when a generic rule does not suit this account; a rule that would suit every account is fixed in the generic skill instead.

The generic formats (`engine/src/formats/`) are theme-agnostic: they reuse the voice, the narration-driven timing, the subtitles, the QC, the tester and the publishing procedure. A theme that needs its own visuals (a map, a timeline, a periodic table, a pitch) adds its own scenes in `engine/src/accounts/<id>/`.

## 11. Folder layout

| Path | Content |
|---|---|
| `FACTORY-SPEC.md` | Rules common to all accounts (this file) |
| `AGENTS.md`, `CLAUDE.md` | Operating manual for AI agents |
| `accounts/<id>/` | Everything specific to one account (section 10); `accounts/_template/` is the template of a new account |
| `engine/` | Remotion project: `src/core/` (themes, subtitles, labels, stamp, counter, thumbnail, avatar, timing), `src/formats/` (generic anecdote and quiz), `src/accounts/<id>/` (account scenes), `src/Root.tsx`, `scripts/` (narration), `public/` (voice, account assets, countdown tick), `render/` (work renders, gitignored, moved to the Trash after publishing), `sandbox/<name>/` (trial scenes outside the shared code, created on demand: skill `scene-3d`) |
| `qc/` | QC folders `qc/check-<episode>/` written by `tools/check_video.py` (work outputs, gitignored, moved to the Trash after publishing) |
| `tools/` | `voice.py` (narration), `check_video.py` (automatic QC), `voice_pace.py` (pace of an existing narration: measure, tighten), `cleanup.py` (storage cleanup), `new_account.py` (account scaffolding), `make_tick.py` (the quiz countdown tick) |
| `final/` | **One finished video per folder**, ready for validation |
| `.claude/` | Agents (`account-<id>`, `video-tester`) and generic skills |

A delivery folder is named `final/YYYY-MM-DD-<format>-<topic>/`, where the date is the **planned publication date**. With several accounts, keep `<topic>` unique across all of them; each account's register lists its own folders. Contents:

| File | Content |
|---|---|
| `video.mp4` | The tested render: 1080×1920, 30 fps, H.264 + AAC, `faststart` |
| `video-upload.mp4` | A two-pass H.264 copy under 10 MB, for browser upload |
| `thumbnail.jpg` | 1080×1920, used as the cover where the platform accepts one |
| `caption.txt` | The caption, identical on every platform (skill `writing-caption`) |
| `comment.txt` | The account's first comment, one line, posted and pinned after publishing (skill `first-comment`) |
| `fact-sheet.md` | The episode's facts, sources, licences and rejected facts |
| `TESTER-REPORT.md` | The tester's report, verdict on the first line |
| `preview.jpg` | A few key frames side by side, for a quick look |
| `PUBLISHED.md` | Added after publishing: date, time and the three exact URLs |

## 12. Validation and publishing

1. The tester gives its verdict; the video and its companions go to `final/`.
2. The user watches the video and gives their approval, video by video (or for a batch they name).
3. Publication on TikTok, YouTube Shorts and Instagram from the user's browser, with the same caption everywhere (skill `publishing`). On YouTube, the title is the caption's first line and the description is the rest; the video is marked "not made for kids".
4. The AI-content label is set wherever the platform offers it.
5. Browser-automation upload is limited to 10 MB per file: the factory uploads `video-upload.mp4` and keeps the original until publication. For maximum quality, the user uploads `video.mp4` by hand. The thumbnail is used as the cover where the platform accepts an image.
6. The factory never types a password. If a platform refuses the upload or asks for a verification, the agent stops and the user publishes by hand.
7. After publication: `PUBLISHED.md` in the folder, with the three exact URLs, and the account register updated.
7b. As soon as the video is public, the account posts its first comment (`comment.txt`) on each platform and pins it (skill `first-comment`).
8. Then storage cleanup (skill `storage-cleanup`): `tools/cleanup.py --go` moves the original and the work files of published episodes to the Trash, and `video-upload.mp4` seven days after publication.

## 13. Known limits and open questions

- Every automatic check works on still frames and measurements: motion, rhythm and readability on a phone are validated by a human.
- Throughput is not proven: two videos per day per account is ambitious without a production buffer, and there is one render at a time across all accounts (render lock), at about 4 minutes per 30 s of video.
- The split between generic and account-specific rules is young: the first accounts will show which rules belong where. Move a rule when that happens.
- Browser publishing depends on platform interfaces that change often; the `publishing` skill describes steps, not positions, and the agent stops when the screen does not match.
- The subscribe-mention rule is a hypothesis awaiting an A/B test.
- Monetization thresholds come from third-party guides and change; check them in each app.
- Old trials and superseded versions are not kept in the repository: keep only what serves.
