import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { ExamStudentScore } from '@/data_mock/exam-scores.mock';
import { examApi } from '@/features/exam/exam-api';
import { useExams } from '@/features/exam/exam-store';
import { formatClassroomLabels, getChoicesForFormat } from '@/features/exam/types';
import { ExamColors } from '@/styles/exam/colors';
import { examScoresStyles as styles } from '@/styles/exam/scores.styles';

export default function ExamScoresScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExamById, deleteExam } = useExams();
  const exam = id ? getExamById(id) : undefined;

  const [selectedClassroom, setSelectedClassroom] = useState<string>('ทั้งหมด');
  const [scores, setScores] = useState<ExamStudentScore[]>([]);
  const [draftScores, setDraftScores] = useState<ExamStudentScore[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedStudentScore, setSelectedStudentScore] =
    useState<ExamStudentScore | null>(null);

  const classroomFilters = useMemo(() => {
    if (!exam) return ['ทั้งหมด'];
    return ['ทั้งหมด', ...exam.classroomLabels];
  }, [exam]);

  const loadScores = useCallback(async () => {
    if (!exam) return;
    setIsLoading(true);
    try {
      // TODO(API): ดึงคะแนนนักเรียนจริงตาม exam.id และห้องเรียนจาก backend
      const res = await examApi.fetchExamScores(exam.id, selectedClassroom);
      setScores(res.data);
    } finally {
      setIsLoading(false);
    }
  }, [exam, selectedClassroom]);

  useEffect(() => {
    if (!exam) return;
    let isCancelled = false;
    setIsLoading(true);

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

  const displayedScores = isEditing ? draftScores : scores;

  const stats = useMemo(() => {
    if (displayedScores.length === 0) {
      return { max: 0, min: 0, mean: '0' };
    }
    const values = displayedScores.map((item) => item.score);
    const max = Math.max(...values);
    const min = Math.min(...values);
    const meanVal = values.reduce((sum, v) => sum + v, 0) / values.length;
    const mean = Number.isInteger(meanVal) ? String(meanVal) : meanVal.toFixed(1);
    return { max, min, mean };
  }, [displayedScores]);

  if (!exam) {
    return (
      <SafeAreaView style={styles.notFoundSafeArea} edges={['top', 'bottom', 'left', 'right']}>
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
    setDraftScores(scores.map((item) => ({ ...item })));
    setIsEditing(true);
  };

  const handleSaveEdit = () => {
    // TODO(API): ส่ง draftScores ไปบันทึกที่ backend ผ่าน examApi
    setScores(draftScores);
    setDraftScores([]);
    setIsEditing(false);
  };

  const handleCancelEdit = () => {
    setDraftScores([]);
    setIsEditing(false);
  };

  const handleRescan = () => {
    router.push({ pathname: '/exam/scan', params: { examId: exam.id } });
  };

  const handleScoreChange = (scoreId: string, text: string) => {
    const cleaned = text.replace(/[^0-9.]/g, '');
    const parsed = cleaned === '' ? 0 : Number.parseFloat(cleaned);
    if (Number.isNaN(parsed)) return;
    setDraftScores((prev) =>
      prev.map((item) =>
        item.id === scoreId
          ? { ...item, score: Math.min(Math.max(parsed, 0), item.totalScore) }
          : item
      )
    );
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
    Alert.alert(
      'ส่งออก PDF',
      `เตรียมส่งออกคะแนน ${exam.subjectCode} ${exam.subjectName} เป็นไฟล์ PDF`
    );
  };

  const handleExportExcel = () => {
    // TODO(API): เรียก API สร้างและดาวน์โหลดไฟล์ Excel รายงานคะแนน
    Alert.alert(
      'ส่งออก Excel',
      `เตรียมส่งออกคะแนน ${exam.subjectCode} ${exam.subjectName} เป็นไฟล์ Excel`
    );
  };

  const choices = getChoicesForFormat(exam.choiceFormat);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => void loadScores()}
            tintColor={ExamColors.primary}
          />
        }>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ExamColors.textPrimary}
          />
          <Text style={styles.backButtonText}>ย้อนกลับ</Text>
        </Pressable>

        <Text style={styles.title}>ข้อมูลคะแนน</Text>

        <View style={styles.infoCard}>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>รายวิชา</Text>
              <Text style={styles.infoValue}>{exam.subjectName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>รหัสวิชา</Text>
              <Text style={styles.infoValue}>{exam.subjectCode}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>ครูผู้สอน</Text>
              <Text style={styles.infoValue}>{exam.teacherName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>วันที่สอบ</Text>
              <Text style={styles.infoValue}>{exam.examDate || '-'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>เวลาสอบ</Text>
              <Text style={styles.infoValue}>{exam.examTime || '-'}</Text>
            </View>
          </View>

          <View style={styles.scoreCard}>
            <View style={styles.scoreCardHeader}>
              <Text style={styles.scoreCardTitle}>คะแนนนักเรียน</Text>

              {isEditing ? (
                <Pressable
                  onPress={handleRescan}
                  accessibilityLabel="ตรวจใหม่"
                  style={({ pressed }) => [styles.rescanButton, pressed && styles.pressed]}>
                  <SymbolView
                    name={{ ios: 'viewfinder', android: 'document_scanner', web: 'document_scanner' }}
                    size={16}
                    tintColor={ExamColors.primary}
                  />
                  <Text style={styles.rescanButtonText}>ตรวจใหม่</Text>
                </Pressable>
              ) : (
                <View style={styles.exportRow}>
                  <Pressable
                    onPress={handleExportExcel}
                    accessibilityLabel="ส่งออก Excel"
                    style={({ pressed }) => [styles.exportExcelButton, pressed && styles.pressed]}>
                    <Text style={styles.exportButtonText}>XLS</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleExportPdf}
                    accessibilityLabel="ส่งออก PDF"
                    style={({ pressed }) => [styles.exportPdfButton, pressed && styles.pressed]}>
                    <Text style={styles.exportButtonText}>PDF</Text>
                  </Pressable>
                </View>
              )}
            </View>

            {exam.classroomLabels.length > 1 ? (
              <View style={styles.filterRow}>
                {classroomFilters.map((room) => {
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
                      <Text
                        style={[
                          styles.filterChipText,
                          isActive && styles.filterChipTextActive,
                        ]}>
                        {room === 'ทั้งหมด' ? 'ทั้งหมด' : `ม.${room}`}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}

            <View style={styles.tableHeader}>
              <View style={styles.colCode}>
                <Text style={styles.headerText}>รหัสนักเรียน</Text>
              </View>
              <View style={styles.colName}>
                <Text style={styles.headerText}>ชื่อนักเรียน</Text>
              </View>
              <View style={styles.colScore}>
                <Text style={[styles.headerText, styles.headerTextRight]}>คะแนน</Text>
              </View>
            </View>

            {displayedScores.length > 0 ? (
              displayedScores.map((item) => (
                <Pressable
                  key={item.id}
                  onPress={() => !isEditing && setSelectedStudentScore(item)}
                  disabled={isEditing}
                  style={({ pressed }) => [
                    styles.tableRow,
                    !isEditing && pressed && styles.tableRowPressed,
                  ]}>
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
                    {isEditing ? (
                      <TextInput
                        style={styles.scoreEditInput}
                        value={String(item.score)}
                        onChangeText={(text) => handleScoreChange(item.id, text)}
                        keyboardType="decimal-pad"
                        selectTextOnFocus
                      />
                    ) : (
                      <Text style={styles.cellScoreText}>{item.score}</Text>
                    )}
                  </View>
                </Pressable>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>ยังไม่มีคะแนนนักเรียนในห้องนี้</Text>
              </View>
            )}

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Max</Text>
                <Text style={styles.statValue}>{stats.max}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Min</Text>
                <Text style={styles.statValue}>{stats.min}</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statLabel}>Mean</Text>
                <Text style={styles.statValue}>{stats.mean}</Text>
              </View>
            </View>

            <View style={styles.bottomActions}>
              {isEditing ? (
                <>
                  <Pressable
                    onPress={handleSaveEdit}
                    style={({ pressed }) => [
                      styles.bottomActionButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.bottomActionButtonText}>บันทึก</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleCancelEdit}
                    style={({ pressed }) => [
                      styles.bottomCancelButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.bottomCancelButtonText}>ยกเลิก</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Pressable
                    onPress={handleEdit}
                    style={({ pressed }) => [
                      styles.bottomActionButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.bottomActionButtonText}>แก้ไข</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleDelete}
                    style={({ pressed }) => [
                      styles.bottomActionButton,
                      pressed && styles.pressed,
                    ]}>
                    <Text style={styles.bottomActionButtonText}>ลบ</Text>
                  </Pressable>
                </>
              )}
          </View>
        </View>
      </ScrollView>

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

            <View style={styles.answerLegendRow}>
              <View style={styles.answerLegendItem}>
                <View style={[styles.answerLegendDot, styles.answerBubbleCorrect]} />
                <Text style={styles.answerLegendText}>ถูก</Text>
              </View>
              <View style={styles.answerLegendItem}>
                <View style={[styles.answerLegendDot, styles.answerBubbleWrong]} />
                <Text style={styles.answerLegendText}>ผิด</Text>
              </View>
              <View style={styles.answerLegendItem}>
                <View style={[styles.answerLegendDot, styles.answerBubbleKey]} />
                <Text style={styles.answerLegendText}>เฉลย</Text>
              </View>
            </View>

            <ScrollView style={styles.answerListScroll} showsVerticalScrollIndicator={false}>
              {selectedStudentScore?.answers.map((answer, idx) => {
                const keyAnswer = exam.questions[idx]?.correctChoice ?? '-';
                const isCorrect = answer === keyAnswer;
                return (
                  <View key={`ans-${idx}`} style={styles.answerItemRow}>
                    <Text style={styles.answerItemNumber}>{idx + 1}.</Text>

                    <View style={styles.answerBubblesWrap}>
                      {choices.map((choice) => {
                        const isSelected = answer === choice;
                        const isKey = keyAnswer === choice;
                        return (
                          <View
                            key={choice}
                            style={[
                              styles.answerBubble,
                              isSelected && isCorrect && styles.answerBubbleCorrect,
                              isSelected && !isCorrect && styles.answerBubbleWrong,
                              !isSelected && isKey && styles.answerBubbleKey,
                            ]}>
                            <Text
                              style={[
                                styles.answerBubbleText,
                                isSelected && styles.answerBubbleTextActive,
                                !isSelected && isKey && styles.answerBubbleTextKey,
                              ]}>
                              {choice}
                            </Text>
                          </View>
                        );
                      })}
                    </View>

                    <Text
                      style={[
                        styles.answerResultTag,
                        isCorrect ? styles.answerCorrectTag : styles.answerWrongTag,
                      ]}>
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
