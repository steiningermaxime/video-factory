// Frame size, frame rate and safe zones shared by every template.
//
// Platforms (TikTok, Instagram Reels, YouTube Shorts) draw their own interface over the video:
// a tab bar at the top, the caption and buttons in the bottom 320 px, and a column of icons
// along the right edge. Nothing important may sit there.

export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;

export const SAFE = {
  /** Top of the content area (below the platform tab bar). */
  top: 190,
  /** Left margin of text blocks. */
  left: 64,
  /** Right limit of important content: the band to the right of x = 940 holds the platform icons. */
  right: 940,
  /** Bottom limit of important content: the bottom 320 px hold the caption and buttons. */
  bottom: HEIGHT - 320,
} as const;

/** Usable width for a text block that starts at SAFE.left. */
export const SAFE_WIDTH = SAFE.right - SAFE.left;

/**
 * Vertical axis of centred content: the middle of the frame. Centred means centred on the frame, with the same margin
 * on both sides. The safe zone limits how wide a centred block may be; it never moves its axis (a block centred between
 * SAFE.left and SAFE.right sits 38 px left of the middle of the picture, and it shows).
 */
export const CENTER_X = WIDTH / 2;
/** Widest a centred block may be: it ends at SAFE.right and keeps the same margin on the left. */
export const CENTERED_WIDTH = 2 * (SAFE.right - CENTER_X);
/** Left edge of a centred block of full width. */
export const CENTERED_LEFT = CENTER_X - CENTERED_WIDTH / 2;

/** Where subtitles sit: their box always ends above SAFE.bottom. Other content should end above SUBTITLE_TOP - 20. */
export const SUBTITLE_TOP = 1450;

/** Profile grids crop thumbnails: square (y 420 to 1500) and 3:4 (y 240 to 1680). Keep thumbnail text inside the square. */
export const SQUARE_CROP = {top: (HEIGHT - WIDTH) / 2, bottom: (HEIGHT + WIDTH) / 2} as const;
