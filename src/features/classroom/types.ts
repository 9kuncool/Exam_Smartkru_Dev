export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
}

export interface Classroom {
  id: string;
  grade: string;
  room: string;
  advisorName: string;
  students: Student[];
}

export interface ClassroomInput {
  grade: string;
  room: string;
  advisorName: string;
  students: Student[];
}

// TODO(API): ปรับให้ตรงกับโครงสร้าง response จาก backend จริง
export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ClassroomListParams {
  search?: string;
  page?: number;
  limit?: number;
}

