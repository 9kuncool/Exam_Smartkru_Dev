import type { Classroom } from '@/features/classroom/types';
import { MOCK_STUDENT_DIRECTORY } from './students.mock';

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_CLASSROOMS: Classroom[] = [
  {
    id: 'class-4-2',
    grade: '4',
    room: '2',
    advisorName: 'สมหมาย ยินดี',
    students: MOCK_STUDENT_DIRECTORY.slice(0, 3),
  },
  {
    id: 'class-5-1',
    grade: '5',
    room: '1',
    advisorName: 'วิภาดา รักษ์เรียน',
    students: MOCK_STUDENT_DIRECTORY.slice(3, 5),
  },
  {
    id: 'class-6-3',
    grade: '6',
    room: '3',
    advisorName: 'ประเสริฐ มั่นคง',
    students: MOCK_STUDENT_DIRECTORY.slice(5, 7),
  },
];
