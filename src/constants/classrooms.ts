export interface ClassroomOption {
  id: string;
  grade: string;
  room: string;
  label: string;
  displayName: string;
}

export interface CustomClassroomSlot {
  type: 'custom';
  value: typeof CUSTOM_CLASSROOM_VALUE;
  label: string;
  placeholder: string;
  grade: string;
  room: string;
}

export const CUSTOM_CLASSROOM_VALUE = 'custom' as const;

export function formatClassroomLabel(grade: string | number, room: string | number): string {
  return `${String(grade).trim()}/${String(room).trim()}`;
}

export function formatClassroomDisplayName(grade: string | number, room: string | number): string {
  return `ม.${formatClassroomLabel(grade, room)}`;
}

export function createClassroomOption(
  grade: string | number,
  room: string | number
): ClassroomOption {
  const normalizedGrade = String(grade).trim();
  const normalizedRoom = String(room).trim();
  const label = formatClassroomLabel(normalizedGrade, normalizedRoom);

  return {
    id: `class-${normalizedGrade}-${normalizedRoom}`,
    grade: normalizedGrade,
    room: normalizedRoom,
    label,
    displayName: `ม.${label}`,
  };
}

/**
 * แปลงข้อความที่ผู้ใช้กำหนดเอง เช่น "4/2" หรือ "ม.4/2" ให้เป็น ClassroomOption
 * คืนค่า null หากรูปแบบไม่ถูกต้อง (ต้องเป็นตัวเลข n/m ที่มากกว่า 0)
 */
export function parseCustomClassroom(input: string): ClassroomOption | null {
  const cleaned = input.trim().replace(/^ม\.\s*/u, '');
  const match = cleaned.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (!match) return null;

  const gradeNum = Number.parseInt(match[1], 10);
  const roomNum = Number.parseInt(match[2], 10);
  if (gradeNum <= 0 || roomNum <= 0) return null;

  return createClassroomOption(gradeNum, roomNum);
}

/**
 * รายการห้องเรียนมาตรฐานสำหรับเรียกใช้งานกลางทั้งแอป
 */
export const DEFAULT_CLASSROOM_OPTIONS: ClassroomOption[] = [
  createClassroomOption(1, 1), // ม.1/1
  createClassroomOption(2, 1), // ม.2/1
  createClassroomOption(3, 1), // ม.3/1
  createClassroomOption(4, 1), // ม.4/1
  createClassroomOption(5, 1), // ม.5/1
  createClassroomOption(6, 1), // ม.6/1
];

/**
 * ช่อง/ตัวเลือกสำหรับให้ผู้ใช้กำหนดห้องเรียนเองในรูปแบบ n/m
 */
export const CUSTOM_CLASSROOM_SLOT: CustomClassroomSlot = {
  type: 'custom',
  value: CUSTOM_CLASSROOM_VALUE,
  label: 'กำหนดเอง',
  placeholder: 'เช่น 4/2',
  grade: '',
  room: '',
};

/**
 * คืนค่ารายการห้องเรียนมาตรฐานรวมกับห้องที่กำหนดเอง (ตัดตัวซ้ำตาม label)
 */
export function getClassroomOptionsWithCustom(
  customRooms: Array<{ grade: string | number; room: string | number }> = []
): ClassroomOption[] {
  const seen = new Set<string>();
  const result: ClassroomOption[] = [];

  for (const item of [
    ...DEFAULT_CLASSROOM_OPTIONS,
    ...customRooms.map((r) => createClassroomOption(r.grade, r.room)),
  ]) {
    if (seen.has(item.label)) continue;
    seen.add(item.label);
    result.push(item);
  }

  return result;
}
