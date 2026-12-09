# Skill overrides for this account

By default, an account follows the generic skills in `.claude/skills/`: `writing-anecdote`, `writing-quiz`, `writing-scenario`, `staging`, `art-direction`, `motion-design`, `scene-3d`, `voice-pacing`, `writing-caption`, `publishing`, `storage-cleanup`.

To change a rule **for this account only**, create a file here with the same name as the skill, for example `writing-quiz.md`. It does not need to rewrite everything: it only contains what differs. What it says replaces the matching general rule; the rest of the generic skill still applies.

Order of precedence: `FACTORY-SPEC.md`, then the generic skill, then this override; the most specific wins. The non-negotiable rules of `FACTORY-SPEC.md` (section 1.1) cannot be overridden.

One file is almost always needed: `art-direction.md`, since every account has its own visual principle, palette and typography.

Examples of useful overrides:

- `writing-quiz.md`: another number of questions, other score tiers, other question types;
- `staging.md`: another object vocabulary, another subtitle size or position (never removing subtitles);
- `writing-caption.md`: other hashtags, another credit line;
- `publishing.md`: fewer platforms, fixed posting times.

A rule that would suit every account does not go here: fix it in the generic skill.
