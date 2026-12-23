export interface SubjectOption {
  id: string;
  code: string;
  name: string;
  displayName: string;
}

export function formatSubjectDisplayName(code: string, name: string): string {
  return `${code.trim()} ${name.trim()}`.trim();
}

export function createSubjectOption(code: string, name: string): SubjectOption {
  const normalizedCode = code.trim();
  const normalizedName = name.trim();

  return {
    id: `subject-${normalizedCode}`,
    code: normalizedCode,
    name: normalizedName,
    displayName: formatSubjectDisplayName(normalizedCode, normalizedName),
  };
}

/**
 * รายการรหัสวิชาและชื่อวิชามาตรฐานสำหรับเรียกใช้งานกลางทั้งแอป
 * TODO(API): เปลี่ยนหรือซิงค์รายการนี้จาก API วิชาในอนาคต
 */
export const DEFAULT_SUBJECT_OPTIONS: SubjectOption[] = [
  createSubjectOption('020213', 'ภาษาไทย'),
  createSubjectOption('020214', 'วิทยาศาสตร์'),
  createSubjectOption('020215', 'คณิตศาสตร์'),
  createSubjectOption('020216', 'ภาษาอังกฤษ'),
];

export function findSubjectByCode(code: string): SubjectOption | undefined {
  const target = code.trim().toLowerCase();
  if (!target) return undefined;
  return DEFAULT_SUBJECT_OPTIONS.find((item) => item.code.toLowerCase() === target);
}

export function findSubjectByName(name: string): SubjectOption | undefined {
  const target = name.trim().toLowerCase();
  if (!target) return undefined;
  return DEFAULT_SUBJECT_OPTIONS.find((item) => item.name.toLowerCase() === target);
}

/**
 * คืนค่ารายการวิชามาตรฐานรวมกับวิชาเพิ่มเติม (ตัดตัวซ้ำตามรหัสวิชา)
 */
export function getSubjectOptionsWithCustom(
  customSubjects: Array<{ code: string; name: string }> = []
): SubjectOption[] {
  const seen = new Set<string>();
  const result: SubjectOption[] = [];

  for (const item of [
    ...DEFAULT_SUBJECT_OPTIONS,
    ...customSubjects.map((s) => createSubjectOption(s.code, s.name)),
  ]) {
    if (!item.code || seen.has(item.code)) continue;
    seen.add(item.code);
    result.push(item);
  }

  return result;
}
