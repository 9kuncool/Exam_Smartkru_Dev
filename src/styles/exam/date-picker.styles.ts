import { StyleSheet } from 'react-native';

import { ExamColors } from './colors';

export const examDatePickerStyles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: ExamColors.modalBackdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: ExamColors.white,
    borderRadius: 18,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: ExamColors.textPrimary,
    textAlign: 'center',
    marginBottom: 12,
  },
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: ExamColors.surfaceSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearText: {
    fontSize: 15,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekDayCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  weekDayText: {
    fontSize: 12,
    fontWeight: '700',
    color: ExamColors.textSecondary,
  },
  sundayText: {
    color: ExamColors.danger,
  },
  grid: {
    gap: 4,
  },
  dayCell: {
    flex: 1,
    aspectRatio: 1,
    maxHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  dayCellSelected: {
    backgroundColor: ExamColors.surfaceActive,
  },
  dayCellToday: {
    borderWidth: 1.5,
    borderColor: ExamColors.primary,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: ExamColors.textPrimary,
  },
  dayTextSelected: {
    color: ExamColors.white,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    gap: 10,
  },
  todayButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: ExamColors.surfaceSoft,
  },
  todayButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  closeButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: ExamColors.primary,
  },
  closeButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: ExamColors.white,
  },
  pressed: {
    opacity: 0.78,
  },
});
