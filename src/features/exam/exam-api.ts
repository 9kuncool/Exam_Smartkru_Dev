import { MOCK_EXAM_SCORES, type ExamStudentScore } from '@/data_mock/exam-scores.mock';
import type { Exam, ExamApiResponse, ExamInput, ExamListParams } from './types';

// TODO(API): เปลี่ยนเป็น Base URL ของเซิร์ฟเวอร์จริง หรืออ่านจาก EXPO_PUBLIC_API_URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

/**
 * ไฟล์รวมฟังก์ชันเชื่อมต่อ API สำหรับระบบข้อสอบ
 * เมื่อมี Backend แล้วให้เปิดใช้งาน fetch ด้านล่างและลบ mock fallback ออก
 */
export const examApi = {
  /** GET /exams?search=&year=&page=&limit= */
  async fetchExams(_params?: ExamListParams): Promise<ExamApiResponse<Exam[]>> {
    // TODO(API): const query = new URLSearchParams(...).toString();
    // const res = await fetch(`${API_BASE_URL}/exams?${query}`);
    // return res.json();
    void API_BASE_URL;
    throw new Error('TODO(API): fetchExams not implemented yet');
  },

  /** GET /exams/:id */
  async fetchExamById(_id: string): Promise<ExamApiResponse<Exam>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/exams/${_id}`);
    // return res.json();
    throw new Error('TODO(API): fetchExamById not implemented yet');
  },

  /** POST /exams */
  async createExam(_payload: ExamInput): Promise<ExamApiResponse<Exam>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/exams`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): createExam not implemented yet');
  },

  /** PUT /exams/:id */
  async updateExam(_id: string, _payload: ExamInput): Promise<ExamApiResponse<Exam>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/exams/${_id}`, {
    //   method: 'PUT',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): updateExam not implemented yet');
  },

  /** DELETE /exams/:id */
  async deleteExam(_id: string): Promise<ExamApiResponse<{ deleted: boolean }>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/exams/${_id}`, {
    //   method: 'DELETE',
    // });
    // return res.json();
    throw new Error('TODO(API): deleteExam not implemented yet');
  },

  /** POST /exams/:id/duplicate */
  async duplicateExam(
    _id: string,
    _classroomLabels: string[]
  ): Promise<ExamApiResponse<Exam>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/exams/${_id}/duplicate`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({ classroomLabels: _classroomLabels }),
    // });
    // return res.json();
    throw new Error('TODO(API): duplicateExam not implemented yet');
  },

  /** GET /exams/:id/scores?classroom=&search= */
  async fetchExamScores(
    examId: string,
    classroomLabel?: string
  ): Promise<ExamApiResponse<ExamStudentScore[]>> {
    // TODO(API): เปิดใช้งาน fetch เมื่อมี backend จริง แล้วลบ MOCK_EXAM_SCORES ออก
    // const query = classroomLabel ? `?classroom=${encodeURIComponent(classroomLabel)}` : '';
    // const res = await fetch(`${API_BASE_URL}/exams/${examId}/scores${query}`);
    // return res.json();
    const filtered = MOCK_EXAM_SCORES.filter((row) => {
      if (row.examId !== examId) return false;
      if (classroomLabel && classroomLabel !== 'ทั้งหมด') {
        return row.classroomLabel === classroomLabel;
      }
      return true;
    });
    return { data: filtered };
  },
};
