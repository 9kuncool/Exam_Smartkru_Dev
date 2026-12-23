import { calculateScore, getTotalScore } from './score.js';

const questions = [
  { number: 1, correctChoice: 'ก', score: 0.1 },
  { number: 2, correctChoice: 'ข', score: 0.2 },
  { number: 3, correctChoice: 'ค', score: 2 },
];

describe('score', () => {
  it('adds the score of every question', () => {
    expect(getTotalScore(questions)).toBe(2.3);
  });

  it('gives full score when all answers are correct', () => {
    expect(calculateScore(questions, ['ก', 'ข', 'ค'])).toBe(2.3);
  });

  it('gives nothing for wrong, blank and missing answers', () => {
    expect(calculateScore(questions, ['ก', 'ค'])).toBe(0.1);
    expect(calculateScore(questions, ['', 'ข', ''])).toBe(0.2);
    expect(calculateScore(questions, [])).toBe(0);
  });

  it('uses the question number, not the array order', () => {
    expect(calculateScore([...questions].reverse(), ['ก', 'ข', 'ก'])).toBe(0.3);
  });
});
