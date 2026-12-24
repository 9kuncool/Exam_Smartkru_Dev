import { useCallback, useEffect, useRef, useState } from 'react';

import { scanSheet, type SheetPhoto, type SheetReading } from './scan-api';
import type { ScannedSheet } from './scan-order';
import type { Exam } from './types';

/** เก็บรูปที่ถ่ายไว้แล้วอ่านทีละแผ่นอยู่เบื้องหลัง ครูจึงถ่ายแผ่นต่อไปได้ทันที */
export function useScanQueue(exam: Exam | undefined) {
  const [sheets, setSheets] = useState<ScannedSheet[]>([]);
  const nextId = useRef(1);
  const isReading = useRef(false);

  const update = useCallback(
    (id: number, change: Partial<ScannedSheet>) =>
      setSheets((current) => current.map((s) => (s.id === id ? { ...s, ...change } : s))),
    []
  );

  useEffect(() => {
    const sheet = sheets.find((s) => s.status === 'reading');
    if (!exam || !sheet?.photo || isReading.current) return;
    isReading.current = true;
    scanSheet(sheet.photo, exam)
      .then(
        (reading): Partial<ScannedSheet> =>
          reading ? { status: 'done', reading, photo: null } : { status: 'not-found', photo: null },
        (): Partial<ScannedSheet> => ({ status: 'failed' })
      )
      .then((change) => {
        isReading.current = false;
        update(sheet.id, change);
      });
  }, [exam, sheets, update]);

  /** replaceId คือแผ่นที่ต้องถ่ายใหม่ รูปใหม่จะอยู่ลำดับเดิม ถ้ามี reading มาแล้วก็ไม่ต้องอ่านรูปอีก */
  const addPhoto = useCallback(
    (photo: SheetPhoto, replaceId: number | null, reading?: SheetReading) => {
      const id = nextId.current++;
      const sheet: ScannedSheet = reading
        ? { id, status: 'done', photo: null, reading }
        : { id, status: 'reading', photo, reading: null };
      setSheets((current) =>
        current.some((s) => s.id === replaceId)
          ? current.map((s) => (s.id === replaceId ? sheet : s))
          : [...current, sheet]
      );
    },
    []
  );

  const removeSheet = useCallback(
    (id: number) => setSheets((current) => current.filter((s) => s.id !== id)),
    []
  );
  const retrySheet = useCallback((id: number) => update(id, { status: 'reading' }), [update]);
  const saveReading = useCallback(
    (id: number, reading: SheetReading) => update(id, { reading }),
    [update]
  );

  return { sheets, addPhoto, removeSheet, retrySheet, saveReading };
}
