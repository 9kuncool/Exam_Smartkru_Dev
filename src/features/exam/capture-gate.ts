import type { SheetCheck } from './scan-api';

/** มุมขยับน้อยกว่านี้ระหว่าง 2 รูปถือว่ากระดาษนิ่ง (สัดส่วนของขนาดรูป) */
const STEADY = 0.03;
/** ไม่พบกระดาษติดกันกี่รูป จึงถือว่าหยิบแผ่นเดิมออกแล้ว */
const GONE_AFTER = 2;
/** ไม่พบกระดาษกากบาทติดกันกี่รูป จึงลองหากระดาษแบบฝน ซึ่งช้ากว่า */
const TRY_BUBBLES_AFTER = 3;

/** จำว่าเห็นอะไรในรูปก่อนหน้า เพื่อตัดสินว่ารูปล่าสุดควรเก็บหรือไม่ */
export interface GateState {
  corners: [number, number][] | null;
  misses: number;
  isBubble: boolean;
  /** ลายของแผ่นที่เก็บไปล่าสุด null เมื่อแผ่นนั้นถูกหยิบออกแล้ว */
  captured: number[] | null;
}

export const GATE_START: GateState = { corners: null, misses: 0, isBubble: false, captured: null };

export type GateStatus = 'searching' | 'hold-still' | 'change-sheet' | 'capture';

export const shouldTryBubbles = (state: GateState) =>
  state.isBubble || state.misses >= TRY_BUBBLES_AFTER;

/** ถ่ายเมื่อเห็นกระดาษเต็มแผ่น นิ่ง และไม่ใช่แผ่นที่เพิ่งเก็บไป */
export function nextGate(state: GateState, check: SheetCheck): [GateState, GateStatus] {
  if (!check.found || !check.corners) {
    const misses = state.misses + 1;
    const captured = misses >= GONE_AFTER ? null : state.captured;
    return [{ ...state, corners: null, misses, captured }, captured ? 'change-sheet' : 'searching'];
  }
  const seen = { ...state, corners: check.corners, misses: 0, isBubble: check.sheet === 'bubble' };
  // เริ่มรอให้นิ่งใหม่ มือที่ยื่นมาหยิบกระดาษจะได้ไม่ถูกนับเป็นแผ่นใหม่
  if (state.captured && check.same) return [{ ...seen, corners: null }, 'change-sheet'];

  const last = state.corners;
  const isSteady =
    last !== null &&
    check.corners.every(([x, y], i) => Math.hypot(x - last[i][0], y - last[i][1]) < STEADY);
  return isSteady ? [{ ...seen, corners: null, captured: check.marks ?? null }, 'capture'] : [seen, 'hold-still'];
}
