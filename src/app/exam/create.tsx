import { router, useLocalSearchParams } from 'expo-router';

import { MOCK_CREATE_EXAM_INITIAL } from '@/data_mock/exams.mock';
import { ExamForm } from '@/features/exam/exam-form';
import { useExams } from '@/features/exam/exam-store';
import type { ExamInput } from '@/features/exam/types';

export default function CreateExamScreen() {
  const { copyFrom } = useLocalSearchParams<{ copyFrom?: string }>();
  const { createExam, getExamById } = useExams();

  // TODO(API): หากมี copyFrom ให้ดึงข้อมูลข้อสอบต้นฉบับจาก examApi.fetchExamById(copyFrom)
  const sourceExam = copyFrom ? getExamById(copyFrom) : undefined;
  const isDuplicate = Boolean(sourceExam);

  const handleSubmit = (values: ExamInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก examApi.createExam หรือ examApi.duplicateExam
    const created = createExam(values);
    router.replace({ pathname: '/exam/[id]', params: { id: created.id } });
  };

  return (
    <ExamForm
      mode={isDuplicate ? 'duplicate' : 'create'}
      initialValues={
        sourceExam
          ? {
              year: sourceExam.year,
              subjectCode: sourceExam.subjectCode,
              subjectName: sourceExam.subjectName,
              teacherName: sourceExam.teacherName,
              classroomLabels: [...sourceExam.classroomLabels],
              questionCount: sourceExam.questionCount,
              examDate: sourceExam.examDate,
              examTime: sourceExam.examTime,
              choiceFormat: sourceExam.choiceFormat,
              questions: sourceExam.questions.map((q) => ({ ...q })),
            }
          : {
              ...MOCK_CREATE_EXAM_INITIAL,
              classroomLabels: [...MOCK_CREATE_EXAM_INITIAL.classroomLabels],
              questions: MOCK_CREATE_EXAM_INITIAL.questions.map((q) => ({ ...q })),
            }
      }
      onSubmit={handleSubmit}
    />
  );
}
