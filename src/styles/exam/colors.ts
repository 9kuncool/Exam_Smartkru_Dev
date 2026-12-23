import { ClassroomColors } from '@/styles/classroom/colors';

export const ExamColors = {
  ...ClassroomColors,
  /** Highlighted correct choice bubble matching the SmartKru blue theme */
  choiceActive: '#0070F2',
  /** Unselected choice bubble inside the white card */
  choiceIdle: '#E1F4FF',
  /** Neutral disabled background for read-only fields during duplicate mode */
  disabledBg: '#EBEBEB',
  disabledText: '#6B7280',
} as const;
