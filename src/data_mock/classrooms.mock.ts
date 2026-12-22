import type { Classroom, ClassroomInput } from '@/features/classroom/types';
import { MOCK_STUDENT_DIRECTORY } from './students.mock';

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_CLASSROOMS: Classroom[] = [
  {
    id: 'class-2-2',
    grade: '2',
    room: '2',
    advisorName: 'กานต์พิชชา ใจงาม',
    students: MOCK_STUDENT_DIRECTORY.slice(7, 10),
  },
  {
    id: 'class-4-2',
    grade: '4',
    room: '2',
    advisorName: 'สมหมาย ยินดี',
    students: [
      ...MOCK_STUDENT_DIRECTORY.slice(0, 3),
      MOCK_STUDENT_DIRECTORY[10],
    ],
  },
  {
    id: 'class-5-1',
    grade: '5',
    room: '1',
    advisorName: 'วิภาดา รักษ์เรียน',
    students: [
      ...MOCK_STUDENT_DIRECTORY.slice(3, 5),
      MOCK_STUDENT_DIRECTORY[11],
    ],
  },
  {
    id: 'class-6-3',
    grade: '6',
    room: '3',
    advisorName: 'ประเสริฐ มั่นคง',
    students: MOCK_STUDENT_DIRECTORY.slice(5, 7),
  },
];

// ค่าเริ่มต้นสำหรับหน้าสร้างห้องเรียน (src/app/classroom/create.tsx)
export const MOCK_CREATE_CLASSROOM_INITIAL: ClassroomInput = {
  advisorName: '',
  grade: '4',
  room: '2',
  students: [MOCK_STUDENT_DIRECTORY[0]],
};
