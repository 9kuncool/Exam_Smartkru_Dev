import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Alert, Pressable, Text, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useClassrooms } from '@/features/classroom/classroom-store';
import { useExams } from '@/features/exam/exam-store';
import { ScanList } from '@/features/exam/scan-list';
import type { SheetPhoto, SheetReading } from '@/features/exam/scan-api';
import { describeSheet, matchInOrder } from '@/features/exam/scan-order';
import { ScanResult } from '@/features/exam/scan-result';
import { SheetOutline } from '@/features/exam/sheet-outline';
import { useAutoCapture } from '@/features/exam/use-auto-capture';
import { useScanQueue } from '@/features/exam/use-scan-queue';
import { ExamColors } from '@/styles/exam/colors';
import { examScanStyles as styles } from '@/styles/exam/scan.styles';

const CAPTURED_FLASH_MS = 700;
/** ด้านยาวของรูป ใหญ่พอให้อ่านได้ชัด และเล็กพอให้ส่งได้เร็ว */
const PHOTO_SIDE = { min: 1280, max: 2600 };

/** เลือกขนาดรูป 4:3 ที่เล็กที่สุดที่ยังอ่านได้ชัด undefined คือใช้ค่าปกติของกล้อง */
async function choosePictureSize(camera: CameraView | null): Promise<string | undefined> {
  const sizes = (await camera?.getAvailablePictureSizesAsync().catch(() => [])) ?? [];
  return sizes
    .map((name) => ({ name, sides: name.split('x').map(Number).sort((a, b) => b - a) }))
    .filter(
      ({ sides: [long, short] }) =>
        long >= PHOTO_SIDE.min && long <= PHOTO_SIDE.max && Math.abs(long / short - 4 / 3) < 0.02
    )
    .sort((a, b) => a.sides[0] - b.sides[0])[0]?.name;
}

/** กลับหน้าก่อน หรือไปหน้าแรกเมื่อไม่มีหน้าก่อน เช่น หลังโหลดแอปใหม่ในหน้านี้ */
function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}

export default function ExamScanScreen() {
  const { examId } = useLocalSearchParams<{ examId?: string }>();
  const { getExamById } = useExams();
  const exam = examId ? getExamById(examId) : undefined;
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [pictureSize, setPictureSize] = useState<string>();
  const [view, setView] = useState<'camera' | 'list'>('camera');
  const [openSheetId, setOpenSheetId] = useState<number | null>(null);
  const [retakeId, setRetakeId] = useState<number | null>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);

  const { classrooms } = useClassrooms();
  const { sheets, addPhoto, removeSheet, retrySheet, saveReading } = useScanQueue(exam);
  const students = useMemo(
    () =>
      (exam?.classroomLabels ?? []).flatMap(
        (label) => classrooms.find((c) => `${c.grade}/${c.room}` === label)?.students ?? []
      ),
    [classrooms, exam]
  );
  const rows = useMemo(() => matchInOrder(students, sheets), [students, sheets]);

  const showCamera = () => {
    setIsCameraReady(false);
    setView('camera');
  };

  const handleCapture = useCallback(
    (photo: SheetPhoto, reading?: SheetReading) => {
      addPhoto(photo, retakeId, reading);
      Vibration.vibrate(80);
      setIsFlashing(true);
      setTimeout(() => setIsFlashing(false), CAPTURED_FLASH_MS);
      if (retakeId !== null) {
        setRetakeId(null);
        setView('list');
      }
    },
    [addPhoto, retakeId]
  );
  const { message, corners, captureNow, forgetLastSheet } = useAutoCapture(
    camera,
    isCameraReady && view === 'camera',
    exam,
    handleCapture
  );

  const allowLeaving = usePreventRemove(sheets.length > 0 && !isLeaving, ({ repeat }) => {
    Alert.alert('ออกจากหน้าสแกน?', `ผลของกระดาษ ${sheets.length} แผ่นจะหายไป`, [
      { text: 'อยู่ต่อ', style: 'cancel' },
      {
        text: 'ออก',
        style: 'destructive',
        onPress: () => {
          setIsLeaving(true);
          repeat();
        },
      },
    ]);
  });

  const finish = () => {
    setIsLeaving(true);
    allowLeaving();
    goBack();
  };

  const retake = (sheetId: number) => {
    forgetLastSheet();
    setOpenSheetId(null);
    setRetakeId(sheetId);
    showCamera();
  };

  if (!exam) {
    return (
      <SafeAreaView style={styles.permissionContainer} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>ไม่พบข้อมูลข้อสอบ</Text>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const openRow = rows.find((row) => row.sheet !== null && row.sheet.id === openSheetId);
  if (openRow?.sheet?.reading) {
    const { id, reading } = openRow.sheet;
    return (
      <ScanResult
        key={id}
        exam={exam}
        reading={reading}
        title={`เลขที่ ${openRow.number} ${openRow.student?.fullName ?? ''}`}
        onScanAgain={() => retake(id)}
        onSave={(edited) => {
          saveReading(id, edited);
          setOpenSheetId(null);
        }}
      />
    );
  }

  if (view === 'list') {
    return (
      <ScanList
        exam={exam}
        rows={rows}
        onOpen={(row) => setOpenSheetId(row.sheet?.id ?? null)}
        onRetake={(sheet) => retake(sheet.id)}
        onRetry={(sheet) => retrySheet(sheet.id)}
        onRemove={(sheet) => removeSheet(sheet.id)}
        onContinue={showCamera}
        // TODO(API): บันทึกคะแนนของทุกคนด้วย POST /exams/:id/scores
        onFinish={() => {
          if (sheets.length === 0) return finish();
          Alert.alert('จบการสแกน?', 'แอปยังไม่ได้เชื่อมต่อกับระบบบันทึกคะแนน ผลการสแกนจะหายไป', [
            { text: 'อยู่ต่อ', style: 'cancel' },
            { text: 'จบ', style: 'destructive', onPress: finish },
          ]);
        }}
      />
    );
  }

  // กำลังตรวจสอบสิทธิ์การใช้งานกล้อง
  if (!permission) {
    return <SafeAreaView style={styles.safeArea} />;
  }

  // ยังไม่ได้รับสิทธิ์กล้อง
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permissionContainer} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.permissionCard}>
          <SymbolView
            name={{ ios: 'camera', android: 'photo_camera', web: 'photo_camera' }}
            size={40}
            tintColor={ExamColors.surface}
          />
          <Text style={styles.permissionTitle}>ต้องการสิทธิ์ใช้งานกล้อง</Text>
          <Text style={styles.permissionMessage}>
            กรุณาอนุญาตให้แอปเข้าถึงกล้องเพื่อเปิดหน้าสแกนตรวจข้อสอบ
          </Text>
          <Pressable
            onPress={() => void requestPermission()}
            style={({ pressed }) => [styles.permissionButton, pressed && styles.pressed]}>
            <Text style={styles.permissionButtonText}>อนุญาตใช้งานกล้อง</Text>
          </Pressable>
          <Pressable
            onPress={goBack}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const nextRow =
    rows.find((row) => row.sheet !== null && row.sheet.id === retakeId) ??
    rows.find((row) => !row.sheet);
  const latestRow = rows
    .filter((row) => row.sheet !== null)
    .sort((a, b) => (b.sheet?.id ?? 0) - (a.sheet?.id ?? 0))[0];
  const readCount = sheets.filter((sheet) => sheet.status === 'done').length;
  const problemCount = sheets.filter((s) => s.status === 'not-found' || s.status === 'failed').length;

  return (
    <SafeAreaView style={styles.cameraScreen} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={goBack}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ExamColors.white}
          />
          <Text style={styles.backButtonText}>ย้อนกลับ</Text>
        </Pressable>
        <Text style={styles.countText}>
          ถ่าย {sheets.length} • อ่านแล้ว {readCount}
          {problemCount > 0 ? ` • มีปัญหา ${problemCount}` : ''}
        </Text>
      </View>

      <View style={styles.cameraStage}>
        <View style={styles.cameraFrame}>
          <CameraView
            ref={camera}
            style={styles.camera}
            facing="back"
            ratio="4:3"
            animateShutter={false}
            pictureSize={pictureSize}
            onCameraReady={() =>
              void choosePictureSize(camera.current).then((size) => {
                setPictureSize(size);
                setIsCameraReady(true);
              })
            }
          />
          <View pointerEvents="none" style={styles.guideOverlay}>
            <View style={[styles.paperGuideBox, isFlashing && styles.paperGuideBoxCaptured]}>
              <View style={[styles.cornerMark, styles.cornerTopLeft]} />
              <View style={[styles.cornerMark, styles.cornerTopRight]} />
              <View style={[styles.cornerMark, styles.cornerBottomLeft]} />
              <View style={[styles.cornerMark, styles.cornerBottomRight]} />
            </View>
          </View>
          <SheetOutline corners={corners} />
          {latestRow?.sheet && (
            <View pointerEvents="none" style={styles.scoreBadge}>
              <Text style={styles.countText}>เลขที่ {latestRow.number}</Text>
              <Text style={styles.scoreBadgeText}>{describeSheet(exam, latestRow.sheet)}</Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.bottomControls}>
        <Text style={styles.nextText}>
          {retakeId === null ? 'แผ่นถัดไป' : 'ถ่ายใหม่'}: เลขที่ {nextRow?.number ?? rows.length + 1}{' '}
          {nextRow?.student?.fullName ?? ''}
        </Text>
        <View style={styles.hintPill}>
          <Text style={styles.hintText}>{message}</Text>
        </View>

        <View style={styles.cameraButtons}>
          <Pressable
            onPress={captureNow}
            disabled={!isCameraReady}
            style={({ pressed }) => [
              styles.captureButton,
              (pressed || !isCameraReady) && styles.pressed,
            ]}>
            <Text style={styles.doneButtonText}>ถ่ายเอง</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setRetakeId(null);
              setView('list');
            }}
            style={({ pressed }) => [styles.listButton, pressed && styles.pressed]}>
            <Text style={styles.doneButtonText}>ดูผล ({sheets.length})</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
