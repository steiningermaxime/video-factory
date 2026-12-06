// Example episodes for a neutral demo account. They render without any audio (timing is estimated from the text);
// generate their voice with tools/voice.py and they re-time themselves on the real narration.
import type {AnecdoteProps} from './formats/Anecdote';
import type {QuizProps} from './formats/Quiz';
import type {ThumbnailProps} from './core/Thumbnail';
import anecdoteScript from '../scripts/example-anecdote.voice.json';
import quizScript from '../scripts/example-quiz.voice.json';

export const exampleAnecdote: AnecdoteProps = {
  theme: 'demo-dark',
  episode: 'example-anecdote',
  lines: anecdoteScript.lines,
  opening: {voiceKey: '01-signature', labels: ['Ready', 'for this?']},
  shots: [
    {voiceKey: '02-hook', headline: 'The Moon is running away from us', highlight: 'running away'},
    {voiceKey: '03-guess', headline: 'A few millimetres a year?', stamp: 'Wrong!'},
    {voiceKey: '04-number', headline: 'Every single year, it drifts', highlight: 'drifts', counter: {value: 3.8, decimals: 1, suffix: ' cm'}},
    {
      voiceKey: '05-mirrors', headline: 'Apollo left mirrors on the Moon', highlight: 'mirrors',
      background: 'radial-gradient(90% 60% at 70% 30%, #34406a 0%, #0e1420 70%)',
    },
    {voiceKey: '06-nails', headline: 'As fast as your fingernails grow', highlight: 'fingernails'},
  ],
  closing: {voiceKey: '07-closing', labels: ['Now', 'you know.']},
  question: {voiceKey: '08-question', text: 'So how far away is the Moon?', highlight: 'how far'},
  comment: 'Tell me in the comments.',
  subscribe: {text: 'Follow for a new fact every day.', highlight: 'Follow'},
  credits: 'Sources: NASA; Lunar Laser Ranging experiments.',
};

export const exampleQuiz: QuizProps = {
  theme: 'demo-light',
  episode: 'example-quiz',
  lines: quizScript.lines,
  opening: {voiceKey: '00-signature', labels: ['Ready', 'for this?']},
  challenge: {voiceKey: '00-challenge', text: '5 questions. Zero mistakes?', highlight: 'Zero mistakes?', sub: 'Count your points.'},
  questions: [
    {question: 'Which planet is the largest?', highlight: 'largest', choices: ['Jupiter', 'Saturn', 'Neptune'], answerIndex: 0, level: 'Medium'},
    {question: 'The chemical symbol for gold?', highlight: 'gold', choices: ['Ag', 'Au', 'Gd'], answerIndex: 1, level: 'Medium'},
    {question: 'How many hearts does an octopus have?', highlight: 'hearts', choices: ['One', 'Two', 'Three'], answerIndex: 2, level: 'Hard'},
    {question: 'How many bones in an adult human body?', highlight: 'bones', choices: ['206', '186', '226'], answerIndex: 0, level: 'Hard'},
    {question: 'Which planet has the shortest day?', highlight: 'shortest day', choices: ['Mercury', 'Mars', 'Jupiter'], answerIndex: 2, level: 'Expert'},
  ],
  closing: {voiceKey: '99-closing', labels: ['Now', 'you know.']},
  score: {voiceKey: '99-score', tiers: ['Rookie', 'Sharp', 'Genius']},
  comment: 'Tell me in the comments.',
  subscribe: {text: 'Follow for the next quiz.', highlight: 'Follow'},
};

export const exampleThumbnail: ThumbnailProps = {
  theme: 'demo-dark',
  labels: [{text: 'The Moon'}, {text: 'is leaving'}, {text: 'us'}],
};
