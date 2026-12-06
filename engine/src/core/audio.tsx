import React from 'react';
import {Html5Audio, Sequence, staticFile} from 'remotion';
import {Cue, toFrames, VoiceData} from './timing';

/** The narration: each line's WAV (public/voice/<episode>/<key>.wav) placed at its cue. Estimated lines stay silent. */
export const VoiceTrack: React.FC<{episode: string; cues: Cue[]; voice: VoiceData}> = ({episode, cues, voice}) => (
  <>
    {cues
      .filter((c) => voice.audio[c.key])
      .map((c) => (
        <Sequence key={c.key} from={toFrames(c.at)} layout="none" name={`voice ${c.key}`}>
          <Html5Audio src={staticFile(`voice/${episode}/${c.key}.wav`)} />
        </Sequence>
      ))}
  </>
);

/** A sound effect from public/sfx/<name>.wav (see tools/make_tick.py), played at `at` seconds. */
export const Sfx: React.FC<{name: string; at: number; volume?: number; duration?: number}> = ({name, at, volume = 1, duration = 1}) => (
  <Sequence from={toFrames(at)} durationInFrames={Math.max(1, toFrames(duration))} layout="none" name={`sfx ${name}`}>
    <Html5Audio src={staticFile(`sfx/${name}.wav`)} volume={volume} />
  </Sequence>
);
