export type ChoiceFormat = 'ก ข ค' | 'ก ข ค ง' | 'ก ข ค ง จ' | 'A B C D' | 'A B C D E';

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
  classroomLabels: string[]; // e.g. ["4/2", "5/1"]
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
  classroomLabels: string[];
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
  'A B C D E',
];

export function getChoicesForFormat(format: ChoiceFormat): string[] {
  return format.split(' ');
}

export function getTotalScore(questions: ExamQuestion[]): number {
  return questions.reduce((sum, q) => sum + (Number.isFinite(q.score) ? q.score : 0), 0);
}

export function formatClassroomLabels(labels: string[], withPrefix = true): string {
  if (labels.length === 0) return '-';
  return labels.map((label) => (withPrefix ? `ม.${label}` : label)).join(', ');
}
