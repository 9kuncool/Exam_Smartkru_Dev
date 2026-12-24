import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getAnswerCardLayout } from '@/features/exam/answer-layout';
import { AnswerPagination, QUESTIONS_PER_PAGE } from '@/features/exam/answer-pagination';
import { useExams } from '@/features/exam/exam-store';
import {
  formatClassroomLabels,
  getChoicesForFormat,
  getTotalScore,
} from '@/features/exam/types';
import { ExamColors } from '@/styles/exam/colors';
import { examDetailStyles as styles } from '@/styles/exam/detail.styles';

export default function ExamDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { width: windowWidth } = useWindowDimensions();
  const { getExamById, deleteExam } = useExams();
  const [answerPage, setAnswerPage] = useState(1);

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลข้อสอบล่าสุดจาก examApi.fetchExamById(id)
  const exam = id ? getExamById(id) : undefined;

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

  const choices = getChoicesForFormat(exam.choiceFormat);
  const totalScore = getTotalScore(exam.questions);
  const answerLayout = getAnswerCardLayout(windowWidth, choices.length);
  const totalAnswerPages = Math.max(1, Math.ceil(exam.questions.length / QUESTIONS_PER_PAGE));
  const safeAnswerPage = Math.min(Math.max(answerPage, 1), totalAnswerPages);
  const visibleQuestions = exam.questions.slice(
    (safeAnswerPage - 1) * QUESTIONS_PER_PAGE,
    safeAnswerPage * QUESTIONS_PER_PAGE
  );

  const handleDuplicate = () => {
    router.push({ pathname: '/exam/create', params: { copyFrom: exam.id } });
  };

  const handleEdit = () => {
    router.push({ pathname: '/exam/edit/[id]', params: { id: exam.id } });
  };

  const handleDelete = () => {
    Alert.alert(
      'ลบข้อสอบ',
      `ต้องการลบข้อสอบ ${exam.subjectCode} ${exam.subjectName} ${formatClassroomLabels(exam.classroomLabels)} ใช่หรือไม่?`,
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

  const handleViewStudentScores = () => {
    router.push({ pathname: '/exam/scores/[id]', params: { id: exam.id } });
  };

  const handleCheckExam = () => {
    router.push({ pathname: '/exam/scan', params: { examId: exam.id } });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ExamColors.textPrimary}
          />
          <Text style={styles.backButtonText}>รายการข้อสอบ</Text>
        </Pressable>

        <View style={styles.headerRow}>
          <Text style={styles.title}>ข้อมูลข้อสอบ</Text>
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleDuplicate}
              accessibilityLabel="คัดลอกข้อสอบ"
              style={({ pressed }) => [styles.iconActionButton, pressed && styles.pressed]}>
              <SymbolView
                name={{ ios: 'doc.on.doc', android: 'content_copy', web: 'content_copy' }}
                size={18}
                tintColor={ExamColors.white}
              />
            </Pressable>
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

        <View style={styles.infoCard}>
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
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>ห้องเรียน  </Text>
            {formatClassroomLabels(exam.classroomLabels)}
          </Text>
        </View>

        <View style={styles.scoreLinkRow}>
          <Pressable
            onPress={handleViewStudentScores}
            style={({ pressed }) => pressed && styles.pressed}>
            <Text style={styles.scoreLinkText}>ดูคะแนนนักเรียน</Text>
          </Pressable>
        </View>

        <View
          style={[
            styles.answerCard,
            { paddingHorizontal: answerLayout.horizontalPadding },
          ]}>
          <View style={styles.answerTable}>
            <View
              style={[
                styles.answerHeaderRow,
                { gap: answerLayout.rowGap },
              ]}>
              <View style={{ width: answerLayout.questionNumWidth }} />
              <View style={styles.answerHeaderSpacer} />
              <Text
                style={[
                  styles.answerHeaderScore,
                  { width: answerLayout.scoreWidth },
                ]}>
                คะแนน
              </Text>
            </View>

            <View style={styles.questionList}>
              {visibleQuestions.map((question) => (
                <View
                  key={question.number}
                  style={[styles.questionRow, { gap: answerLayout.rowGap }]}>
                  <Text
                    style={[
                      styles.questionNumber,
                      { width: answerLayout.questionNumWidth },
                    ]}>
                    {question.number}.
                  </Text>

                  <View
                    style={[styles.choicesWrap, { gap: answerLayout.choiceGap }]}>
                    {choices.map((choice) => {
                      const isSelected = question.correctChoice === choice;
                      return (
                        <View
                          key={choice}
                          style={[
                            styles.choiceBubble,
                            {
                              width: answerLayout.bubbleSize,
                              height: answerLayout.bubbleSize,
                              borderRadius: answerLayout.bubbleSize / 2,
                            },
                            isSelected && styles.choiceBubbleActive,
                          ]}>
                          <Text
                            style={[
                              styles.choiceText,
                              { fontSize: answerLayout.bubbleFontSize },
                              isSelected && styles.choiceTextActive,
                            ]}>
                            {choice}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View
                    style={[
                      styles.scoreBox,
                      { width: answerLayout.scoreWidth },
                    ]}>
                    <Text style={styles.scoreText}>{question.score}</Text>
                  </View>
                </View>
              ))}
            </View>

            <AnswerPagination
              currentPage={safeAnswerPage}
              totalItems={exam.questions.length}
              onPageChange={setAnswerPage}
            />

            <View
              style={[
                styles.totalFooterRow,
                { gap: answerLayout.rowGap },
              ]}>
              <Text style={styles.totalFooterLabel}>คะแนนรวม</Text>
              <View
                style={[
                  styles.totalBox,
                  { width: answerLayout.scoreWidth },
                ]}>
                <Text style={styles.totalBoxText}>{totalScore}</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.checkExamRow}>
          <Pressable
            onPress={handleCheckExam}
            style={({ pressed }) => [styles.checkExamButton, pressed && styles.pressed]}>
            <Text style={styles.checkExamButtonText}>ตรวจข้อสอบ</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
