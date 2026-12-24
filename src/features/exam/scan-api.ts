import type { CameraCapturedPicture } from 'expo-camera';
import { Platform } from 'react-native';

import { getChoicesForFormat, type Exam } from './types';

export interface SheetPhoto {
  /** รูปแบบ base64 */
  image: string;
  /** ต้องหมุนรูปตามเข็มนาฬิกากี่องศา จึงจะตรงกับภาพที่เห็นบนจอ */
  turn: number;
}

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

/** แอปไม่ได้ใช้ค่าข้างใน เพียงเก็บไว้ส่งกลับ */
export type SheetMarks = object;

export interface SheetCheck {
  found: boolean;
  sheet?: 'green' | 'bubble';
  /** มุมทั้ง 4 ของตาราง ค่า 0 ถึง 1 เทียบกับขนาดรูป */
  corners?: [number, number][];
  /** ลายเครื่องหมายบนกระดาษ ส่งกลับไปในครั้งต่อไปเพื่อดูว่าเป็นแผ่นเดิมหรือไม่ */
  marks?: SheetMarks;
  same?: boolean;
  /** รอยฝนเหมือนแผ่นก่อนหรือไม่ ใช้แยกนักเรียน 2 คนที่ตอบเหมือนกันทุกข้อ ไม่มีค่าเมื่อบอกไม่ได้ */
  ink?: 'same' | 'other' | null;
  /** คำตอบที่อ่านได้จากรูปเดียวกัน จึงไม่ต้องส่งรูปซ้ำ */
  reading?: SheetReading;
  /** เวลาที่ตัวอ่านใช้ (มิลลิวินาที) */
  ms?: number;
}

const examBody = (exam: Exam) => ({
  questions: exam.questionCount,
  choices: getChoicesForFormat(exam.choiceFormat),
});

async function postScan(body: object) {
  const response = await fetch('/api/scan', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new Error('เชื่อมต่อคอมพิวเตอร์ไม่ได้ กรุณาตรวจอินเทอร์เน็ต');
  });
  if (response.status === 503) {
    throw new Error('ตัวอ่านกระดาษคำตอบยังไม่ทำงาน กรุณาเปิด serve.py บนคอมพิวเตอร์');
  }
  if (!response.ok) {
    throw new Error('อ่านรูปไม่สำเร็จ กรุณาลองใหม่');
  }
  return response.json();
}

/** องศาที่กล้อง Android หมุนรูปไปแล้ว ตามค่า EXIF Orientation */
const ROTATED_BY: Record<number, number> = { 1: 0, 6: 90, 3: 180, 8: 270 };

/**
 * Android หมุนรูปตามการเอียงของเครื่อง แต่ภาพบนจอเป็นแนวตั้งเสมอ
 * เมื่อถือมือถือก้มลงหากระดาษ รูปจึงอาจออกมาตะแคงหรือกลับหัว ภาพบนจอหมุนจากเซ็นเซอร์ 90 องศา
 */
export function turnToPreview({ width, height, exif }: CameraCapturedPicture): number {
  const rotatedBy = ROTATED_BY[Number(exif?.Orientation)];
  if (Platform.OS !== 'android' || rotatedBy === undefined) return 0;
  const turn = (90 - rotatedBy + 360) % 360;
  const isSideways = width > height;
  return isSideways === (turn % 180 === 90) ? turn : 0;
}

/** ดูว่ามีกระดาษเต็มแผ่นในรูปหรือไม่ และอ่านคำตอบมาด้วยเมื่อมี */
export function checkSheet(
  photo: SheetPhoto,
  exam: Exam | undefined,
  previous: SheetMarks | null
): Promise<SheetCheck> {
  return postScan({
    ...photo,
    ...(exam && examBody(exam)),
    check: true,
    previous,
  });
}

/** อ่านกระดาษคำตอบจากรูปถ่าย คืนค่า null เมื่อไม่พบกระดาษเต็มแผ่น */
export async function scanSheet(photo: SheetPhoto, exam: Exam): Promise<SheetReading | null> {
  const result: SheetReading & { found: boolean } = await postScan({
    ...photo,
    ...examBody(exam),
  });
  return result.found ? result : null;
}
