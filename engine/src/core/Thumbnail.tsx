import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Backdrop} from './Backdrop';
import {fitSize, Tag} from './Label';
import {SQUARE_CROP, WIDTH} from './layout';
import {alpha, resolveTheme, Theme} from './themes';

export type ThumbnailProps = {
  theme: string | Theme;
  /** The title, one brand label per line. By default labels alternate accent / surface. */
  labels: {text: string; accent?: boolean}[];
  /** Picture from public/ or a URL; otherwise `background` (CSS colour or gradient) or the theme's gradient. */
  image?: string;
  background?: string;
  /** Largest font size; each label shrinks to fit the width. */
  size?: number;
};

/**
 * Episode thumbnail (cover), 1080x1920: the title in brand labels over a picture or colour.
 * The labels are centred on the frame, inside the square crop (y 420 to 1500) that profile grids show.
 */
export const Thumbnail: React.FC<ThumbnailProps> = ({theme, labels, image, background, size = 120}) => {
  const th = resolveTheme(theme);
  const maxWidth = WIDTH - 2 * 90;
  const sizes = labels.map((l) => fitSize(l.text, size, maxWidth - size * 0.6, 1, th.uppercaseHeadlines));
  const fontSize = Math.min(size, ...sizes);
  return (
    <AbsoluteFill style={{background: th.background}}>
      <Backdrop theme={th} image={image} background={background} drift={0.5} />
      {/* soft vignette so the labels stand out from any picture */}
      <AbsoluteFill style={{background: `radial-gradient(70% 45% at 50% 50%, ${alpha(th.background, image ? 0.35 : 0)} 0%, ${alpha(th.background, 0)} 100%)`}} />
      <div
        style={{
          position: 'absolute', left: 0, right: 0, top: SQUARE_CROP.top, height: SQUARE_CROP.bottom - SQUARE_CROP.top,
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, transform: `rotate(${th.tilt}deg)`,
        }}
      >
        {labels.map((l, i) => (
          <Tag key={i} theme={th} text={l.text} accent={l.accent ?? i % 2 === 0} size={fontSize} style={{marginLeft: i % 2 ? 40 : -40}} />
        ))}
      </div>
    </AbsoluteFill>
  );
};
