import React from 'react';
import {AbsoluteFill, Img} from 'remotion';
import {asset} from './Backdrop';
import {fitSize} from './Label';
import {alpha, GRAIN, headlineStyle, resolveTheme, Theme} from './themes';

/** Profile pictures are shown as circles: everything important stays inside the central circle. */
export const AVATAR_SIZE = 1080;

/**
 * Account profile picture, 1080x1080: the theme's avatar image, or its monogram on an accent disc.
 */
export const Avatar: React.FC<{theme: string | Theme}> = ({theme}) => {
  const th = resolveTheme(theme);
  const disc = 820;
  const text = th.avatar.text;
  const fontSize = fitSize(text, 400, disc * 0.72, 1, th.uppercaseHeadlines);
  return (
    <AbsoluteFill style={{background: `radial-gradient(80% 80% at 35% 25%, ${th.backgroundAlt} 0%, ${th.background} 70%)`}}>
      {th.avatar.image ? (
        <Img src={asset(th.avatar.image)} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
      ) : (
        <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
          <div
            style={{
              width: disc, height: disc, borderRadius: disc / 2, background: th.accent, display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 30px 90px ${th.shadow}, inset 0 0 0 18px ${alpha(th.textOnAccent, 0.12)}`, transform: `rotate(${th.tilt}deg)`,
            }}
          >
            <span style={{...headlineStyle(th, fontSize), color: th.textOnAccent, lineHeight: 1, marginTop: -fontSize * 0.06}}>{text}</span>
          </div>
        </AbsoluteFill>
      )}
      {th.grain > 0 ? <AbsoluteFill style={{backgroundImage: GRAIN, opacity: th.grain, mixBlendMode: 'overlay'}} /> : null}
    </AbsoluteFill>
  );
};
