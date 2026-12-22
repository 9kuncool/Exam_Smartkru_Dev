import type { Exam, ExamQuestion } from '@/features/exam/types';

function buildSampleQuestions(count: number, firstCorrect = 'ข'): ExamQuestion[] {
  return Array.from({ length: count }, (_, idx) => ({
    number: idx + 1,
    correctChoice: idx === 0 ? firstCorrect : 'ก',
    score: 1,
  }));
}

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_EXAMS: Exam[] = [
  {
    id: 'exam-020213-4-2',
    year: '2569',
    subjectCode: '020213',
    subjectName: 'ภาษาไทย',
    teacherName: 'สมหมาย ยินดี',
    classroomLabels: ['4/2'],
    questionCount: 5,
    examDate: '15/05/2569',
    examTime: '09:00 - 10:00',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, 'ข'),
  },
  {
    id: 'exam-020214-2-2',
    year: '2569',
    subjectCode: '020214',
    subjectName: 'วิทยาศาสตร์',
    teacherName: 'วิภาดา รักษ์เรียน',
    classroomLabels: ['2/2'],
    questionCount: 5,
    examDate: '16/05/2569',
    examTime: '10:30 - 11:30',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, 'ค'),
  },
  {
    id: 'exam-020215-5-1',
    year: '2568',
    subjectCode: '020215',
    subjectName: 'คณิตศาสตร์',
    teacherName: 'ประเสริฐ มั่นคง',
    classroomLabels: ['5/1', '6/3'],
    questionCount: 5,
    examDate: '20/02/2568',
    examTime: '13:00 - 14:30',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, 'ง'),
  },
];
