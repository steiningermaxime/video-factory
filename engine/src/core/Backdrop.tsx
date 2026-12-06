import React from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame} from 'remotion';
import {alpha, GRAIN, Theme} from './themes';

/** A file in public/ ("accounts/my-account/moon.jpg") or a full URL. */
export const asset = (path: string) => (/^(https?:|data:|blob:)/.test(path) ? path : staticFile(path.replace(/^\/+/, '')));

/**
 * Full-frame background: an image (cover) or a CSS colour/gradient, with a slow drift (0 to 1), a short scale
 * "punch" on cuts (0 to 1), a readability gradient at the top and bottom, and the theme's film grain.
 * Same `drift` = same picture: end a video on the drift of its first frame and it loops seamlessly.
 */
export const Backdrop: React.FC<{theme: Theme; image?: string; background?: string; drift?: number; punch?: number; dim?: number}> = ({
  theme: th, image, background, drift = 0, punch = 0, dim = 0,
}) => {
  const frame = useCurrentFrame();
  const scale = 1 + 0.05 * punch;
  const filter = dim ? `brightness(${1 - 0.5 * dim}) saturate(${1 - 0.5 * dim})` : undefined;
  return (
    <AbsoluteFill style={{background: th.background, overflow: 'hidden'}}>
      <AbsoluteFill style={{transform: `scale(${scale})`, filter}}>
        {image ? (
          <Img src={asset(image)} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1.03 + 0.05 * drift}) translateY(${-12 * drift}px)`}} />
        ) : (
          <AbsoluteFill
            style={{
              background:
                background ??
                `radial-gradient(120% 75% at ${28 + 14 * drift}% ${18 + 8 * drift}%, ${th.backgroundAlt} 0%, ${th.background} 62%), ${th.background}`,
            }}
          />
        )}
      </AbsoluteFill>
      {image ? (
        // keeps headlines (top) and subtitles (bottom) readable over any picture
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, ${alpha(th.background, 0.92)} 0%, ${alpha(th.background, 0.6)} 18%, ${alpha(th.background, 0)} 36%, ${alpha(th.background, 0)} 66%, ${alpha(th.background, 0.75)} 100%)`,
          }}
        />
      ) : null}
      {th.grain > 0 ? (
        <AbsoluteFill style={{backgroundImage: GRAIN, backgroundPosition: `${(frame * 97) % 400}px ${(frame * 53) % 400}px`, opacity: th.grain, mixBlendMode: 'overlay', pointerEvents: 'none'}} />
      ) : null}
    </AbsoluteFill>
  );
};
