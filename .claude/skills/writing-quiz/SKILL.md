---
name: writing-quiz
description: Write or revise an episode in the "quiz" format (7 questions with a visual clue, A/B/C answers, rising levels, score). Use to choose the questions, set the timing, or critique a quiz.
---

# Quiz format

**Per-account override**: if `accounts/<id>/skills/writing-quiz.md` exists, read it after this skill; what it says replaces the matching general rule. The account's signature phrases, tone, score tiers and quiz settings (number of questions, level mix) are in its sheet `accounts/<id>/ACCOUNT.md`.

Reference implementation: `engine/src/formats/Quiz.tsx` (generic and theme-agnostic: question, visual clue, three answers, countdown, level badge, score screen). Read its props before writing the episode's data.

## Structure (about 55 s with the voice)

1. The account's **opening signature** (about 1 s), spoken.
2. **Challenge** (1.5 s): "7 questions. Zero mistakes? Keep score." Never an invented statistic such as "only 2% get them all".
3. **Seven questions**: the voice reads the question (not the three options); the viewer keeps **at least 2.7 s** to answer, paced by the countdown tick (3, 2, 1); then the voice gives the answer. The question is readable from the first frame of its shot.
4. **Ending**: the account's closing signature, "Your score out of 7?", three named tiers, call to comment and to subscribe, all spoken.

Rough budget per question: about 2 s to read the question, 2.7 s of countdown, 1.5 s for the answer, so about 6 s; seven questions take about 43 s, and the opening, challenge and ending fill the rest.

## Rules

- **Raised level** (factory default). Difficulty rises and is displayed: **2 medium, 3 hard, 2 "expert"**. No "easy" question. Target: an ordinary viewer scores 3 or 4, an enthusiast 5 or 6, and 7 out of 7 stays rare. Never impossible: every answer can be found from the visible clue (shape, image, position, context) or from knowledge a curious person can have.
- **What makes a question hard**:
  - a lesser-known item with a recognizable clue (a country recognizable by its shape; an element identified by its everyday use; a regional dish identified by its ingredients);
  - a right answer less famous than a tempting wrong one (a capital less famous than the country's largest city; the actual inventor versus the person who made the invention famous; a dish's real origin versus the country everyone associates with it);
  - three options from the same family (three composers of the same era, three elements of the same group, three cheeses of the same region, three clubs of the same league);
  - two dates or events close to each other to put in order.
- **What does not make it hard**: misleading framing, a cropped image, a spelling trap, an ambiguous question.
- Never reuse a question from a quiz already published (see the register in the account's sheet).
- Always three answers A/B/C; vary the position of the correct answer (no regular pattern).
- Wrong answers are plausible traps: neighbours of the same shape or size, more famous items of the same family, three items from the same place or period.
- Vary the question types (table below) and the sub-areas (regions, centuries, fields, cuisines); a hard cut at each question, a slow camera drift, no zoom.
- The brand accent is reserved for the timer, the level and the correct answer.
- Every answer is a fact: it goes in the fact sheet with its sources.
- Avoid contested items as the subject of a question (disputed borders, disputed records, attributions still debated).

## Question types (examples by theme)

Pick three types that fit the account and vary them within a quiz. The question is always answerable from the clue on screen plus general knowledge.

| Theme | Type 1 | Type 2 | Type 3 |
|---|---|---|---|
| History | "Which came first?" (two events, one image each) | "In which century was this built?" (a building) | "Which empire is shown?" (territory on a map) |
| Science | "Which planet is this?" (a photo) | "Which element is used in…?" | "Which is bigger / heavier / older?" |
| Cooking | "Which country does this dish come from?" | "Which ingredient is missing?" (the dish laid out) | "Which of these is the spiciest?" |
| Sport | "Which country hosted…?" | "Which sport is played on this field?" (field markings) | "Whose record is this?" |
| Language | "What does this word mean?" | "Which language is this sentence in?" | "Which word comes from Arabic?" |
| Geography | "Which country is this?" (shape, no name) | "What is the capital of…?" | "Which city is here?" (a dot on a map) |

## Score tiers

Three named tiers that cover every possible score (by default 0 to 3, 4 to 5, 6 to 7), named in the account's tone and recorded in `ACCOUNT.md` so they stay the same from one quiz to the next.

## Sources of these rules (tool vendors' blogs: benchmarks, not measurements)

- https://typito.com/blog/why-timers-in-trivia-videos-work-and-how-to-use-them-well/ (a 3- to 5-second timer)
- https://typito.com/blog/trivia-video-design-guide/ (question visible within 2 s; accent reserved for the timer and the answer)
- https://ghostshorts.com/blog/how-to-make-quiz-videos-for-tiktok-and-youtube-shorts-2026 (question, countdown, reveal, call to comment)
- These sources advise 3 to 7 questions. The factory default is 7: a trial with 10 felt too long.

## Subtitles

All narration is subtitled word by word (skill `staging`). While writing, keep sentences short: they are split into groups of three words. The subtitle sits **under the A/B/C answers**, just above the bottom zone; the visual clue stays whole above the answers.
