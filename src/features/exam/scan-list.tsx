import { FlatList, Pressable, Text, View, type TextStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { examScanStyles as styles } from '@/styles/exam/scan.styles';
import { getScore, type ScannedSheet, type ScanRow } from './scan-order';
import { getTotalScore, type Exam } from './types';

interface ScanListProps {
  exam: Exam;
  rows: ScanRow[];
  onOpen: (row: ScanRow) => void;
  onRetake: (sheet: ScannedSheet) => void;
  onRetry: (sheet: ScannedSheet) => void;
  onRemove: (sheet: ScannedSheet) => void;
  onToggleAbsent: (studentId: string) => void;
  onContinue: () => void;
  onFinish: () => void;
}

/** รายการกระดาษที่ถ่ายแล้ว เรียงตามเลขที่นักเรียน */
export function ScanList({
  exam,
  rows,
  onOpen,
  onRetake,
  onRetry,
  onRemove,
  onToggleAbsent,
  onContinue,
  onFinish,
}: ScanListProps) {
  const describe = ({ sheet, isAbsent }: ScanRow): string => {
    if (isAbsent) return 'ขาดสอบ';
    if (!sheet) return 'ยังไม่มีกระดาษ';
    if (sheet.status === 'reading') return 'กำลังอ่าน...';
    if (sheet.status === 'failed') return 'เชื่อมต่อตัวอ่านไม่ได้';
    if (!sheet.reading) return 'อ่านไม่ได้ กรุณาถ่ายใหม่';
    const toCheck = sheet.reading.answers.filter((answer) => answer === '').length;
    const score = `${getScore(exam, sheet.reading.answers)}/${getTotalScore(exam.questions)}`;
    return toCheck > 0 ? `${score} • ต้องตรวจสอบ ${toCheck} ข้อ` : score;
  };

  const action = (label: string, onPress: () => void, style: TextStyle = styles.listActionText) => (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.listAction, pressed && styles.pressed]}>
      <Text style={style}>{label}</Text>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.resultScreen} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.resultHeader}>
        <Text style={styles.resultScore}>ผลการสแกน</Text>
        <Text style={styles.resultHint}>
          กระดาษจับคู่ตามลำดับเลขที่ ถ้านักเรียนไม่มีกระดาษให้กด &quot;ขาดสอบ&quot;
        </Text>
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => row.key}
        contentContainerStyle={styles.resultList}
        ListEmptyComponent={<Text style={styles.resultHint}>ยังไม่มีกระดาษที่ถ่าย</Text>}
        renderItem={({ item: row }) => {
          const { sheet, student } = row;
          return (
            <View style={styles.listRow}>
              <Text style={styles.resultNumber}>{row.number}</Text>
              <Pressable
                disabled={!sheet?.reading}
                onPress={() => onOpen(row)}
                accessibilityRole="button"
                style={({ pressed }) => [styles.listName, pressed && styles.pressed]}>
                <Text style={styles.listNameText}>
                  {student?.fullName ?? 'ไม่มีชื่อในรายการห้องเรียน'}
                </Text>
                <Text
                  style={
                    sheet?.status === 'failed' || sheet?.status === 'not-found'
                      ? styles.resultWarning
                      : styles.resultHint
                  }>
                  {describe(row)}
                </Text>
              </Pressable>
              {sheet?.status === 'failed' && action('ลองอีกครั้ง', () => onRetry(sheet))}
              {sheet?.status === 'not-found' && action('ถ่ายใหม่', () => onRetake(sheet))}
              {student && action(row.isAbsent ? 'มาสอบ' : 'ขาดสอบ', () => onToggleAbsent(student.id))}
              {sheet && action('ลบ', () => onRemove(sheet), styles.listDeleteText)}
            </View>
          );
        }}
      />

      <View style={styles.resultButtons}>
        <Pressable
          onPress={onContinue}
          style={({ pressed }) => [styles.scanAgainButton, pressed && styles.pressed]}>
          <Text style={styles.scanAgainText}>ถ่ายต่อ</Text>
        </Pressable>
        <Pressable
          onPress={onFinish}
          style={({ pressed }) => [styles.finishButton, pressed && styles.pressed]}>
          <Text style={styles.doneButtonText}>เสร็จสิ้น</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
