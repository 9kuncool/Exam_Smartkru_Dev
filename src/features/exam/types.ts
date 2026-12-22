export type ChoiceFormat = 'ก ข ค' | 'ก ข ค ง' | 'ก ข ค ง จ' | 'A B C D';

export interface ExamQuestion {
  number: number;
  correctChoice: string;
  score: number;
}

export interface Exam {
  id: string;
  year: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  classroomLabel: string; // e.g. "4/2"
  questionCount: number;
  examDate: string;
  examTime: string;
  choiceFormat: ChoiceFormat;
  questions: ExamQuestion[];
}

export interface ExamInput {
  year: string;
  subjectCode: string;
  subjectName: string;
  teacherName: string;
  classroomLabel: string;
  questionCount: number;
  examDate: string;
  examTime: string;
  choiceFormat: ChoiceFormat;
  questions: ExamQuestion[];
}

// TODO(API): ปรับให้ตรงกับโครงสร้าง response จาก backend จริง
export interface ExamApiResponse<T> {
  data: T;
  message?: string;
}

export interface ExamListParams {
  search?: string;
  year?: string;
  page?: number;
  limit?: number;
}

export const CHOICE_FORMAT_OPTIONS: ChoiceFormat[] = [
  'ก ข ค',
  'ก ข ค ง',
  'ก ข ค ง จ',
  'A B C D',
];

export function getChoicesForFormat(format: ChoiceFormat): string[] {
  return format.split(' ');
}

export function getTotalScore(questions: ExamQuestion[]): number {
  return questions.reduce((sum, q) => sum + (Number.isFinite(q.score) ? q.score : 0), 0);
}
