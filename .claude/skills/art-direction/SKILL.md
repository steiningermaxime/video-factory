---
name: art-direction
description: Define, apply or judge the art direction of an account (visual principle, palette, typography, camera, safe zones). Use for any storyboard, any new scene, any change to on-screen text, when creating the art direction of a new account, and when judging whether a render is up to standard.
---

# Art direction

**Per-account override**: an account's real art direction is in `accounts/<id>/skills/art-direction.md`. Read it first; what it says replaces the general rules below. This skill gives the common method and is the starting point for a new account.

## What an account's art direction must fix

1. **A visual principle in one sentence**, recognizable on a thumbnail without any text. Examples from different themes: "every scene is a museum display case lit from above; only the object we talk about is in full light" (history); "a chalkboard where every idea is drawn live, in chalk" (science); "a flat-lay cutting board seen from above, ingredients arranged like a diagram" (cooking). Two accounts never share a principle; a different colour is not a different principle.
2. **A short palette**: a brand colour (background), a subject colour, one accent, a text colour. Three or four colours, no more, described by their role in a theme whose id is the account id, in `engine/src/core/themes.ts` (the `Theme` type there lists every role: background, surface, text, accent, fonts, label tilt, grain, avatar).
3. **The use of the accent**, reserved for a few named elements (key word, timer, correct answer, the line being drawn).
4. **A typography**: a title font, its weights, its sizes, and a minimum size. Use fonts whose licence allows video use (Google Fonts are under the SIL Open Font License).
5. **A camera**: usual angle, allowed movements, number of zooms.
6. **A profile picture and a thumbnail template** derived from the same principle (`engine/src/core/Avatar.tsx`, `engine/src/core/Thumbnail.tsx`).

## Choosing an art direction

- Compare proposals on **one still image per proposal**, assembled on one board, never with a full video. Make three proposals that differ in principle, not just in colour. Save the board in `accounts/<id>/art-direction/`.
- To try a palette without touching `themes.ts`, pass a full theme object instead of a theme id: the generic formats and stills accept `theme` as either (`npx remotion still src/index.ts example-anecdote out.png --frame=<n> --props='{"theme":{...}}'` from `engine/`). Assemble the stills side by side, for example with `ffmpeg -i a.png -i b.png -i c.png -filter_complex hstack=inputs=3 board.png`.
- Then test the chosen palette on every type of shot before adopting it: text on background, text on subject, small text in accent, interface elements (badges, bars, answer boxes), subtitles, end screen. A palette can look good on one image and be unreadable elsewhere.
- Colour is applied at render time by the theme, never baked into the data: changing the palette only requires a new render.
- Adding a theme must not change any existing theme or any default: other accounts render with the same file. Add a new entry to `THEMES` in `themes.ts` (or call `registerTheme(...)` from `engine/src/accounts/<id>/`); a font that is not loaded yet is added to the font list there, with only the weights the theme uses.

## Rules common to all accounts

- **Readability**: no useful text below 46 px; small text is never written in the accent colour on the background, but in a light colour on an accent badge; any text over an image has a background, a halo or a shadow.
- **Safe zones (1080×1920)**: the platforms draw their interface over the video (a tab bar at the top, a column of icons on the right, the caption and buttons in the bottom 320 px). Nothing important goes there. The limits are defined once, in `engine/src/core/layout.ts` (`SAFE`, `SUBTITLE_TOP`): use those constants, never hard-coded positions. Important text also ends above the subtitle band.
- **Centring**: a centred text is centred on the middle of the frame (`CENTER_X`, x = 540), with the same margin on the left and on the right; the safe zone limits its width (`CENTERED_WIDTH`, 800 px), it does not move its axis. A left-aligned text keeps the same margin (`SAFE.left`) through the whole video. Detail and automatic check: skill `motion-design`, "Text placement".
- **Line breaks set by hand**, never automatic wrapping; no text overflows.
- **No visible edge of the set** (edge of a map, empty background, end of a texture): enlarge or fade it.
- **Image rhythm**: hard cuts, a slow drift within a shot, at most one zoom per video and in under one second; the last shot returns to the framing of the first for the loop.

## Judging a render

On the contact sheets from `tools/check_video.py`, in this order:

1. Would the first frame stop a thumb? Is the visual principle visible without reading?
2. Are there more colours than the palette allows?
3. No text cut, overflowing, under another element, outside the safe zones, off-centre, or too low in contrast.
4. The element the text talks about is visible at the same time as the text.
5. Shots are distinguishable from one another as thumbnails.

Motion and readability on a phone cannot be judged on a contact sheet: they go back to the human.
