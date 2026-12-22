import { ClassroomColors } from '@/styles/classroom/colors';

export const ExamColors = {
  ...ClassroomColors,
  /** Highlighted correct choice bubble matching the prototype */
  choiceActive: '#2CE5E5',
  /** Unselected choice bubble inside the purple card */
  choiceIdle: '#E3A4F5',
  /** Subtle disabled frame overlay for read-only fields during duplicate mode */
  disabledBg: '#EFE6F3',
  disabledText: '#6F5D75',
} as const;
