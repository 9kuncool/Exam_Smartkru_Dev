import { DEFAULT_SUBJECT_OPTIONS } from '@/constants/subjects';
import type { Exam, ExamInput, ExamQuestion } from '@/features/exam/types';

function buildSampleQuestions(count: number, answers: string[]): ExamQuestion[] {
  return Array.from({ length: count }, (_, idx) => ({
    number: idx + 1,
    correctChoice: answers[idx % answers.length] ?? 'ก',
    score: 1,
  }));
}

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_EXAM_YEAR_OPTIONS: string[] = ['2569', '2568', '2567', 'ทั้งหมด'];

export const MOCK_EXAMS: Exam[] = [
  {
    id: 'exam-020213-5-1',
    year: '2569',
    subjectCode: DEFAULT_SUBJECT_OPTIONS[0].code,
    subjectName: DEFAULT_SUBJECT_OPTIONS[0].name,
    teacherName: 'สมหมาย ยินดี',
    classroomLabels: ['5/1'],
    questionCount: 50,
    examDate: '18/05/2569',
    examTime: '09:00 - 10:00',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(50, ['ข', 'ก', 'ค', 'ง', 'ก']),
  },
  {
    id: 'exam-020213-4-2',
    year: '2569',
    subjectCode: DEFAULT_SUBJECT_OPTIONS[0].code,
    subjectName: DEFAULT_SUBJECT_OPTIONS[0].name,
    teacherName: 'สมหมาย ยินดี',
    classroomLabels: ['4/2'],
    questionCount: 5,
    examDate: '15/05/2569',
    examTime: '09:00 - 10:00',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, ['ข', 'ก', 'ค', 'ง', 'ก']),
  },
  {
    id: 'exam-020214-2-2',
    year: '2569',
    subjectCode: DEFAULT_SUBJECT_OPTIONS[1].code,
    subjectName: DEFAULT_SUBJECT_OPTIONS[1].name,
    teacherName: 'วิภาดา รักษ์เรียน',
    classroomLabels: ['2/2'],
    questionCount: 5,
    examDate: '16/05/2569',
    examTime: '10:30 - 11:30',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, ['ค', 'ง', 'ข', 'ก', 'ค']),
  },
  {
    id: 'exam-020215-5-1',
    year: '2568',
    subjectCode: DEFAULT_SUBJECT_OPTIONS[2].code,
    subjectName: DEFAULT_SUBJECT_OPTIONS[2].name,
    teacherName: 'ประเสริฐ มั่นคง',
    classroomLabels: ['5/1', '6/3'],
    questionCount: 5,
    examDate: '20/02/2568',
    examTime: '13:00 - 14:30',
    choiceFormat: 'ก ข ค ง',
    questions: buildSampleQuestions(5, ['ง', 'ข', 'ก', 'ค', 'ง']),
  },
  {
    id: 'exam-020216-6-3',
    year: '2567',
    subjectCode: DEFAULT_SUBJECT_OPTIONS[3].code,
    subjectName: DEFAULT_SUBJECT_OPTIONS[3].name,
    teacherName: 'กานต์พิชชา ใจงาม',
    classroomLabels: ['6/3'],
    questionCount: 5,
    examDate: '10/11/2567',
    examTime: '08:30 - 09:30',
    choiceFormat: 'A B C D',
    questions: buildSampleQuestions(5, ['A', 'C', 'B', 'D', 'A']),
  },
];

// ค่าเริ่มต้นสำหรับหน้าสร้างข้อสอบ (src/app/exam/create.tsx)
export const MOCK_CREATE_EXAM_INITIAL: ExamInput = {
  year: '2569',
  subjectCode: DEFAULT_SUBJECT_OPTIONS[0].code,
  subjectName: DEFAULT_SUBJECT_OPTIONS[0].name,
  teacherName: '',
  classroomLabels: ['1/1'],
  questionCount: 5,
  examDate: '15/05/2569',
  examTime: '09:00 - 10:00',
  choiceFormat: 'ก ข ค ง',
  questions: [
    { number: 1, correctChoice: 'ข', score: 1 },
    { number: 2, correctChoice: 'ก', score: 1 },
    { number: 3, correctChoice: 'ก', score: 1 },
    { number: 4, correctChoice: 'ก', score: 1 },
    { number: 5, correctChoice: 'ก', score: 1 },
  ],
};
