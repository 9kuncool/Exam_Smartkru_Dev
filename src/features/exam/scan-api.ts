import { getChoicesForFormat, type Exam } from './types';

export interface SheetReading {
  sheet: 'green' | 'bubble';
  /** จำนวนข้อทั้งหมดที่มีบนกระดาษ */
  sheetQuestions: number;
  /** answers[0] คือข้อ 1, "" คือไม่ตอบหรือตอบหลายข้อ */
  answers: string[];
  blank: number[];
  multiple: Record<string, string[]>;
  cancelled: Record<string, string[]>;
}

/** อ่านกระดาษคำตอบจากรูปถ่าย คืนค่า null เมื่อไม่พบกระดาษเต็มแผ่น */
export async function scanSheet(imageBase64: string, exam: Exam): Promise<SheetReading | null> {
  const response = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      image: imageBase64,
      questions: exam.questionCount,
      choices: getChoicesForFormat(exam.choiceFormat),
    }),
  });
  if (response.status === 503) {
    throw new Error('ตัวอ่านกระดาษคำตอบยังไม่ทำงาน กรุณาเปิด serve.py บนคอมพิวเตอร์');
  }
  if (!response.ok) {
    throw new Error('อ่านรูปไม่สำเร็จ กรุณาลองใหม่');
  }
  const result: SheetReading & { found: boolean } = await response.json();
  return result.found ? result : null;
}
