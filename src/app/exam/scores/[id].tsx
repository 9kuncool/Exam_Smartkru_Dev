import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ExamStudentScore } from '@/data_mock/exam-scores.mock';
import { examApi } from '@/features/exam/exam-api';
import { useExams } from '@/features/exam/exam-store';
import { formatClassroomLabels } from '@/features/exam/types';
import { ExamColors } from '@/styles/exam/colors';
import { examScoresStyles as styles } from '@/styles/exam/scores.styles';

export default function ExamScoresScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExamById, deleteExam } = useExams();
  const exam = id ? getExamById(id) : undefined;

  const [selectedClassroom, setSelectedClassroom] = useState<string>('ทั้งหมด');
  const [scores, setScores] = useState<ExamStudentScore[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedStudentScore, setSelectedStudentScore] =
    useState<ExamStudentScore | null>(null);

  const classroomFilters = useMemo(() => {
    if (!exam) return ['ทั้งหมด'];
    return ['ทั้งหมด', ...exam.classroomLabels];
  }, [exam]);

  useEffect(() => {
    if (!exam) return;
    let isCancelled = false;
    setIsLoading(true);

    // TODO(API): ดึงคะแนนนักเรียนจริงตาม exam.id และห้องเรียนจาก backend
    examApi
      .fetchExamScores(exam.id, selectedClassroom)
      .then((res) => {
        if (!isCancelled) {
          setScores(res.data);
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [exam, selectedClassroom]);

  const stats = useMemo(() => {
    if (scores.length === 0) {
      return { max: 0, min: 0, mean: '0' };
    }
    const values = scores.map((item) => item.score);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const meanVal = values.reduce((sum, v) => sum + v, 0) / values.length;
    const mean = Number.isInteger(meanVal) ? String(meanVal) : meanVal.toFixed(1);
    return { max, min, mean };
  }, [scores]);

  if (!exam) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลข้อสอบ</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleEdit = () => {
    // TODO(API): เพิ่มการแก้ไขคะแนนนักเรียนภายหลัง
  };

  const handleDelete = () => {
    Alert.alert(
      'ลบข้อมูลคะแนน',
      `ต้องการลบข้อสอบและคะแนน ${exam.subjectCode} ${exam.subjectName} ${formatClassroomLabels(exam.classroomLabels)} ใช่หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: () => {
            // TODO(API): เรียก await examApi.deleteExam(exam.id)
            deleteExam(exam.id);
            router.replace({ pathname: '/', params: { tab: 'exam' } });
          },
        },
      ]
    );
  };

  const handleExportPdf = () => {
    // TODO(API): เรียก API สร้างและดาวน์โหลดไฟล์ PDF รายงานคะแนน
    Alert.alert('ส่งออก PDF', `เตรียมส่งออกคะแนน ${exam.subjectCode} ${exam.subjectName} เป็นไฟล์ PDF`);
  };

  const handleExportExcel = () => {
    // TODO(API): เรียก API สร้างและดาวน์โหลดไฟล์ Excel รายงานคะแนน
    Alert.alert('ส่งออก Excel', `เตรียมส่งออกคะแนน ${exam.subjectCode} ${exam.subjectName} เป็นไฟล์ Excel`);
  };

  const renderRow = ({ item }: { item: ExamStudentScore }) => (
    <Pressable
      onPress={() => setSelectedStudentScore(item)}
      style={({ pressed }) => [styles.tableRow, pressed && styles.tableRowPressed]}>
      <View style={styles.colCode}>
        <Text style={styles.cellText} numberOfLines={1}>
          {item.studentCode}
        </Text>
      </View>

      <View style={styles.colName}>
        <Text style={styles.cellText} numberOfLines={1}>
          {item.fullName}
        </Text>
      </View>

      <View style={styles.colScore}>
        <Text style={styles.cellScoreText}>
          {item.score}/{item.totalScore}
        </Text>
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ExamColors.textPrimary}
          />
          <Text style={styles.backButtonText}>ข้อมูลข้อสอบ</Text>
        </Pressable>

        <View style={styles.headerRow}>
          <Text style={styles.title}>ข้อมูลคะแนน</Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleEdit}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
              <Text style={styles.actionButtonText}>แก้ไข</Text>
            </Pressable>
            <Pressable
              onPress={handleDelete}
              style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
              <Text style={styles.actionButtonText}>ลบ</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.infoBlock}>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>รหัสวิชา  </Text>
            {exam.subjectCode}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>รายวิชา  </Text>
            {exam.subjectName}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>ครูผู้สอน  </Text>
            {exam.teacherName}
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>วันที่  </Text>
              {exam.examDate || '-'}
            </Text>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>เวลา  </Text>
              {exam.examTime || '-'}
            </Text>
          </View>
        </View>

        <View style={styles.toolbarRow}>
          <View style={styles.filterRow}>
            {exam.classroomLabels.length > 1 ? (
              classroomFilters.map((room) => {
                const isActive = room === selectedClassroom;
                return (
                  <Pressable
                    key={room}
                    onPress={() => setSelectedClassroom(room)}
                    style={({ pressed }) => [
                      styles.filterChip,
                      isActive && styles.filterChipActive,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={[styles.filterChipText, isActive && styles.filterChipTextActive]}>
                      {room === 'ทั้งหมด' ? 'ทั้งหมด' : `ม.${room}`}
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <View style={[styles.filterChip, styles.filterChipActive]}>
                <Text style={[styles.filterChipText, styles.filterChipTextActive]}>
                  {formatClassroomLabels(exam.classroomLabels)}
                </Text>
              </View>
            )}
          </View>

          <View style={styles.exportRow}>
            <Pressable
              onPress={handleExportPdf}
              accessibilityLabel="ส่งออก PDF"
              style={({ pressed }) => [styles.exportPdfButton, pressed && styles.pressed]}>
              <Text style={styles.exportButtonText}>PDF</Text>
            </Pressable>
            <Pressable
              onPress={handleExportExcel}
              accessibilityLabel="ส่งออก Excel"
              style={({ pressed }) => [styles.exportExcelButton, pressed && styles.pressed]}>
              <Text style={styles.exportButtonText}>XLS</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.scoreCard}>
          <View style={styles.tableHeader}>
            <View style={styles.colCode}>
              <Text style={styles.headerText}>รหัสนักเรียน</Text>
            </View>
            <View style={styles.colName}>
              <Text style={[styles.headerText, styles.headerTextCenter]}>
                ชื่อ - นามสกุล
              </Text>
            </View>
            <View style={styles.colScore}>
              <Text style={[styles.headerText, styles.headerTextCenter]}>
                คะแนน
              </Text>
            </View>
          </View>

          <FlatList
            data={scores}
            keyExtractor={(item) => item.id}
            renderItem={renderRow}
            refreshing={isLoading}
            onRefresh={() => {
              examApi
                .fetchExamScores(exam.id, selectedClassroom)
                .then((res) => setScores(res.data));
            }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>ยังไม่มีคะแนนนักเรียนในห้องนี้</Text>
              </View>
            }
          />
        </View>

        <View style={styles.statsPill}>
          <Text style={styles.statsText}>Max : {stats.max}</Text>
          <Text style={styles.statsText}>Min : {stats.min}</Text>
          <Text style={styles.statsText}>Mean : {stats.mean}</Text>
        </View>
      </View>

      <Modal
        visible={selectedStudentScore !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedStudentScore(null)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setSelectedStudentScore(null)}>
          <Pressable style={styles.modalCard} onPress={() => undefined}>
            <Text style={styles.modalTitle}>{selectedStudentScore?.fullName}</Text>
            <Text style={styles.modalMeta}>
              รหัส {selectedStudentScore?.studentCode} • ม.
              {selectedStudentScore?.classroomLabel}
            </Text>
            <Text style={styles.modalMeta}>
              ส่งเมื่อ {selectedStudentScore?.submittedAt}
            </Text>

            <View style={styles.modalScoreBadge}>
              <Text style={styles.modalScoreBadgeText}>
                คะแนน {selectedStudentScore?.score}/{selectedStudentScore?.totalScore}
              </Text>
            </View>

            <ScrollView style={styles.answerListScroll}>
              {selectedStudentScore?.answers.map((answer, idx) => {
                const keyAnswer = exam.questions[idx]?.correctChoice ?? '-';
                const isCorrect = answer === keyAnswer;
                return (
                  <View key={`ans-${idx}`} style={styles.answerItemRow}>
                    <Text style={styles.answerItemNumber}>ข้อ {idx + 1}</Text>
                    <Text style={styles.answerItemValue}>
                      ตอบ {answer} (เฉลย {keyAnswer})
                    </Text>
                    <Text
                      style={
                        isCorrect ? styles.answerCorrectTag : styles.answerWrongTag
                      }>
                      {isCorrect ? 'ถูก' : 'ผิด'}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>

            <Pressable
              onPress={() => setSelectedStudentScore(null)}
              style={({ pressed }) => [styles.modalCloseButton, pressed && styles.pressed]}>
              <Text style={styles.modalCloseText}>ปิด</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
