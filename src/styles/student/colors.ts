import { ClassroomColors } from '@/styles/classroom/colors';

export const StudentColors = {
  ...ClassroomColors,
  /** Violet outline border around the subject score card matching Screen_Student prototype */
  scoreCardBorder: '#8B5CFF',
} as const;
