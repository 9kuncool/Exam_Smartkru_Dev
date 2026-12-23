import type { Student } from '@/features/classroom/types';

export interface MockTeacher {
  id: string;
  fullName: string;
  department: string;
  email: string;
}

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_TEACHERS: MockTeacher[] = [
  {
    id: 'teacher-1',
    fullName: 'สมหมาย ยินดี',
    department: 'ภาษาไทย',
    email: 'sommai.y@smartkru.ac.th',
  },
  {
    id: 'teacher-2',
    fullName: 'วิภาดา รักษ์เรียน',
    department: 'วิทยาศาสตร์',
    email: 'wipada.r@smartkru.ac.th',
  },
  {
    id: 'teacher-3',
    fullName: 'ประเสริฐ มั่นคง',
    department: 'คณิตศาสตร์',
    email: 'prasert.m@smartkru.ac.th',
  },
  {
    id: 'teacher-4',
    fullName: 'กานต์พิชชา ใจงาม',
    department: 'ภาษาต่างประเทศ',
    email: 'kanpitcha.j@smartkru.ac.th',
  },
];

export interface StudentProfileMock extends Student {
  grade: string;
  room: string;
  seatNumber: number;
  phone: string;
  guardianName: string;
  status: 'กำลังศึกษา' | 'พักการเรียน' | 'สำเร็จการศึกษา';
}

// Helper map สำหรับหน้ารายละเอียดนักเรียน / หน้านักเรียนในอนาคต
export const MOCK_STUDENT_PROFILES_BY_ID: Record<string, StudentProfileMock> = {
  'stu-1': {
    id: 'stu-1',
    studentCode: '20202448',
    fullName: 'นายโพก้า ซัง',
    grade: '4',
    room: '2',
    seatNumber: 1,
    phone: '081-234-5678',
    guardianName: 'นายสมชาย ซัง',
    status: 'กำลังศึกษา',
  },
  'stu-2': {
    id: 'stu-2',
    studentCode: '20202449',
    fullName: 'นางสาวณัฐธิดา ใจดี',
    grade: '4',
    room: '2',
    seatNumber: 2,
    phone: '082-345-6789',
    guardianName: 'นางสมหญิง ใจดี',
    status: 'กำลังศึกษา',
  },
  'stu-3': {
    id: 'stu-3',
    studentCode: '20202450',
    fullName: 'นายธนากร ศรีสุข',
    grade: '4',
    room: '2',
    seatNumber: 3,
    phone: '083-456-7890',
    guardianName: 'นายสุชาติ ศรีสุข',
    status: 'กำลังศึกษา',
  },
  'stu-4': {
    id: 'stu-4',
    studentCode: '20203101',
    fullName: 'นายกิตติพงศ์ วัฒนา',
    grade: '5',
    room: '1',
    seatNumber: 1,
    phone: '084-567-8901',
    guardianName: 'นายวิทยา วัฒนา',
    status: 'กำลังศึกษา',
  },
  'stu-5': {
    id: 'stu-5',
    studentCode: '20203102',
    fullName: 'นางสาวปิยะนุช แก้วใส',
    grade: '5',
    room: '1',
    seatNumber: 2,
    phone: '085-678-9012',
    guardianName: 'นางมาลี แก้วใส',
    status: 'กำลังศึกษา',
  },
  'stu-6': {
    id: 'stu-6',
    studentCode: '20204215',
    fullName: 'นายศุภชัย พงษ์พานิช',
    grade: '6',
    room: '3',
    seatNumber: 1,
    phone: '086-789-0123',
    guardianName: 'นายอนันต์ พงษ์พานิช',
    status: 'กำลังศึกษา',
  },
  'stu-7': {
    id: 'stu-7',
    studentCode: '20204216',
    fullName: 'นางสาวพรทิพย์ สมใจ',
    grade: '6',
    room: '3',
    seatNumber: 2,
    phone: '087-890-1234',
    guardianName: 'นางสุภา สมใจ',
    status: 'กำลังศึกษา',
  },
  'stu-8': {
    id: 'stu-8',
    studentCode: '20204217',
    fullName: 'นายชนาธิป สายฝน',
    grade: '2',
    room: '2',
    seatNumber: 1,
    phone: '088-901-2345',
    guardianName: 'นายไพบูลย์ สายฝน',
    status: 'กำลังศึกษา',
  },
  'stu-9': {
    id: 'stu-9',
    studentCode: '20204218',
    fullName: 'นางสาวพิมพ์ชนก แสงทอง',
    grade: '2',
    room: '2',
    seatNumber: 2,
    phone: '089-012-3456',
    guardianName: 'นางอรุณ แสงทอง',
    status: 'กำลังศึกษา',
  },
  'stu-10': {
    id: 'stu-10',
    studentCode: '20204219',
    fullName: 'นายวรเมธ จันทร์เพ็ญ',
    grade: '2',
    room: '2',
    seatNumber: 3,
    phone: '090-123-4567',
    guardianName: 'นายเกรียงไกร จันทร์เพ็ญ',
    status: 'กำลังศึกษา',
  },
  'stu-11': {
    id: 'stu-11',
    studentCode: '20204220',
    fullName: 'นางสาวสุภาพร บุญมี',
    grade: '4',
    room: '2',
    seatNumber: 4,
    phone: '091-234-5678',
    guardianName: 'นางวันเพ็ญ บุญมี',
    status: 'กำลังศึกษา',
  },
  'stu-12': {
    id: 'stu-12',
    studentCode: '20204221',
    fullName: 'นายภาคภูมิ รัตนากร',
    grade: '5',
    room: '1',
    seatNumber: 3,
    phone: '092-345-6789',
    guardianName: 'นายดำรง รัตนากร',
    status: 'กำลังศึกษา',
  },
};
