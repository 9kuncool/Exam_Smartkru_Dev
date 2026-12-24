import type { Student } from '@/features/classroom/types';
import type { SheetPhoto, SheetReading } from './scan-api';
import { getTotalScore, type Exam } from './types';

export interface ScannedSheet {
  id: number;
  status: 'reading' | 'done' | 'not-found' | 'failed';
  /** รูปที่ยังอ่านไม่สำเร็จ ลบทิ้งเมื่ออ่านเสร็จเพื่อประหยัดหน่วยความจำ */
  photo: SheetPhoto | null;
  reading: SheetReading | null;
}

export interface ScanRow {
  key: string;
  number: number;
  student: Student | null;
  sheet: ScannedSheet | null;
}

/** จับคู่กระดาษกับนักเรียนตามลำดับ แผ่นที่เกินจำนวนนักเรียนอยู่ท้ายรายการ */
export function matchInOrder(students: Student[], sheets: ScannedSheet[]): ScanRow[] {
  const rows: ScanRow[] = students.map((student, index) => ({
    key: student.id,
    number: index + 1,
    student,
    sheet: sheets[index] ?? null,
  }));
  sheets.slice(students.length).forEach((sheet) =>
    rows.push({
      key: `sheet-${sheet.id}`,
      number: rows.length + 1,
      student: null,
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

/** คะแนนของแผ่น หรือเหตุผลที่ยังไม่มีคะแนน */
export function describeSheet(exam: Exam, sheet: ScannedSheet): string {
  if (sheet.status === 'reading') return 'กำลังอ่าน...';
  if (sheet.status === 'failed') return 'เชื่อมต่อตัวอ่านไม่ได้';
  if (!sheet.reading) return 'อ่านไม่ได้ กรุณาถ่ายใหม่';
  const toCheck = sheet.reading.answers.filter((answer) => answer === '').length;
  const score = `${getScore(exam, sheet.reading.answers)}/${getTotalScore(exam.questions)}`;
  return toCheck > 0 ? `${score} • ต้องตรวจสอบ ${toCheck} ข้อ` : score;
}
