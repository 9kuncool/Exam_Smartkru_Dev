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

export interface SheetCheck {
  found: boolean;
  sheet?: 'green' | 'bubble';
  /** มุมทั้ง 4 ของตาราง ค่า 0 ถึง 1 เทียบกับขนาดรูป */
  corners?: [number, number][];
  /** ลายเครื่องหมายบนกระดาษ ส่งกลับไปในครั้งต่อไปเพื่อดูว่าเป็นแผ่นเดิมหรือไม่ */
  marks?: number[];
  same?: boolean;
}

async function postScan(body: object) {
  const response = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (response.status === 503) {
    throw new Error('ตัวอ่านกระดาษคำตอบยังไม่ทำงาน กรุณาเปิด serve.py บนคอมพิวเตอร์');
  }
  if (!response.ok) {
    throw new Error('อ่านรูปไม่สำเร็จ กรุณาลองใหม่');
  }
  return response.json();
}

/** ดูอย่างรวดเร็วว่ามีกระดาษเต็มแผ่นในรูปหรือไม่ ยังไม่อ่านคำตอบ */
export function checkSheet(
  imageBase64: string,
  previous: number[] | null,
  tryBubbles: boolean
): Promise<SheetCheck> {
  return postScan({ image: imageBase64, check: true, previous, bubbles: tryBubbles });
}

/** อ่านกระดาษคำตอบจากรูปถ่าย คืนค่า null เมื่อไม่พบกระดาษเต็มแผ่น */
export async function scanSheet(imageBase64: string, exam: Exam): Promise<SheetReading | null> {
  const result: SheetReading & { found: boolean } = await postScan({
    image: imageBase64,
    questions: exam.questionCount,
    choices: getChoicesForFormat(exam.choiceFormat),
  });
  return result.found ? result : null;
}
