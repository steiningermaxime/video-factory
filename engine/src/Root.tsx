import React from 'react';
import {Composition, Still} from 'remotion';
import {Avatar, AVATAR_SIZE} from './core/Avatar';
import {FPS, HEIGHT, WIDTH} from './core/layout';
import {Thumbnail} from './core/Thumbnail';
import {exampleAnecdote, exampleQuiz, exampleThumbnail} from './examples';
import {Anecdote, anecdoteMetadata} from './formats/Anecdote';
import {Quiz, quizMetadata} from './formats/Quiz';

// Video compositions get their real duration from calculateMetadata (narration in public/voice/<id>/, or an estimate);
// the durationInFrames written here is only a placeholder.
export const Root: React.FC = () => (
  <>
    {/* ------------------------------------------------ examples (neutral demo account) */}
    <Composition id="example-anecdote" component={Anecdote} calculateMetadata={anecdoteMetadata} fps={FPS} width={WIDTH} height={HEIGHT} durationInFrames={FPS} defaultProps={exampleAnecdote} />
    <Composition id="example-quiz" component={Quiz} calculateMetadata={quizMetadata} fps={FPS} width={WIDTH} height={HEIGHT} durationInFrames={FPS} defaultProps={exampleQuiz} />

    {/* ------------------------------------------------ stills, for any account: pass the theme and title with --props */}
    {/* npx remotion still src/index.ts thumbnail out.jpg --props='{"theme":"demo-light","labels":[{"text":"Title"},{"text":"here"}]}' */}
    <Still id="thumbnail" component={Thumbnail} width={WIDTH} height={HEIGHT} defaultProps={exampleThumbnail} />
    {/* npx remotion still src/index.ts avatar out.png --props='{"theme":"demo-light"}' */}
    <Still id="avatar" component={Avatar} width={AVATAR_SIZE} height={AVATAR_SIZE} defaultProps={{theme: 'demo-dark'}} />

    {/* ------------------------------------------------ ACCOUNTS: register your compositions below.
        Keep each account's episodes, theme and custom scenes in src/accounts/<account-id>/ (see src/accounts/README.md),
        then add one line per episode here, for example:

          import {moonDrift} from './accounts/my-account/episodes';
          <Composition id="anecdote-moon-drift" component={Anecdote} calculateMetadata={anecdoteMetadata}
            fps={FPS} width={WIDTH} height={HEIGHT} durationInFrames={FPS} defaultProps={moonDrift} />

        The id is the episode name: the final/ folder name without its date (<format>-<topic>). The same name is used for
        the narration script (scripts/<id>.voice.json), the voice folder (public/voice/<id>/) and the render (render/<id>.mp4).
    */}
  </>
);
