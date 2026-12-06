# Account "<Display name>" (`<id>`)

*Template note, delete once filled: created by `tools/new_account.py`; fill in every section following the skill `new-account`.*

The rules common to all accounts are in `FACTORY-SPEC.md`; this sheet only holds what is specific to this account.

## Settings at a glance

| Setting | Value |
|---|---|
| Language of the videos | … |
| Audience (country, age range) | … |
| Cadence | … (benchmark: 2 videos per day, one anecdote or scenario and one quiz) |
| Formats used | Anecdote, Quiz (add Deep dive or Scenario if used) |
| Anecdote duration | About 45 s (default). About 60 s only when the topic has a real thread. |
| Quiz | 7 questions; level mix 2 medium, 3 hard, 2 expert; about 55 s; at least 2.7 s to answer after each question is read |
| Quiz score tiers | 0–3: "…" · 4–5: "…" · 6–7: "…" |
| Subscribe mention | End line, phrased as a promise (default); none; or an A/B test with a mid-video badge (`FACTORY-SPEC.md`, section 7) |
| Engine theme | `<id>` in `engine/src/core/themes.ts` |
| Account scenes | `engine/src/accounts/<id>/` (if any) |

## Overrides of factory defaults

Leave a row as "factory default" unless the user decided otherwise; give the reason for any change. Non-negotiable rules (`FACTORY-SPEC.md`, section 1.1) cannot be overridden.

| Factory default | This account | Reason |
|---|---|---|
| Minimal budget (only the voice subscription is paid) | factory default | |
| No AI-generated images | factory default | |
| No music | factory default | |
| Almost no sound effects (quiz countdown tick only) | factory default | |

## Platform accounts

| Platform | Handle | Profile URL | Profile state |
|---|---|---|---|
| TikTok | | | |
| Instagram | | | |
| YouTube | | | |

Profile picture: `accounts/<id>/profile/profile-picture.png`. Bio: "…".

## Theme and audience

The theme in one sentence, the target audience, what the account does not cover, and sensitive ground to handle with care.

## Art direction

Five-line summary (principle, colours, accent, typography, camera). The details are in `accounts/<id>/skills/art-direction.md`, and the palette in the theme `<id>` of `engine/src/core/themes.ts`.

## Tone and signature phrases

- Tone: …
- Opening, always: "…"
- Closing, always: "…"
- Subscribe mention: "…"
- Comparisons that bring the subject home for this audience: …

## Voice

| Field | Value |
|---|---|
| Engine | ElevenLabs / Piper |
| Voice name and ID | |
| Model | |
| Settings | |
| Licence (commercial use covered?) | |
| Monthly cost | |
| Key location | Environment variable `ELEVENLABS_API_KEY` or `~/.config/video-factory/elevenlabs.key` (never in the repository) |
| Chosen by the user on | YYYY-MM-DD |

## Formats

| Format | Composition | Settings |
|---|---|---|
| Anecdote | | |
| Quiz | | |

## Episode register

One row per episode, newest last. "State": scripted, rendered, tested, delivered, approved, published.

| Planned date | Format | Topic | Folder in `final/` | State | Notes |
|---|---|---|---|---|---|

## Topics in reserve

Unverified leads, to go through the two-source rule before use.

## Data, licences and recurring attributions

| Element | Source | Licence | Attribution (screen and caption) |
|---|---|---|---|

## Recurring hashtags

…
