import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';

import { ExamColors } from '@/styles/exam/colors';
import { examDatePickerStyles as styles } from '@/styles/exam/date-picker.styles';

const THAI_MONTHS = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const WEEK_DAYS = ['อา', 'จ', 'อ', 'พ', 'พฤ', 'ศ', 'ส'];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function formatThaiDate(date: Date): string {
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear() + 543}`;
}

function parseThaiDate(value: string): Date | null {
  const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number.parseInt(match[1], 10);
  const month = Number.parseInt(match[2], 10) - 1;
  const yearInput = Number.parseInt(match[3], 10);
  const gregorianYear = yearInput > 2400 ? yearInput - 543 : yearInput;
  const parsed = new Date(gregorianYear, month, day);
  if (
    parsed.getFullYear() !== gregorianYear ||
    parsed.getMonth() !== month ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

interface ExamDatePickerModalProps {
  visible: boolean;
  value: string;
  onSelect: (formattedThaiDate: string) => void;
  onClose: () => void;
}

export function ExamDatePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: ExamDatePickerModalProps) {
  const today = useMemo(() => new Date(), []);
  const selectedDate = useMemo(() => parseThaiDate(value), [value]);

  const [displayYear, setDisplayYear] = useState(
    (selectedDate ?? today).getFullYear()
  );
  const [displayMonth, setDisplayMonth] = useState(
    (selectedDate ?? today).getMonth()
  );

  useEffect(() => {
    if (visible) {
      const base = parseThaiDate(value) ?? new Date();
      setDisplayYear(base.getFullYear());
      setDisplayMonth(base.getMonth());
    }
  }, [visible, value]);

  const weeks = useMemo(() => {
    const firstDayOfWeek = new Date(displayYear, displayMonth, 1).getDay();
    const daysInMonth = new Date(displayYear, displayMonth + 1, 0).getDate();

    const cells: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);

    const rows: (number | null)[][] = [];
    for (let i = 0; i < cells.length; i += 7) {
      rows.push(cells.slice(i, i + 7));
    }
    return rows;
  }, [displayMonth, displayYear]);

  const handlePrevMonth = () => {
    if (displayMonth === 0) {
      setDisplayMonth(11);
      setDisplayYear((y) => y - 1);
    } else {
      setDisplayMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (displayMonth === 11) {
      setDisplayMonth(0);
      setDisplayYear((y) => y + 1);
    } else {
      setDisplayMonth((m) => m + 1);
    }
  };

  const handlePickDay = (day: number) => {
    const picked = new Date(displayYear, displayMonth, day);
    // TODO(API): หาก backend ต้องการรูปแบบ ISO (YYYY-MM-DD) สามารถแปลงได้ที่จุดนี้
    onSelect(formatThaiDate(picked));
    onClose();
  };

  const handlePickToday = () => {
    onSelect(formatThaiDate(new Date()));
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.card} onPress={() => undefined}>
          <Text style={styles.title}>เลือกวันที่สอบ</Text>

          <View style={styles.monthHeader}>
            <Pressable
              onPress={handlePrevMonth}
              accessibilityLabel="เดือนก่อนหน้า"
              style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
                size={20}
                tintColor={ExamColors.textPrimary}
              />
            </Pressable>

            <Text style={styles.monthYearText}>
              {THAI_MONTHS[displayMonth]} {displayYear + 543}
            </Text>

            <Pressable
              onPress={handleNextMonth}
              accessibilityLabel="เดือนถัดไป"
              style={({ pressed }) => [styles.navButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
                size={20}
                tintColor={ExamColors.textPrimary}
              />
            </Pressable>
          </View>

          <View style={styles.weekRow}>
            {WEEK_DAYS.map((label, idx) => (
              <View key={label} style={styles.weekDayCell}>
                <Text
                  style={[styles.weekDayText, idx === 0 && styles.sundayText]}>
                  {label}
                </Text>
              </View>
            ))}
          </View>

          <View style={styles.grid}>
            {weeks.map((week, rowIdx) => (
              <View key={`row-${rowIdx}`} style={styles.weekRow}>
                {week.map((day, colIdx) => {
                  if (day === null) {
                    return <View key={`empty-${colIdx}`} style={styles.dayCell} />;
                  }

                  const isToday =
                    today.getFullYear() === displayYear &&
                    today.getMonth() === displayMonth &&
                    today.getDate() === day;

                  const isSelected =
                    selectedDate !== null &&
                    selectedDate.getFullYear() === displayYear &&
                    selectedDate.getMonth() === displayMonth &&
                    selectedDate.getDate() === day;

                  return (
                    <Pressable
                      key={`day-${day}`}
                      onPress={() => handlePickDay(day)}
                      style={({ pressed }) => [
                        styles.dayCell,
                        isToday && !isSelected && styles.dayCellToday,
                        isSelected && styles.dayCellSelected,
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.dayText,
                          colIdx === 0 && !isSelected && styles.sundayText,
                          isSelected && styles.dayTextSelected,
                        ]}>
                        {day}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={handlePickToday}
              style={({ pressed }) => [styles.todayButton, pressed && styles.pressed]}>
              <Text style={styles.todayButtonText}>วันนี้</Text>
            </Pressable>

            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeButton, pressed && styles.pressed]}>
              <Text style={styles.closeButtonText}>ปิด</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
