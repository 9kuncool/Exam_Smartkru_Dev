import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useMemo } from 'react';
import { Alert, FlatList, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MOCK_EXAM_SCORES } from '@/data_mock/exam-scores.mock';
import { useClassrooms } from '@/features/classroom/classroom-store';
import { useExams } from '@/features/exam/exam-store';
import { useStudents } from '@/features/student/student-store';
import {
  getStudentFullName,
  type StudentExamScoreSummary,
} from '@/features/student/types';
import { StudentColors } from '@/styles/student/colors';
import { studentDetailStyles as styles } from '@/styles/student/detail.styles';

export default function StudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getStudentById, deleteStudent } = useStudents();
  const { classrooms } = useClassrooms();
  const { exams } = useExams();

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลนักเรียนล่าสุดจาก studentApi.fetchStudentById(id)
  const student = id ? getStudentById(id) : undefined;

  const classroomInfo = useMemo(() => {
    if (!student) return undefined;
    return classrooms.find((room) =>
      room.students.some(
        (s) => s.id === student.id || s.studentCode === student.studentCode
      )
    );
  }, [classrooms, student]);

  // TODO(API): ดึงคะแนนสอบรายวิชาของนักเรียนจาก studentApi.fetchStudentScores(student.id)
  const scoreSummaries = useMemo<StudentExamScoreSummary[]>(() => {
    if (!student) return [];
    return MOCK_EXAM_SCORES.filter(
      (row) =>
        row.studentId === student.id || row.studentCode === student.studentCode
    ).map((row) => {
      const matchedExam = exams.find((exam) => exam.id === row.examId);
      return {
        id: row.id,
        examId: row.examId,
        subjectCode: matchedExam?.subjectCode ?? '-',
        subjectName: matchedExam?.subjectName ?? '-',
        score: row.score,
        totalScore: row.totalScore,
      };
    });
  }, [exams, student]);

  if (!student) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลนักเรียน </Text>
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
    router.push({ pathname: '/student/edit/[id]', params: { id: student.id } });
  };

  const handleDelete = () => {
    Alert.alert(
      'ลบข้อมูลนักเรียน',
      `ต้องการลบ ${getStudentFullName(student)} (${student.studentCode}) ใช่หรือไม่?`,
      [
        { text: 'ยกเลิก', style: 'cancel' },
        {
          text: 'ลบ',
          style: 'destructive',
          onPress: () => {
            // TODO(API): เรียก await studentApi.deleteStudent(student.id)
            deleteStudent(student.id);
            router.replace({ pathname: '/', params: { tab: 'student' } });
          },
        },
      ]
    );
  };

  const handleOpenExamScore = (examId: string) => {
    router.push({ pathname: '/exam/scores/[id]', params: { id: examId } });
  };

  const handleExportPdf = () => {
    // TODO(API): เรียก API สร้างและดาวน์โหลดไฟล์ PDF รายงานคะแนนของนักเรียนรายบุคคล
    Alert.alert(
      'ส่งออก PDF',
      `เตรียมส่งออกคะแนนของ ${getStudentFullName(student)} (${student.studentCode}) เป็นไฟล์ PDF`
    );
  };

  const handleExportExcel = () => {
    // TODO(API): เรียก API สร้างและดาวน์โหลดไฟล์ Excel รายงานคะแนนของนักเรียนรายบุคคล
    Alert.alert(
      'ส่งออก Excel',
      `เตรียมส่งออกคะแนนของ ${getStudentFullName(student)} (${student.studentCode}) เป็นไฟล์ Excel`
    );
  };

  const renderScoreRow = ({ item }: { item: StudentExamScoreSummary }) => (
    <Pressable
      onPress={() => handleOpenExamScore(item.examId)}
      style={({ pressed }) => [styles.tableRow, pressed && styles.tableRowPressed]}>
      <View style={styles.colCode}>
        <Text style={styles.cellText} numberOfLines={1}>
          {item.subjectCode}
        </Text>
      </View>

      <View style={styles.colSubject}>
        <Text style={styles.cellText} numberOfLines={1}>
          {item.subjectName}
        </Text>
      </View>

      <View style={styles.colScore}>
        <Text style={styles.cellScoreText}>
          {item.score}/{item.totalScore}
        </Text>
      </View>
    </Pressable>
  );

  const gradeText = classroomInfo?.grade ?? student.grade ?? '-';
  const roomText = classroomInfo?.room ?? student.room ?? '-';
  const advisorText = classroomInfo?.advisorName ?? '-';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.container}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={StudentColors.textPrimary}
          />
          <Text style={styles.backButtonText}>รายการนักเรียน</Text>
        </Pressable>

        <View style={styles.headerRow}>
          <Text style={styles.title}>ข้อมูลนักเรียน</Text>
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
            <Text style={styles.infoLabel}>ชื่อ - นามสกุล  </Text>
            {getStudentFullName(student)}
          </Text>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>รหัสนักเรียน  </Text>
            {student.studentCode}
          </Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>ชั้น  </Text>
              มัธยมศึกษาปีที่ {gradeText}
            </Text>
            <Text style={styles.infoText}>
              <Text style={styles.infoLabel}>ห้อง  </Text>
              {roomText}
            </Text>
          </View>
          <Text style={styles.infoText}>
            <Text style={styles.infoLabel}>ครูที่ปรึกษา  </Text>
            {advisorText}
          </Text>
        </View>

        <View style={styles.scoreToolbarRow}>
          <Text style={styles.scoreSectionTitle}>คะแนนสอบรายวิชา</Text>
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
              <Text style={styles.headerText}>รหัสวิชา</Text>
            </View>
            <View style={styles.colSubject}>
              <Text style={[styles.headerText, styles.headerTextCenter]}>
                ชื่อวิชา
              </Text>
            </View>
            <View style={styles.colScore}>
              <Text style={[styles.headerText, styles.headerTextCenter]}>
                คะแนน
              </Text>
            </View>
          </View>

          <FlatList
            data={scoreSummaries}
            keyExtractor={(item) => item.id}
            renderItem={renderScoreRow}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyStateText}>ยังไม่มีคะแนนสอบของนักเรียนคนนี้</Text>
              </View>
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}
