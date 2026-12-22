import type { Student } from '@/features/classroom/types';

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน API
export const MOCK_STUDENT_DIRECTORY: Student[] = [
  { id: 'stu-1', studentCode: '20202448', fullName: 'นายโพก้า ซัง' },
  { id: 'stu-2', studentCode: '20202449', fullName: 'นางสาวณัฐธิดา ใจดี' },
  { id: 'stu-3', studentCode: '20202450', fullName: 'นายธนากร ศรีสุข' },
  { id: 'stu-4', studentCode: '20203101', fullName: 'นายกิตติพงศ์ วัฒนา' },
  { id: 'stu-5', studentCode: '20203102', fullName: 'นางสาวปิยะนุช แก้วใส' },
  { id: 'stu-6', studentCode: '20204215', fullName: 'นายศุภชัย พงษ์พานิช' },
  { id: 'stu-7', studentCode: '20204216', fullName: 'นางสาวพรทิพย์ สมใจ' },
  { id: 'stu-8', studentCode: '20204217', fullName: 'นายชนาธิป สายฝน' },
  { id: 'stu-9', studentCode: '20204218', fullName: 'นางสาวพิมพ์ชนก แสงทอง' },
  { id: 'stu-10', studentCode: '20204219', fullName: 'นายวรเมธ จันทร์เพ็ญ' },
  { id: 'stu-11', studentCode: '20204220', fullName: 'นางสาวสุภาพร บุญมี' },
  { id: 'stu-12', studentCode: '20204221', fullName: 'นายภาคภูมิ รัตนากร' },
];
