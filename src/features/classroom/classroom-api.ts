import type { ApiResponse, Classroom, ClassroomInput, ClassroomListParams, Student } from './types';

// TODO(API): เปลี่ยนเป็น Base URL ของเซิร์ฟเวอร์จริง หรืออ่านจาก EXPO_PUBLIC_API_URL
const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL ?? '';

/**
 * ไฟล์รวมฟังก์ชันเชื่อมต่อ API สำหรับระบบห้องเรียน
 * เมื่อมี Backend แล้วให้เปิดใช้งาน fetch ด้านล่างและลบ mock fallback ออก
 */
export const classroomApi = {
  /** GET /classrooms?search=&page=&limit= */
  async fetchClassrooms(_params?: ClassroomListParams): Promise<ApiResponse<Classroom[]>> {
    // TODO(API): ตัวอย่างการเรียก API จริง
    // const query = new URLSearchParams(...).toString();
    // const res = await fetch(`${API_BASE_URL}/classrooms?${query}`);
    // return res.json();
    void API_BASE_URL;
    throw new Error('TODO(API): fetchClassrooms not implemented yet');
  },

  /** GET /classrooms/:id */
  async fetchClassroomById(_id: string): Promise<ApiResponse<Classroom>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/classrooms/${_id}`);
    // return res.json();
    throw new Error('TODO(API): fetchClassroomById not implemented yet');
  },

  /** POST /classrooms */
  async createClassroom(_payload: ClassroomInput): Promise<ApiResponse<Classroom>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/classrooms`, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): createClassroom not implemented yet');
  },

  /** PUT /classrooms/:id */
  async updateClassroom(_id: string, _payload: ClassroomInput): Promise<ApiResponse<Classroom>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/classrooms/${_id}`, {
    //   method: 'PUT',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify(_payload),
    // });
    // return res.json();
    throw new Error('TODO(API): updateClassroom not implemented yet');
  },

  /** DELETE /classrooms/:id */
  async deleteClassroom(_id: string): Promise<ApiResponse<{ deleted: boolean }>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/classrooms/${_id}`, {
    //   method: 'DELETE',
    // });
    // return res.json();
    throw new Error('TODO(API): deleteClassroom not implemented yet');
  },

  /** GET /students/:id */
  async fetchStudentById(_studentId: string): Promise<ApiResponse<Student>> {
    // TODO(API): const res = await fetch(`${API_BASE_URL}/students/${_studentId}`);
    // return res.json();
    throw new Error('TODO(API): fetchStudentById not implemented yet');
  },
};
