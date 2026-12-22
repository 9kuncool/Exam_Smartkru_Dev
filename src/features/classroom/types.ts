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
