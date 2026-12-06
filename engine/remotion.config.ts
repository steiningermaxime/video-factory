import {Config} from '@remotion/cli/config';

// JPEG frames at high quality: much faster than PNG and visually identical for these templates.
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
// ANGLE keeps WebGL available if an account adds a 3D scene; harmless for plain 2D templates.
Config.setChromiumOpenGlRenderer('angle');
