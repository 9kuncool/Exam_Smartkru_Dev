export interface StudentRecord {
  id: string;
  studentCode: string;
  firstName: string;
  lastName: string;
  grade?: string;
  room?: string;
}

export interface StudentInput {
  studentCode: string;
  firstName: string;
  lastName: string;
  grade?: string;
  room?: string;
}

export interface StudentExamScoreSummary {
  id: string;
  examId: string;
  subjectCode: string;
  subjectName: string;
  score: number;
  totalScore: number;
}

// TODO(API): ปรับให้ตรงกับโครงสร้าง response จาก backend จริง
export interface StudentApiResponse<T> {
  data: T;
  message?: string;
}

export interface StudentListParams {
  search?: string;
  page?: number;
  limit?: number;
}

export function getStudentFullName(student: Pick<StudentRecord, 'firstName' | 'lastName'>): string {
  return `${student.firstName} ${student.lastName}`.trim();
}
