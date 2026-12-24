import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ExamColors } from '@/styles/exam/colors';

export const QUESTIONS_PER_PAGE = 10;

interface AnswerPaginationProps {
  currentPage: number;
  totalItems: number;
  pageSize?: number;
  onPageChange: (page: number) => void;
}

export function AnswerPagination({
  currentPage,
  totalItems,
  pageSize = QUESTIONS_PER_PAGE,
  onPageChange,
}: AnswerPaginationProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  if (totalPages <= 1) return null;

  const safePage = Math.min(Math.max(currentPage, 1), totalPages);
  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);
  const canGoPrev = safePage > 1;
  const canGoNext = safePage < totalPages;

  return (
    <View style={styles.container}>
      <Pressable
        onPress={() => onPageChange(safePage - 1)}
        disabled={!canGoPrev}
        accessibilityRole="button"
        accessibilityLabel="หน้าก่อนหน้า"
        style={({ pressed }) => [
          styles.navButton,
          !canGoPrev && styles.navButtonDisabled,
          pressed && canGoPrev && styles.pressed,
        ]}>
        <SymbolView
          name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
          size={18}
          tintColor={canGoPrev ? ExamColors.textPrimary : ExamColors.disabledText}
        />
      </Pressable>

      <View style={styles.info}>
        <Text style={styles.pageText}>
          หน้า {safePage}/{totalPages}
        </Text>
        <Text style={styles.rangeText}>
          ข้อ {startItem}–{endItem} จาก {totalItems}
        </Text>
      </View>

      <Pressable
        onPress={() => onPageChange(safePage + 1)}
        disabled={!canGoNext}
        accessibilityRole="button"
        accessibilityLabel="หน้าถัดไป"
        style={({ pressed }) => [
          styles.navButton,
          !canGoNext && styles.navButtonDisabled,
          pressed && canGoNext && styles.pressed,
        ]}>
        <SymbolView
          name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
          size={18}
          tintColor={canGoNext ? ExamColors.textPrimary : ExamColors.disabledText}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  navButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: ExamColors.surfaceAccent,
    borderWidth: 1,
    borderColor: ExamColors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButtonDisabled: {
    backgroundColor: ExamColors.disabledBg,
    opacity: 0.6,
  },
  info: {
    alignItems: 'center',
    gap: 1,
  },
  pageText: {
    fontSize: 13,
    fontWeight: '700',
    color: ExamColors.textPrimary,
  },
  rangeText: {
    fontSize: 11,
    fontWeight: '500',
    color: ExamColors.textSecondary,
  },
  pressed: {
    opacity: 0.75,
  },
});
