import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';

import { examTimePickerStyles as styles } from '@/styles/exam/time-picker.styles';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

interface TimeParts {
  hour: number;
  minute: number;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

function formatTime(parts: TimeParts): string {
  return `${pad2(parts.hour)}:${pad2(parts.minute)}`;
}

function parseTimeRange(value: string): { start: TimeParts; end: TimeParts } {
  const match = value
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/);
  if (!match) {
    return {
      start: { hour: 9, minute: 0 },
      end: { hour: 10, minute: 0 },
    };
  }
  const sh = Math.min(23, Math.max(0, Number.parseInt(match[1], 10)));
  const sm = Math.min(55, Math.max(0, Number.parseInt(match[2], 10)));
  const eh = Math.min(23, Math.max(0, Number.parseInt(match[3], 10)));
  const em = Math.min(55, Math.max(0, Number.parseInt(match[4], 10)));
  return {
    start: { hour: sh, minute: sm },
    end: { hour: eh, minute: em },
  };
}

interface ExamTimePickerModalProps {
  visible: boolean;
  value: string;
  onSelect: (formattedRange: string) => void;
  onClose: () => void;
}

export function ExamTimePickerModal({
  visible,
  value,
  onSelect,
  onClose,
}: ExamTimePickerModalProps) {
  const [activePart, setActivePart] = useState<'start' | 'end'>('start');
  const [start, setStart] = useState<TimeParts>({ hour: 9, minute: 0 });
  const [end, setEnd] = useState<TimeParts>({ hour: 10, minute: 0 });

  useEffect(() => {
    if (visible) {
      const parsed = parseTimeRange(value);
      setStart(parsed.start);
      setEnd(parsed.end);
      setActivePart('start');
    }
  }, [visible, value]);

  const current = activePart === 'start' ? start : end;

  const updateCurrent = (next: Partial<TimeParts>) => {
    if (activePart === 'start') {
      setStart((prev) => ({ ...prev, ...next }));
    } else {
      setEnd((prev) => ({ ...prev, ...next }));
    }
  };

  const handleConfirm = () => {
    // TODO(API): หาก backend แยก startTime / endTime สามารถส่งค่าเป็น object แทนสตริงได้
    onSelect(`${formatTime(start)} - ${formatTime(end)}`);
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
          <Text style={styles.title}>เลือกเวลาสอบ</Text>

          <View style={styles.rangeRow}>
            <Pressable
              onPress={() => setActivePart('start')}
              style={({ pressed }) => [
                styles.rangeTab,
                activePart === 'start' && styles.rangeTabActive,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.rangeTabLabel,
                  activePart === 'start' && styles.rangeTabLabelActive,
                ]}>
                เวลาเริ่ม
              </Text>
              <Text style={styles.rangeTabValue}>{formatTime(start)}</Text>
            </Pressable>

            <Text style={styles.rangeDash}>-</Text>

            <Pressable
              onPress={() => setActivePart('end')}
              style={({ pressed }) => [
                styles.rangeTab,
                activePart === 'end' && styles.rangeTabActive,
                pressed && styles.pressed,
              ]}>
              <Text
                style={[
                  styles.rangeTabLabel,
                  activePart === 'end' && styles.rangeTabLabelActive,
                ]}>
                เวลาสิ้นสุด
              </Text>
              <Text style={styles.rangeTabValue}>{formatTime(end)}</Text>
            </Pressable>
          </View>

          <View style={styles.pickerColumns}>
            <View style={styles.columnWrap}>
              <Text style={styles.columnLabel}>ชั่วโมง</Text>
              <ScrollView
                style={styles.columnScroll}
                contentContainerStyle={styles.columnScrollContent}
                showsVerticalScrollIndicator={false}>
                {HOURS.map((hour) => {
                  const selected = current.hour === hour;
                  return (
                    <Pressable
                      key={hour}
                      onPress={() => updateCurrent({ hour })}
                      style={({ pressed }) => [
                        styles.timeOption,
                        selected && styles.timeOptionSelected,
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.timeOptionText,
                          selected && styles.timeOptionTextSelected,
                        ]}>
                        {pad2(hour)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <Text style={styles.colon}>:</Text>

            <View style={styles.columnWrap}>
              <Text style={styles.columnLabel}>นาที</Text>
              <ScrollView
                style={styles.columnScroll}
                contentContainerStyle={styles.columnScrollContent}
                showsVerticalScrollIndicator={false}>
                {MINUTES.map((minute) => {
                  const selected = current.minute === minute;
                  return (
                    <Pressable
                      key={minute}
                      onPress={() => updateCurrent({ minute })}
                      style={({ pressed }) => [
                        styles.timeOption,
                        selected && styles.timeOptionSelected,
                        pressed && styles.pressed,
                      ]}>
                      <Text
                        style={[
                          styles.timeOptionText,
                          selected && styles.timeOptionTextSelected,
                        ]}>
                        {pad2(minute)}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.pressed]}>
              <Text style={styles.cancelButtonText}>ยกเลิก</Text>
            </Pressable>

            <Pressable
              onPress={handleConfirm}
              style={({ pressed }) => [styles.confirmButton, pressed && styles.pressed]}>
              <Text style={styles.confirmButtonText}>ตกลง</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
