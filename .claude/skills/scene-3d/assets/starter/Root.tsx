import React from 'react';
import {Composition} from 'remotion';
import {Starter3D} from './Starter3D';
import {FPS, FRAMES, H, W} from './plan';

// Sandbox: the 3D scene starter. Two compositions: the film, and "one frame per requested time" (for tuning).
export const Root: React.FC = () => (
  <>
    <Composition id="starter-3d" component={Starter3D} durationInFrames={FRAMES} fps={FPS} width={W} height={H} defaultProps={{guides: false, no3d: false, measure: false}} />
    <Composition
      id="starter-3d-stills" component={Starter3D} durationInFrames={1} fps={FPS} width={W} height={H}
      defaultProps={{guides: false, no3d: false, measure: false, times: [0] as number[]}}
      calculateMetadata={({props}) => ({durationInFrames: Math.max(1, ((props.times as number[] | undefined) ?? [0]).length)})}
    />
  </>
);
