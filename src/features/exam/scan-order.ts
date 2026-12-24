import type { Student } from '@/features/classroom/types';
import type { SheetReading } from './scan-api';
import type { Exam } from './types';

export interface ScannedSheet {
  id: number;
  status: 'reading' | 'done' | 'not-found' | 'failed';
  /** รูปที่ยังอ่านไม่สำเร็จ ลบทิ้งเมื่ออ่านเสร็จเพื่อประหยัดหน่วยความจำ */
  photo: string | null;
  reading: SheetReading | null;
}

export interface ScanRow {
  key: string;
  number: number;
  student: Student | null;
  isAbsent: boolean;
  sheet: ScannedSheet | null;
}

/** จับคู่กระดาษกับนักเรียนตามลำดับ ข้ามคนที่ขาดสอบ แผ่นที่เกินจำนวนนักเรียนอยู่ท้ายรายการ */
export function matchInOrder(
  students: Student[],
  absentIds: ReadonlySet<string>,
  sheets: ScannedSheet[]
): ScanRow[] {
  let next = 0;
  const rows: ScanRow[] = students.map((student, index) => {
    const isAbsent = absentIds.has(student.id);
    const sheet = isAbsent ? null : (sheets[next++] ?? null);
    return { key: student.id, number: index + 1, student, isAbsent, sheet };
  });
  sheets.slice(next).forEach((sheet) =>
    rows.push({
      key: `sheet-${sheet.id}`,
      number: rows.length + 1,
      student: null,
      isAbsent: false,
      sheet,
    })
  );
  return rows;
}

export function getScore(exam: Exam, answers: string[]): number {
  const score = exam.questions.reduce(
    (sum, question) =>
      answers[question.number - 1] === question.correctChoice ? sum + question.score : sum,
    0
  );
  return Math.round(score * 100) / 100;
}
