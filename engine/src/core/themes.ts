// Themes: every colour and font the templates use comes from here.
//
// A template receives `theme` as a prop: either the id of a registered theme ("demo-light", "demo-dark",
// or one an account registered with registerTheme) or a full Theme object.
import type React from 'react';
import {loadFont as loadBricolage} from '@remotion/google-fonts/BricolageGrotesque';
import {loadFont as loadFraunces} from '@remotion/google-fonts/Fraunces';
import {loadFont as loadInter} from '@remotion/google-fonts/Inter';
import {loadFont as loadSpaceGrotesk} from '@remotion/google-fonts/SpaceGrotesk';

// ------------------------------------------------------------------ fonts
// Google Fonts available to themes. To add one: import its loader from @remotion/google-fonts/<Name>
// and list the weights your theme uses (a weight the font does not have makes the render fail).
const FONT_LOADERS = {
  bricolage: () => loadBricolage('normal', {weights: ['600', '800'], subsets: ['latin', 'latin-ext']}),
  inter: () => loadInter('normal', {weights: ['500', '600', '800'], subsets: ['latin', 'latin-ext']}),
  'space-grotesk': () => loadSpaceGrotesk('normal', {weights: ['500', '700'], subsets: ['latin', 'latin-ext']}),
  fraunces: () => loadFraunces('normal', {weights: ['600', '900'], subsets: ['latin', 'latin-ext']}),
} as const;
export type FontKey = keyof typeof FONT_LOADERS;

const loaded: Partial<Record<FontKey, string>> = {};
/** CSS font-family of a font, loaded on first use. */
export const fontFamily = (key: FontKey): string => (loaded[key] ??= FONT_LOADERS[key]().fontFamily);

// ------------------------------------------------------------------ theme
export type Theme = {
  id: string;
  /** Page background (#rrggbb). */
  background: string;
  /** Second background colour, for gradients (#rrggbb). */
  backgroundAlt: string;
  /** Background of brand labels, cards and answer choices (#rrggbb). */
  surface: string;
  /** Text on the background. */
  text: string;
  /** Text on `surface`. */
  textOnSurface: string;
  /** The brand colour: highlighted words, current subtitle word, correct answer, stamps. */
  accent: string;
  /** Text on `accent`. */
  textOnAccent: string;
  /** Drop-shadow colour (any CSS colour). */
  shadow: string;
  fonts: {headline: FontKey; body: FontKey};
  /** Must be weights listed for the font in FONT_LOADERS. */
  weights: {headline: number; body: number};
  uppercaseHeadlines: boolean;
  /** Rotation of brand labels, in degrees (0 for straight labels). */
  tilt: number;
  /** Film-grain overlay opacity, 0 (none) to about 0.12. */
  grain: number;
  /** Profile picture: a monogram on the accent colour, or an image from public/ (staticFile path). */
  avatar: {text: string; image?: string};
};

export const THEMES: Record<string, Theme> = {
  // warm paper, ink-black text, coral accent
  'demo-light': {
    id: 'demo-light',
    background: '#f4efe6',
    backgroundAlt: '#e4d8c4',
    surface: '#ffffff',
    text: '#1b1b1f',
    textOnSurface: '#1b1b1f',
    accent: '#ff5a36',
    textOnAccent: '#ffffff',
    shadow: 'rgba(60, 40, 20, 0.28)',
    fonts: {headline: 'bricolage', body: 'inter'},
    weights: {headline: 800, body: 600},
    uppercaseHeadlines: false,
    tilt: -2,
    grain: 0.06,
    avatar: {text: 'VF'},
  },
  // night blue, off-white text, amber accent
  'demo-dark': {
    id: 'demo-dark',
    background: '#0e1420',
    backgroundAlt: '#1d2a48',
    surface: '#f2f4f8',
    text: '#f2f4f8',
    textOnSurface: '#0e1420',
    accent: '#ffc53d',
    textOnAccent: '#0e1420',
    shadow: 'rgba(0, 0, 0, 0.55)',
    fonts: {headline: 'space-grotesk', body: 'inter'},
    weights: {headline: 700, body: 600},
    uppercaseHeadlines: true,
    tilt: -3,
    grain: 0.08,
    avatar: {text: 'VF'},
  },
};

/** Lets an account refer to its theme by id (call it at module level in src/accounts/<id>/). */
export const registerTheme = (theme: Theme) => {
  THEMES[theme.id] = theme;
};

export const resolveTheme = (theme: string | Theme | undefined): Theme =>
  typeof theme === 'object' && theme ? theme : (THEMES[theme ?? ''] ?? THEMES['demo-dark']);

// ------------------------------------------------------------------ helpers
/** A colour with transparency: alpha('#112233', 0.5) -> 'rgba(17, 34, 51, 0.5)'. Non-hex colours are returned unchanged. */
export const alpha = (color: string, a: number): string => {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(color.trim());
  if (!m) return color;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
};

/** Headline text style (fonts are loaded on first use). */
export const headlineStyle = (th: Theme, size: number): React.CSSProperties => ({
  fontFamily: fontFamily(th.fonts.headline),
  fontWeight: th.weights.headline,
  fontSize: size,
  lineHeight: 1.04,
  letterSpacing: -size * 0.025,
  textTransform: th.uppercaseHeadlines ? 'uppercase' : 'none',
  color: th.text,
});

/** Body text style: secondary lines, subtitles, captions. */
export const bodyStyle = (th: Theme, size: number): React.CSSProperties => ({
  fontFamily: fontFamily(th.fonts.body),
  fontWeight: th.weights.body,
  fontSize: size,
  lineHeight: 1.18,
  letterSpacing: -size * 0.01,
  color: th.text,
});

/** Soft shadow that keeps text readable over images. */
export const textShadow = (th: Theme) => `0 2px 0 ${alpha(th.background, 0.35)}, 0 6px 28px ${th.shadow}`;

/** Fine film grain (an SVG noise tile), used as an overlay. */
export const GRAIN = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0.9 0"/></filter><rect width="400" height="400" filter="url(#n)"/></svg>',
)}")`;
