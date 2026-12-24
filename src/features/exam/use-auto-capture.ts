import type { CameraView } from 'expo-camera';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { GATE_START, nextGate, shouldTryBubbles, type GateState, type GateStatus } from './capture-gate';
import { checkSheet } from './scan-api';

const PAUSE_MS = 150;
const PAUSE_AFTER_ERROR_MS = 2000;

const MESSAGES: Record<GateStatus, string> = {
  searching: 'วางกระดาษให้เห็นตารางครบทั้ง 4 มุม',
  'hold-still': 'พบกระดาษแล้ว ถือนิ่ง ๆ',
  capture: 'ถ่ายแล้ว เปลี่ยนแผ่นถัดไปได้เลย',
  'change-sheet': 'ถ่ายแล้ว เปลี่ยนแผ่นถัดไปได้เลย',
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** ถ่ายรูปซ้ำ ๆ แบบเงียบ แล้วส่งรูปที่เห็นกระดาษเต็มแผ่นและนิ่งให้ onCapture */
export function useAutoCapture(
  camera: RefObject<CameraView | null>,
  isActive: boolean,
  onCapture: (photo: string) => void
) {
  const [message, setMessage] = useState(MESSAGES.searching);
  const gate = useRef<GateState>(GATE_START);
  const isForced = useRef(false);
  const capture = useRef(onCapture);
  useEffect(() => {
    capture.current = onCapture;
  }, [onCapture]);

  useEffect(() => {
    if (!isActive) return;
    let isStopped = false;

    const run = async () => {
      while (!isStopped) {
        try {
          const forced = isForced.current;
          const photo = await camera.current?.takePictureAsync({
            base64: true,
            quality: 0.6,
            shutterSound: false,
          });
          if (isStopped) return;
          if (!photo?.base64) throw new Error('ถ่ายรูปไม่สำเร็จ กรุณาลองใหม่');
          const check = await checkSheet(
            photo.base64,
            gate.current.captured,
            forced || shouldTryBubbles(gate.current)
          );
          if (isStopped) return;

          const [next, status] = nextGate(gate.current, check);
          gate.current = next;
          if (forced) isForced.current = false;
          if (status === 'capture' || (forced && check.found)) {
            gate.current = { ...next, captured: check.marks ?? null };
            capture.current(photo.base64);
            setMessage(MESSAGES.capture);
          } else {
            setMessage(
              forced ? 'ไม่พบกระดาษเต็มแผ่น กรุณาให้เห็นครบทั้ง 4 มุม' : MESSAGES[status]
            );
          }
          await wait(forced && !check.found ? PAUSE_AFTER_ERROR_MS : PAUSE_MS);
        } catch (error) {
          if (isStopped) return;
          isForced.current = false;
          setMessage(error instanceof Error ? error.message : 'สแกนไม่สำเร็จ กรุณาลองใหม่');
          await wait(PAUSE_AFTER_ERROR_MS);
        }
      }
    };
    void run();
    return () => {
      isStopped = true;
    };
  }, [camera, isActive]);

  /** ปุ่มสำรอง เก็บรูปถัดไปทันทีถ้าเห็นกระดาษ */
  const captureNow = useCallback(() => {
    isForced.current = true;
  }, []);

  /** ให้ถ่ายแผ่นที่เพิ่งเก็บไปซ้ำได้ ใช้เมื่อครูเลือกถ่ายใหม่ */
  const forgetLastSheet = useCallback(() => {
    gate.current = GATE_START;
  }, []);

  return { message, captureNow, forgetLastSheet };
}
