import type { ExamQuestion } from '../db/schema.js';

// Avoids results like 0.30000000000000004 when scores have decimals
function round(value: number) {
  return Math.round(value * 100) / 100;
}

export function getTotalScore(questions: ExamQuestion[]) {
  return round(questions.reduce((sum, question) => sum + question.score, 0));
}

// answers[0] is the answer of question 1, answers[1] of question 2, ...
export function calculateScore(questions: ExamQuestion[], answers: string[]) {
  let score = 0;
  for (const question of questions) {
    if (answers[question.number - 1] === question.correctChoice) {
      score += question.score;
    }
  }
  return round(score);
}
