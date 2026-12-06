---
name: new-account
description: Create a new account of the factory, step by step, from "the user names a theme" to the first validated episode (brief and audience, research of neighbouring accounts, scaffolding, art direction on still images, theme in the engine, licensed voice, signature phrases, profile picture and thumbnail, first episode of each format). Use whenever the user wants to start an account, a channel or a page on a new theme.
---

# Creating a new account

An account is one theme, one look, one voice and one set of platform profiles (TikTok, YouTube, Instagram). Everything common to all accounts is in `FACTORY-SPEC.md` and the generic skills; everything specific goes in `accounts/<id>/`.

The user decides; the agent proposes, prepares and shows. Every choice below is presented to the user with two or three options and a recommendation, then recorded in `accounts/<id>/ACCOUNT.md`. Nothing is published before step 10 is complete.

## 0. Inputs

The user names a theme ("an account about the history of everyday objects", "kitchen chemistry", "football records", "words that changed meaning"). Ask, if not given: the language of the videos, the target audience (country, age range), and the cadence they want.

## 1. Theme brief and audience

Write a short brief and show it to the user:

- **The theme in one sentence**, and what the account does *not* cover.
- **The audience**: country (it decides the comparisons that "bring the subject home", skill `staging`), language, age range, what they already know.
- **Depth of the theme**: list 30 topic ideas in ten minutes. If you cannot, the theme is too narrow; suggest how to widen it.
- **The formats that fit**: an anecdote works for almost any theme; a quiz needs questions answerable from a visual clue (skill `writing-quiz`); a scenario needs measurable hypotheses (skill `writing-scenario`).
- **The stage**: the visual world the objects are placed on (a map, a timeline, a periodic table, a cutting board, a pitch, a page). If the generic formats cannot show it, plan account scenes in `engine/src/accounts/<id>/`.
- **Sensitive ground**: topics to avoid or handle with care (contested facts, health claims, politics, real people).

## 2. Identifier and scaffolding

- Choose an **id** with the user: short, lowercase, letters, digits and hyphens (`kitchen-chem`, `old-objects`). It names the folder, the theme, the agent and the engine folders; it is not necessarily the public handle.
- Run `python3 tools/new_account.py <id>` from the repository root. It copies `accounts/_template/` to `accounts/<id>/`, creates the agent `.claude/agents/account-<id>.md`, and replaces every `<id>` placeholder with the id. It refuses to overwrite an existing account.
- Replace the remaining placeholders by hand: `<Display name>` in `ACCOUNT.md`; `<theme in a few words>` and `<language>` in the agent file.
- Fill in what is already known in `ACCOUNT.md`: theme, audience, language, cadence, and the platform table (handles still empty). Delete the template note at the top.

## 3. Research of 2 or 3 neighbouring accounts

- Find two or three accounts on the same or a close theme, in the same language or in English. Browse them without logging in to anything new; never interact (no follow, no like, no comment).
- For each, note in `accounts/<id>/research.md`, dated: most viewed videos, least viewed, what they do well (hook, rhythm, formats, length), what we will take **our way**, and what we will not take.
- **Inspiration, never copying**: take methods (structure, rhythm, kinds of questions), never their look, titles, topics, signature phrases or name. Our handle and visual principle must not be confusable with theirs.
- List the topics they already covered, to avoid redoing an existing video.

## 4. Name, handles and platform profiles

- Propose three display names and handles, checked for availability on TikTok, YouTube and Instagram (searching publicly).
- **The user creates the platform accounts.** The agent never creates accounts, never types a password or a verification code, never handles phone numbers. Record the handles and profile URLs in `ACCOUNT.md` once the user has created them.

## 5. Art direction, compared on still images

Follow the skill `art-direction`:

1. Make **three proposals** that differ in visual principle, not just in colour. For each, render **one still** (the strongest shot of a typical episode) with `npx remotion still`.
2. Assemble the three stills side by side on one board, saved in `accounts/<id>/art-direction/`, and show it to the user. Never compare full videos.
3. Once the user has chosen, test the palette on every type of shot (text on background, text on subject, small text in accent, answer boxes, subtitles, end screen) on a second board.
4. Write `accounts/<id>/skills/art-direction.md` (principle, palette with roles, accent use, typography, camera, profile picture, thumbnail) and a five-line summary in `ACCOUNT.md`.

## 6. Theme in the engine

Add a theme whose id is the account id in `engine/src/core/themes.ts` (a new entry of `THEMES`, or `registerTheme(...)` called from `engine/src/accounts/<id>/`). The `Theme` type lists every field. Rules:

- Never modify another theme or a default: every account renders with this file.
- A new font is added to the font loaders with only the weights the theme uses.
- Check with a still of `example-anecdote` or `example-quiz` (or of another account's composition) that nothing else changed, then render a still of an example composition with `--props='{"theme":"<id>"}'` to see the new theme at work.

## 7. A licensed voice, chosen by ear

1. Shortlist three to five voices that speak the account's language well and whose licence covers commercial use on social platforms: a voice from the ElevenLabs voice library under a paid plan that grants commercial rights, or a Piper model whose licence allows it (each Piper model has its own licence: check its model card; some are non-commercial).
2. **Never clone a third party's voice**, and never pick a voice because it sounds like a famous person.
3. Write a short test script in the account's style (the opening signature candidate, a sentence with a number, a question) and generate it with each voice through `tools/voice.py` into a scratch folder.
4. **The user listens** and picks. Record in `ACCOUNT.md`: engine, voice ID, model, settings, licence, monthly cost, and where the key lives (environment variable `ELEVENLABS_API_KEY` or `~/.config/video-factory/elevenlabs.key`; never in the repository, never pasted in a conversation).

## 8. Signature phrases

Propose three pairs (skill `writing-anecdote`): an **opening** in the imperative, under five words, that points at the image; a **closing** that answers it. Add a **subscribe line** phrased as a promise ("Follow for tomorrow's quiz") and the **quiz score tiers** (three named tiers covering every score). The user picks; record them in `ACCOUNT.md` ("Tone and signature phrases"). They do not change afterwards without the user's request.

## 9. Profile picture and thumbnail template

- Render the profile picture with the generic `avatar` still (`engine/src/core/Avatar.tsx`: the theme's monogram on an accent disc, or the theme's `avatar.image`). From `engine/`: `npx remotion still src/index.ts avatar ../accounts/<id>/profile/profile-picture.png --props='{"theme":"<id>"}'`. It must read at 110 px wide and survive a circular crop.
- Render a sample thumbnail with the generic `thumbnail` still (`engine/src/core/Thumbnail.tsx`) and a realistic title: `npx remotion still src/index.ts thumbnail ../accounts/<id>/art-direction/thumbnail-sample.jpg --props='{"theme":"<id>","labels":[{"text":"A realistic"},{"text":"episode title","accent":true}]}'`. Check it at 200 px wide and within the square crop of profile grids.
- Write a bio (under 80 characters, in the account's language) in `ACCOUNT.md`.
- The user sets the profile picture and bio on each platform, or explicitly asks the agent to do it in the browser (skill `publishing`, guardrails apply: no passwords, no other settings touched).

## 10. First episode of each format, then the user's validation

1. Choose the account's settings in `ACCOUNT.md`: anecdote duration (default about 45 s; about 60 s when topics have a real thread), quiz settings (default 7 questions: 2 medium, 3 hard, 2 expert), cadence, and any override of the factory defaults (budget, AI images, music, sound effects) with its reason.
2. Produce **one episode of each format** the account will use, through the whole chain (`AGENTS.md`, "Make an episode"): fact sheet, script, voice, composition, stills, render, `video-tester`, delivery to `final/`.
3. **The user watches and listens to each one in full.** Their feedback becomes rules: in `ACCOUNT.md` or in an override `accounts/<id>/skills/<skill>.md`. A remark that would apply to every account goes into the generic skill instead.
4. Fix and re-render until the user approves. Only then may the account publish (skill `publishing`), and only video by video with the user's approval.

## Done when

- [ ] `ACCOUNT.md` has no empty section except the episode register and topics in reserve.
- [ ] `research.md` has two or three dated surveys.
- [ ] `skills/art-direction.md` exists, and the theme renders.
- [ ] The voice is recorded with its licence; the key is outside the repository.
- [ ] Signature phrases, subscribe line and score tiers are recorded.
- [ ] Profile picture and a sample thumbnail exist.
- [ ] One episode per format has been validated by the user.
- [ ] `.claude/agents/account-<id>.md` reads correctly (id, theme, language).
