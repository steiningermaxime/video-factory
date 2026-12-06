# Account code

Everything specific to one account lives in `src/accounts/<account-id>/`. The shared engine (`src/core/`) and the
format templates (`src/formats/`) stay generic: an account never edits them to get its own look. If an account needs
something the templates cannot do, it builds a scene here, from the same core pieces.

## Layout

```
src/accounts/<account-id>/
  theme.ts          the account's Theme, registered under its id
  episodes.ts       one props object per episode (Anecdote or Quiz props)
  scenes/           optional: custom compositions or scenes for this account only
public/accounts/<account-id>/
  ...               pictures used by the episodes (referenced as "accounts/<account-id>/file.jpg")
```

## 1. Theme

```ts
// src/accounts/space-facts/theme.ts
import {registerTheme, Theme} from '../../core';

export const theme: Theme = {
  id: 'space-facts',
  background: '#0b1026', backgroundAlt: '#23305e', surface: '#f5f3ee', text: '#f5f3ee', textOnSurface: '#0b1026',
  accent: '#ff6b3d', textOnAccent: '#0b1026', shadow: 'rgba(0, 0, 0, 0.5)',
  fonts: {headline: 'bricolage', body: 'inter'}, weights: {headline: 800, body: 600},
  uppercaseHeadlines: true, tilt: -3, grain: 0.08,
  avatar: {text: 'SF'},
};
registerTheme(theme); // lets episodes, thumbnails and the avatar use theme: 'space-facts'
```

Fonts come from `FONT_LOADERS` in `src/core/themes.ts`. To use another Google Font, add its loader there with the
weights the theme uses.

## 2. Episodes

An episode is a props object for a format, plus its narration script `scripts/<episode>.voice.json`.
The composition id, the script name and the voice folder all use the episode name `<format>-<topic>`
(the `final/` folder name without its date).

```ts
// src/accounts/space-facts/episodes.ts
import type {AnecdoteProps} from '../../formats/Anecdote';
import script from '../../../scripts/anecdote-moon-drift.voice.json';
import './theme';

export const moonDrift: AnecdoteProps = {
  theme: 'space-facts',
  episode: 'anecdote-moon-drift',
  lines: script.lines,
  opening: {voiceKey: '01-signature', labels: ['Look', 'up.']},
  shots: [
    {voiceKey: '02-hook', headline: 'The Moon is leaving us', highlight: 'leaving', image: 'accounts/space-facts/moon.jpg'},
    // ...
  ],
  closing: {voiceKey: '07-closing', labels: ['Now', 'you know.']},
  question: {voiceKey: '08-question', text: 'How far away is it?', highlight: 'How far'},
  subscribe: {text: 'Follow for more space facts.', highlight: 'Follow'},
};
```

Then register it in `src/Root.tsx`, in the ACCOUNTS section:

```tsx
import {moonDrift} from './accounts/space-facts/episodes';

<Composition id="anecdote-moon-drift" component={Anecdote} calculateMetadata={anecdoteMetadata}
  fps={FPS} width={WIDTH} height={HEIGHT} durationInFrames={FPS} defaultProps={moonDrift} />
```

The real duration comes from the narration (`public/voice/<episode>/`), or from an estimate while there is no voice yet,
so a new episode renders silently straight away.

## 3. Custom scenes

When a format template is not enough (a map, a chart, a 3D object), write a composition here and build it from the core:

- `Backdrop`: full-frame picture or colour, slow drift, cut "punch", readability gradient, grain;
- `Label`, `Signature`, `Tag`: headline blocks that snap in (5 frames) and out (3 frames), with a highlighted keyword;
- `Stamp`, `Counter`: the "Wrong!" stamp and the animated number;
- `Subtitles`, `VoiceTrack`, `Sfx`: word-by-word subtitles, narration and sound effects;
- `loadVoice`, `chain`, `findWord`, `ramp` (in `core/timing.ts`): narration timing, so shots last as long as their line;
- `SAFE`, `SUBTITLE_TOP` (in `core/layout.ts`): keep anything important out of the bottom 320 px and the right-hand band.

Import them all from `'../../core'`. Give the composition a `calculateMetadata` that calls `loadVoice` and returns the
duration, as `anecdoteMetadata` does in `src/formats/Anecdote.tsx`.

## Stills

The `thumbnail` and `avatar` compositions take the theme and title as props, so no registration is needed:

```sh
npx remotion still src/index.ts thumbnail ../final/2026-01-31-anecdote-moon-drift/thumbnail.jpg \
  --props='{"theme":"space-facts","labels":[{"text":"The Moon"},{"text":"is leaving us"}],"image":"accounts/space-facts/moon.jpg"}'
npx remotion still src/index.ts avatar ../accounts/space-facts/avatar.png --props='{"theme":"space-facts"}'
```

A theme registered by an account is known to these stills once `src/Root.tsx` imports the account's files.
