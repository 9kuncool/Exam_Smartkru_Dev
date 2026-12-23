import { Platform, StyleSheet } from 'react-native';

import { MaxContentWidth } from '@/constants/theme';
import { StudentColors } from './colors';

export const studentFormStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: StudentColors.background,
  },
  keyboardAvoid: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 16,
    paddingTop: Platform.select({ ios: 12, android: 16, web: 24 }),
    paddingBottom: 32,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    gap: 10,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingRight: 10,
    minHeight: 40,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: StudentColors.textPrimary,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryButton: {
    backgroundColor: StudentColors.primary,
    borderRadius: 12,
    paddingHorizontal: 16,
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  primaryButtonText: {
    color: StudentColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  twoColumnRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 16,
  },
  halfColumn: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: StudentColors.textPrimary,
    marginBottom: 6,
    marginLeft: 6,
  },
  inputFrame: {
    backgroundColor: StudentColors.white,
    borderWidth: 1,
    borderColor: StudentColors.border,
    borderRadius: 14,
    padding: 4,
  },
  textInput: {
    backgroundColor: StudentColors.white,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: Platform.select({ ios: 10, android: 8, web: 9 }),
    fontSize: 15,
    color: StudentColors.textPrimary,
    minHeight: 40,
  },
  codeInputWrap: {
    width: '58%',
    minWidth: 180,
  },
  pressed: {
    opacity: 0.82,
  },
});
