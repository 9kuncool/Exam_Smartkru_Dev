import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExamForm } from '@/features/exam/exam-form';
import { useExams } from '@/features/exam/exam-store';
import type { ExamInput } from '@/features/exam/types';
import { examDetailStyles as styles } from '@/styles/exam/detail.styles';

export default function EditExamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getExamById, updateExam } = useExams();

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลข้อสอบจาก examApi.fetchExamById(id)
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

  const handleUpdate = (values: ExamInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก await examApi.updateExam(exam.id, values)
    updateExam(exam.id, values);
    router.back();
  };

  return (
    <ExamForm
      mode="edit"
      initialValues={{
        year: exam.year,
        subjectCode: exam.subjectCode,
        subjectName: exam.subjectName,
        teacherName: exam.teacherName,
        classroomLabels: [...exam.classroomLabels],
        questionCount: exam.questionCount,
        examDate: exam.examDate,
        examTime: exam.examTime,
        choiceFormat: exam.choiceFormat,
        questions: exam.questions.map((q) => ({ ...q })),
      }}
      onSubmit={handleUpdate}
    />
  );
}
