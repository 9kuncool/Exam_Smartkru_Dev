import { router, useLocalSearchParams } from 'expo-router';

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
              year: '2569',
              subjectCode: '020213',
              subjectName: 'ภาษาไทย',
              teacherName: '',
              classroomLabels: ['4/2'],
              questionCount: 5,
              examDate: '',
              examTime: '',
              choiceFormat: 'ก ข ค ง',
              questions: [
                { number: 1, correctChoice: 'ข', score: 1 },
                { number: 2, correctChoice: 'ก', score: 1 },
                { number: 3, correctChoice: 'ก', score: 1 },
                { number: 4, correctChoice: 'ก', score: 1 },
                { number: 5, correctChoice: 'ก', score: 1 },
              ],
            }
      }
      onSubmit={handleSubmit}
    />
  );
}
