import type { CameraView } from 'expo-camera';
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

import { afterCapture, GATE_START, nextGate, type GateState, type GateStatus } from './capture-gate';
import {
  checkSheet,
  turnToPreview,
  type SheetCheck,
  type SheetPhoto,
  type SheetReading,
} from './scan-api';
import type { Exam } from './types';

const PAUSE_AFTER_ERROR_MS = 2000;
/** ส่งรูปถัดไปได้เลยโดยไม่ต้องรอผลของรูปก่อน แผ่นหนึ่งต้องใช้ 2 รูป จึงเร็วขึ้นเกือบเท่าตัว */
const MAX_CHECKS = 2;
/** ไม่พบกระดาษติดกันกี่รูป จึงแนะนำเรื่องแสงสะท้อน */
const GLARE_HINT_AFTER = 4;

const MESSAGES: Record<GateStatus, string> = {
  searching: 'วางกระดาษให้เห็นตารางครบทั้ง 4 มุม',
  'hold-still': 'พบกระดาษแล้ว ถือนิ่ง ๆ',
  capture: 'ถ่ายแล้ว เปลี่ยนแผ่นถัดไปได้เลย',
  'change-sheet': 'ถ่ายแล้ว เปลี่ยนแผ่นถัดไปได้เลย',
  'same-answers': 'คำตอบเหมือนแผ่นที่แล้ว ถ้าเป็นของคนถัดไป กด “ถ่ายเอง”',
};
const GLARE_HINT = 'ยังไม่พบตาราง ลองขยับหลบแสงสะท้อน และให้เห็นครบ 4 มุม';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** ถ่ายรูปซ้ำ ๆ แบบเงียบ แล้วส่งรูปที่เห็นกระดาษเต็มแผ่นและนิ่งให้ onCapture */
export function useAutoCapture(
  camera: RefObject<CameraView | null>,
  isActive: boolean,
  exam: Exam | undefined,
  onCapture: (photo: SheetPhoto, reading?: SheetReading) => void
) {
  const [message, setMessage] = useState(MESSAGES.searching);
  const [corners, setCorners] = useState<SheetCheck['corners']>();
  const gate = useRef<GateState>(GATE_START);
  const isForced = useRef(false);
  const interrupt = useRef<(() => void) | null>(null);
  const latest = useRef({ exam, onCapture });
  useEffect(() => {
    latest.current = { exam, onCapture };
  }, [exam, onCapture]);

  useEffect(() => {
    if (!isActive) return;
    let isStopped = false;
    let isPaused = false;
    /** เพิ่มขึ้นเมื่อผลของรูปที่ส่งไปแล้วใช้ไม่ได้อีก เช่น หลังเก็บแผ่นไปแล้ว */
    let round = 0;
    const checks = new Set<Promise<void>>();
    let lastCheck = Promise.resolve();

    /** จบทันทีเมื่อครูกด "ถ่ายเอง" จะได้ไม่ต้องรอรูปเก่าที่กำลังส่งอยู่ */
    const buttonPress = () =>
      new Promise<void>((resolve) => {
        interrupt.current = resolve;
      });

    const pauseWith = (text: string) => {
      isPaused = true;
      round++;
      setMessage(text);
    };
    const fail = (error: unknown) => {
      if (isStopped) return;
      setCorners(undefined);
      pauseWith(error instanceof Error ? error.message : 'สแกนไม่สำเร็จ กรุณาลองใหม่');
    };

    const takePhoto = async (): Promise<SheetPhoto> => {
      const start = Date.now();
      const picture = await camera.current?.takePictureAsync({
        base64: true,
        exif: true,
        quality: 0.6,
        shutterSound: false,
      });
      if (!picture?.base64) throw new Error('ถ่ายรูปไม่สำเร็จ กรุณาลองใหม่');
      if (__DEV__) {
        console.log(`scan: camera ${Date.now() - start} ms, ${picture.width}x${picture.height}`);
      }
      return { image: picture.base64, turn: turnToPreview(picture) };
    };

    const handleCheck = (check: SheetCheck, photo: SheetPhoto, forced: boolean) => {
      setCorners(check.corners);
      const [next, status] = nextGate(gate.current, check);
      gate.current = next;
      if (status === 'capture' || (forced && check.found)) {
        gate.current = afterCapture(check);
        round++;
        latest.current.onCapture(photo, check.reading);
        setMessage(MESSAGES.capture);
      } else if (forced) {
        pauseWith('อ่านตารางในรูปไม่ได้ ให้เห็นครบ 4 มุม แล้วถ่ายใหม่');
      } else {
        const isStuck = status === 'searching' && next.misses >= GLARE_HINT_AFTER;
        setMessage(isStuck ? GLARE_HINT : MESSAGES[status]);
      }
    };

    const sendPhoto = (photo: SheetPhoto, forced: boolean) => {
      const sentIn = round;
      /** ตั้งแต่ครูกด "ถ่ายเอง" ผลของรูปก่อนหน้าใช้ไม่ได้แล้ว ไม่อย่างนั้นแผ่นเดียวจะถูกเก็บ 2 ครั้ง */
      const isCurrent = () => sentIn === round && !isForced.current;
      const start = Date.now();
      const before = lastCheck;
      const checking = checkSheet(photo, latest.current.exam, gate.current.captured);
      const check = (async () => {
        try {
          const result = await checking;
          if (__DEV__) {
            const size = Math.round(photo.image.length / 1000);
            console.log(
              `scan: check ${Date.now() - start} ms (scanner ${result.ms} ms), ${size} KB, ${result.sheet ?? 'no sheet'}`
            );
          }
          await before; // ดูผลตามลำดับที่ถ่าย
          if (!isStopped && isCurrent()) handleCheck(result, photo, forced);
        } catch (error) {
          if (isCurrent()) fail(error);
        }
      })();
      checks.add(check);
      void check.finally(() => checks.delete(check));
      lastCheck = check;
    };

    const run = async () => {
      while (!isStopped) {
        if (isPaused) {
          await Promise.race([wait(PAUSE_AFTER_ERROR_MS), buttonPress()]);
          isPaused = false;
        } else if (checks.size >= MAX_CHECKS && !isForced.current) {
          await Promise.race([...checks, buttonPress()]);
        } else {
          const forced = isForced.current;
          isForced.current = false;
          if (forced) round++;
          try {
            const photo = await takePhoto();
            if (!isStopped && (forced || !isPaused)) sendPhoto(photo, forced);
          } catch (error) {
            fail(error);
          }
        }
      }
    };
    void run();
    return () => {
      isStopped = true;
      isForced.current = false;
      setCorners(undefined);
      setMessage(MESSAGES.searching);
    };
  }, [camera, isActive]);

  /** ปุ่มสำรอง ถ่ายทันที ไม่ต้องรอให้นิ่ง และถ่ายแผ่นเดิมซ้ำได้ */
  const captureNow = useCallback(() => {
    isForced.current = true;
    setMessage('กำลังถ่าย...');
    interrupt.current?.();
  }, []);

  /** ให้ถ่ายแผ่นที่เพิ่งเก็บไปซ้ำได้ ใช้เมื่อครูเลือกถ่ายใหม่ */
  const forgetLastSheet = useCallback(() => {
    gate.current = GATE_START;
  }, []);

  return { message, corners, captureNow, forgetLastSheet };
}
