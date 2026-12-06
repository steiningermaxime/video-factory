---
name: writing-caption
description: Write the caption (description) of a video for Instagram, TikTok and YouTube Shorts (title, hook with a number, question to the viewer, mandatory data credits, hashtags) and check its thumbnail. Use at every episode delivery.
---

# Caption of a video

**Per-account override**: if `accounts/<id>/skills/writing-caption.md` exists, read it after this skill; what it says replaces the matching general rule (other hashtags, another language, another credit line). The account's tone and language are in its sheet `accounts/<id>/ACCOUNT.md`.

Every episode is delivered with its caption, in a file `caption.txt` next to the video in `final/<folder>/`. It is written in the account's language. It comes with the account's first comment, in `comment.txt` (skill `first-comment`): a different question from the caption's.

## Structure (4 blocks, in this order)

1. **Title**: the fact, with its number or its paradox, in fewer than 60 characters. No "Did you know that", no shouting capitals, no emoji at the start. On YouTube this line becomes the video title.
2. **Two sentences**: what the viewer sees on screen, and the detail that makes them want to watch to the end. Never give away the punchline if the video has one.
3. **A question to the viewer**, addressed directly ("you"), that can be answered in one word or with a personal experience ("Which side of the line do you live on?", "How many did you get?"). This is what triggers comments.
4. **Credits**: one line that starts with the credit label in the account's language ("Data:", "Images:", "Sources:") and lists every attribution required by the episode's licences (see the fact sheet), then 3 to 5 precise hashtags.

**Never write "synthetic voice", "AI voice" or anything equivalent in a caption.** AI disclosure is done with the platforms' own AI-content label (skill `publishing`), not in the text.

## Credits

- Every licence that requires attribution is credited, with the wording the licence asks for. Common cases: "© OpenStreetMap contributors" (ODbL), the author and licence of a Wikimedia Commons file ("Photo: <author>, CC BY-SA 4.0"), "Natural Earth" (public domain, credit appreciated), the agency for public-domain space imagery ("Image: NASA").
- The same attributions appear on screen in the video (usually small, at the end); the tester checks both.
- Public-domain sources without a requirement are still credited when it costs nothing: it builds trust.

## Hashtags

- 3 to 5, precise rather than huge: one for the theme, one for the format, one or two for the episode's topic. A giant generic tag alone brings nothing.
- In the account's language, plus at most one in English if the audience is international.
- The account's recurring hashtags, if any, are in `ACCOUNT.md`.

## Thumbnail

Every episode is delivered with a `thumbnail.jpg` (1080×1920), rendered from the engine's thumbnail composition (`engine/src/core/Thumbnail.tsx`) with the account's theme: the episode's subject and up to three brand labels that ask the episode's question in fewer than eight words. The text sits in the central zone that profile grids crop to (`SQUARE_CROP` in `engine/src/core/layout.ts`). It is the cover on TikTok and Instagram; on YouTube Shorts, use it where the upload page offers a custom thumbnail, otherwise pick a frame of the video.

## Rules

- Every fact quoted in the caption is in the fact sheet, down to the number.
- The tone is the account's (`ACCOUNT.md`).
- The same caption on all three platforms. On YouTube Shorts, the title is the caption's first line and the description is the rest.
- Quiz: never give the answers in the caption; the question of block 3 asks for the score.
- Mind the platform limits: the title line under 100 characters (YouTube's limit), the whole caption well under 2,200 characters (Instagram's limit).

## Examples

A history anecdote:

> Oxford was teaching before the Aztec capital existed
> Two timelines side by side, and a gap of more than two centuries. The last date will surprise you.
> Which do you think is older: the university or the printing press?
> Images: <author>, CC BY-SA 4.0, via Wikimedia Commons · <author>, public domain
> #history #historyfacts #oxford #aztecs

A science quiz:

> 7 science questions, from medium to expert
> Planets to recognize from a single photo, two elements that hide in your kitchen, and one trap. Three seconds per question.
> How many did you get out of 7?
> Images: NASA · Wikimedia Commons
> #science #quiz #space #chemistry
