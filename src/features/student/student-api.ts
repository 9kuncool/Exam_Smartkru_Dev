import type {
  StudentApiResponse,
  StudentExamScoreSummary,
  StudentInput,
  StudentListParams,
  StudentRecord,
} from './types';

// TODO(API): เปลี่ยนเป็น Base URL ของเซิร์ฟเวอร์จริง หรืออ่านจาก EXPO_PUBLIC_API_URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

/**
 * ไฟล์รวมฟังก์ชันเชื่อมต่อ API สำหรับระบบนักเรียน
 * เมื่อมี Backend แล้วให้เปิดใช้งาน fetch ด้านล่างและลบ mock fallback ออก
 */
export const studentApi = {
  /** GET /students?search=&page=&limit= */
  async fetchStudents(_params?: StudentListParams): Promise<StudentApiResponse<StudentRecord[]>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students?...`);
    // return res.json();
    void API_BASE_URL;
    throw new Error('TODO(API): fetchStudents not implemented yet');
  },

  /** GET /students/:id */
  async fetchStudentById(_id: string): Promise<StudentApiResponse<StudentRecord>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students/${_id}`);
    // return res.json();
    throw new Error('TODO(API): fetchStudentById not implemented yet');
  },

  /** GET /students/:id/scores */
  async fetchStudentScores(_id: string): Promise<StudentApiResponse<StudentExamScoreSummary[]>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students/${_id}/scores`);
    // return res.json();
    throw new Error('TODO(API): fetchStudentScores not implemented yet');
  },

  /** POST /students */
  async createStudent(_payload: StudentInput): Promise<StudentApiResponse<StudentRecord>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): createStudent not implemented yet');
  },

  /** PUT /students/:id */
  async updateStudent(
    _id: string,
    _payload: StudentInput
  ): Promise<StudentApiResponse<StudentRecord>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students/${_id}`, {
    //   method: 'PUT',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): updateStudent not implemented yet');
  },

  /** DELETE /students/:id */
  async deleteStudent(_id: string): Promise<StudentApiResponse<{ deleted: boolean }>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students/${_id}`, {
    //   method: 'DELETE',
    // });
    // return res.json();
    throw new Error('TODO(API): deleteStudent not implemented yet');
  },
};
