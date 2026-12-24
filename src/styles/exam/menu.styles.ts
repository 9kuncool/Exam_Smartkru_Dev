import { Platform, StyleSheet } from 'react-native';

import { MaxContentWidth } from '@/constants/theme';
import { ExamColors } from './colors';

export const examMenuStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: ExamColors.primary,
  },
  bodyBackground: {
    flex: 1,
    backgroundColor: ExamColors.background,
  },
  header: {
    backgroundColor: ExamColors.primary,
    paddingHorizontal: 16,
    paddingTop: Platform.select({ ios: 8, android: 14, web: 18 }),
    paddingBottom: 34,
  },
  headerInner: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 2,
    paddingVertical: 4,
    paddingRight: 10,
  },
  backButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: ExamColors.white,
  },
  titleWrap: {
    marginTop: 6,
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: ExamColors.white,
    textAlign: 'center',
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    fontWeight: '500',
    color: ExamColors.white,
    opacity: 0.92,
    textAlign: 'center',
  },
  contentWrap: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    marginTop: -20,
    paddingHorizontal: 12,
    paddingBottom: 24,
  },
  menuCard: {
    backgroundColor: ExamColors.surface,
    borderRadius: 24,
    paddingVertical: 18,
    paddingHorizontal: 16,
    gap: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#EAF5FF',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 18,
    gap: 14,
  },
  menuItemPressed: {
    backgroundColor: ExamColors.primarySoft,
    opacity: 0.9,
  },
  menuItemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuIconWrap: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemLabel: {
    fontSize: 17,
    fontWeight: '600',
    color: ExamColors.textPrimary,
    flexShrink: 1,
  },
  notFoundSafeArea: {
    flex: 1,
    backgroundColor: ExamColors.background,
  },
  notFoundContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 24,
  },
  notFoundText: {
    fontSize: 16,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  actionButton: {
    backgroundColor: ExamColors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionButtonText: {
    color: ExamColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.82,
  },
});
