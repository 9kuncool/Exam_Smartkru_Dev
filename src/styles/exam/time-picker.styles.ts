import { StyleSheet } from 'react-native';

import { ExamColors } from './colors';

export const examTimePickerStyles = StyleSheet.create({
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
  rangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  rangeTab: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: ExamColors.disabledBg,
    alignItems: 'center',
    gap: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  rangeTabActive: {
    backgroundColor: ExamColors.surfaceSoft,
    borderColor: ExamColors.surfaceActive,
  },
  rangeTabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: ExamColors.textSecondary,
  },
  rangeTabLabelActive: {
    color: ExamColors.textPrimary,
  },
  rangeTabValue: {
    fontSize: 18,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  rangeDash: {
    fontSize: 18,
    fontWeight: '700',
    color: ExamColors.textSecondary,
  },
  pickerColumns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  columnWrap: {
    flex: 1,
  },
  columnLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: ExamColors.textSecondary,
    textAlign: 'center',
    marginBottom: 6,
  },
  columnScroll: {
    height: 184,
    borderRadius: 12,
    backgroundColor: ExamColors.disabledBg,
  },
  columnScrollContent: {
    paddingVertical: 6,
    paddingHorizontal: 6,
    gap: 4,
  },
  timeOption: {
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeOptionSelected: {
    backgroundColor: ExamColors.surfaceActive,
  },
  timeOptionText: {
    fontSize: 15,
    fontWeight: '600',
    color: ExamColors.textPrimary,
  },
  timeOptionTextSelected: {
    color: ExamColors.white,
    fontWeight: '700',
  },
  colon: {
    fontSize: 22,
    fontWeight: '700',
    color: ExamColors.textPrimary,
    marginTop: 18,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 10,
  },
  cancelButton: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: ExamColors.surfaceSoft,
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  confirmButton: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 10,
    backgroundColor: ExamColors.surface,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: ExamColors.white,
  },
  pressed: {
    opacity: 0.78,
  },
});
