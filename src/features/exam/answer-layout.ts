import { MaxContentWidth } from '@/constants/theme';

export interface AnswerCardLayout {
  horizontalPadding: number;
  rowGap: number;
  questionNumWidth: number;
  scoreWidth: number;
  choiceGap: number;
  bubbleSize: number;
  bubbleFontSize: number;
}

export function getAnswerCardLayout(
  windowWidth: number,
  choiceCount: number
): AnswerCardLayout {
  const cardWidth = Math.min(windowWidth, MaxContentWidth) - 32;
  const horizontalPadding = cardWidth < 360 ? 12 : 16;
  const innerWidth = Math.max(cardWidth - horizontalPadding * 2 - 2, 240);
  const contentWidth = Math.min(innerWidth, 420);

  const rowGap = cardWidth < 360 ? 8 : 12;
  const questionNumWidth = cardWidth < 360 ? 26 : 30;
  const scoreWidth = Math.min(72, Math.max(56, Math.round(contentWidth * 0.18)));

  const safeChoiceCount = Math.max(choiceCount, 1);
  const choiceGap = cardWidth < 360 ? 6 : 8;
  const availableForChoices =
    contentWidth - questionNumWidth - rowGap - scoreWidth - rowGap;
  const maxBubble = Math.floor(
    (availableForChoices - choiceGap * (safeChoiceCount - 1)) / safeChoiceCount
  );
  const bubbleSize = Math.min(36, Math.max(24, maxBubble));
  const bubbleFontSize = bubbleSize <= 26 ? 12 : bubbleSize <= 30 ? 13 : 14;

  return {
    horizontalPadding,
    rowGap,
    questionNumWidth,
    scoreWidth,
    choiceGap,
    bubbleSize,
    bubbleFontSize,
  };
}
