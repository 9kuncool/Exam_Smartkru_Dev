import { Platform, StyleSheet } from 'react-native';

import { MaxContentWidth } from '@/constants/theme';
import { StudentColors } from './colors';

export const studentDetailStyles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: StudentColors.background,
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: 18,
    paddingTop: Platform.select({ ios: 12, android: 16, web: 24 }),
    paddingBottom: 24,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    paddingRight: 10,
    marginBottom: 8,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: StudentColors.textPrimary,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 18,
    gap: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: StudentColors.textPrimary,
    flexShrink: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  actionButton: {
    backgroundColor: StudentColors.primary,
    borderRadius: 10,
    paddingHorizontal: 16,
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  actionButtonText: {
    color: StudentColors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  infoBlock: {
    marginBottom: 20,
    gap: 6,
    paddingHorizontal: 2,
  },
  infoText: {
    fontSize: 16,
    color: StudentColors.textPrimary,
    lineHeight: 24,
  },
  infoLabel: {
    fontWeight: '700',
    color: StudentColors.textPrimary,
  },
  infoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 18,
    rowGap: 4,
  },
  scoreCard: {
    flex: 1,
    backgroundColor: StudentColors.surface,
    borderWidth: 1.5,
    borderColor: StudentColors.scoreCardBorder,
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 10,
    marginBottom: 4,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '700',
    color: StudentColors.textPrimary,
  },
  headerTextCenter: {
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 10,
  },
  tableRowPressed: {
    backgroundColor: StudentColors.surfaceAccent,
  },
  colCode: {
    width: '26%',
    paddingRight: 6,
  },
  colSubject: {
    flex: 1,
    paddingHorizontal: 6,
  },
  colScore: {
    width: '22%',
    alignItems: 'center',
  },
  cellText: {
    fontSize: 14,
    fontWeight: '500',
    color: StudentColors.textPrimary,
  },
  cellScoreText: {
    fontSize: 14,
    fontWeight: '700',
    color: StudentColors.textPrimary,
    textAlign: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  emptyStateText: {
    fontSize: 15,
    fontWeight: '600',
    color: StudentColors.textSecondary,
    textAlign: 'center',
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
    color: StudentColors.textPrimary,
  },
  pressed: {
    opacity: 0.82,
  },
});
