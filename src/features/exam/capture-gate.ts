import type { SheetCheck, SheetMarks } from './scan-api';

/** มุมขยับน้อยกว่านี้ระหว่าง 2 รูปถือว่ากระดาษนิ่ง (สัดส่วนของขนาดรูป) */
const STEADY = 0.03;
/** ไม่พบกระดาษติดกันกี่รูป จึงถือว่าหยิบแผ่นเดิมออกแล้ว */
const GONE_AFTER = 2;
/** เห็นแผ่นที่เหมือนแผ่นเดิมติดกันกี่รูป จึงบอกครูว่าถ่ายเองได้ถ้าเป็นของคนถัดไป */
const ASK_AFTER = 4;

/** จำว่าเห็นอะไรในรูปก่อนหน้า เพื่อตัดสินว่ารูปล่าสุดควรเก็บหรือไม่ */
export interface GateState {
  corners: [number, number][] | null;
  misses: number;
  /** ลายของแผ่นที่เก็บไปล่าสุด null เมื่อแผ่นนั้นถูกหยิบออกแล้ว */
  captured: SheetMarks | null;
  /** เคยเทียบรอยฝนของแผ่นที่เก็บไปแล้วตรงกัน รูปจากกล้องนี้จึงชัดพอให้เชื่อผลว่า "รอยฝนต่างกัน" */
  isInkClear: boolean;
  /** เห็นแผ่นที่เหมือนแผ่นเดิมติดกันกี่รูปแล้ว */
  repeats: number;
}

export const GATE_START: GateState = {
  corners: null,
  misses: 0,
  captured: null,
  isInkClear: false,
  repeats: 0,
};

/** สถานะหลังเก็บแผ่นนี้ไปแล้ว */
export const afterCapture = (check: SheetCheck): GateState => ({
  ...GATE_START,
  captured: check.marks ?? null,
});

export type GateStatus = 'searching' | 'hold-still' | 'change-sheet' | 'same-answers' | 'capture';

/** ถ่ายเมื่อเห็นกระดาษเต็มแผ่น นิ่ง และไม่ใช่แผ่นที่เพิ่งเก็บไป */
export function nextGate(state: GateState, check: SheetCheck): [GateState, GateStatus] {
  if (!check.found || !check.corners) {
    const misses = state.misses + 1;
    const captured = misses >= GONE_AFTER ? null : state.captured;
    return [
      { ...state, corners: null, misses, captured, repeats: 0 },
      captured ? 'change-sheet' : 'searching',
    ];
  }
  const seen = { ...state, corners: check.corners, misses: 0 };
  // คนถัดไปอาจตอบเหมือนคนก่อนทุกข้อ จึงดูรอยฝนด้วย
  const isNextStudent = check.ink === 'other' && state.isInkClear;
  if (state.captured && check.same && !isNextStudent) {
    const repeats = state.repeats + 1;
    const isInkClear = state.isInkClear || check.ink === 'same';
    // เริ่มรอให้นิ่งใหม่ มือที่ยื่นมาหยิบกระดาษจะได้ไม่ถูกนับเป็นแผ่นใหม่
    return [
      { ...seen, corners: null, repeats, isInkClear },
      repeats >= ASK_AFTER ? 'same-answers' : 'change-sheet',
    ];
  }

  const last = state.corners;
  const isSteady =
    last !== null &&
    check.corners.every(([x, y], i) => Math.hypot(x - last[i][0], y - last[i][1]) < STEADY);
  return isSteady ? [afterCapture(check), 'capture'] : [seen, 'hold-still'];
}
