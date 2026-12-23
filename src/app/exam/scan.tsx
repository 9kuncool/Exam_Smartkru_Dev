import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useRef, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useExams } from '@/features/exam/exam-store';
import { scanSheet, type SheetReading } from '@/features/exam/scan-api';
import { ScanResult } from '@/features/exam/scan-result';
import { ExamColors } from '@/styles/exam/colors';
import { examScanStyles as styles } from '@/styles/exam/scan.styles';

export default function ExamScanScreen() {
  const { examId } = useLocalSearchParams<{ examId?: string }>();
  const { getExamById } = useExams();
  const exam = examId ? getExamById(examId) : undefined;
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const [isCameraReady, setIsCameraReady] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [message, setMessage] = useState('โปรดให้กระดาษอยู่ในกรอบ เห็นตารางครบทั้ง 4 มุม');
  const [reading, setReading] = useState<SheetReading | null>(null);

  if (!exam) {
    return (
      <SafeAreaView style={styles.permissionContainer} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.permissionCard}>
          <Text style={styles.permissionTitle}>ไม่พบข้อมูลข้อสอบ</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (reading) {
    return (
      <ScanResult
        exam={exam}
        reading={reading}
        onScanAgain={() => {
          setIsCameraReady(false);
          setReading(null);
        }}
        // TODO(API): เลือกนักเรียนแล้วบันทึกด้วย POST /exams/:id/scores
        onFinish={() => router.back()}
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
            onPress={() => router.back()}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}>
            <Text style={styles.secondaryButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleScan = async () => {
    setIsScanning(true);
    try {
      const photo = await camera.current?.takePictureAsync({ base64: true, quality: 0.7 });
      if (!photo?.base64) throw new Error('ถ่ายรูปไม่สำเร็จ กรุณาลองใหม่');
      const result = await scanSheet(photo.base64, exam);
      if (result) {
        setReading(result);
      } else {
        setMessage('ไม่พบกระดาษเต็มแผ่น กรุณาถ่ายใหม่ให้เห็นครบทั้ง 4 มุม');
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'สแกนไม่สำเร็จ กรุณาลองใหม่');
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <SafeAreaView style={styles.cameraScreen} edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
          <SymbolView
            name={{ ios: 'chevron.left', android: 'arrow_back', web: 'arrow_back' }}
            size={18}
            tintColor={ExamColors.white}
          />
          <Text style={styles.backButtonText}>ย้อนกลับ</Text>
        </Pressable>
      </View>

      <View style={styles.cameraStage}>
        <View style={styles.cameraFrame}>
          <CameraView
            ref={camera}
            style={styles.camera}
            facing="back"
            ratio="4:3"
            onCameraReady={() => setIsCameraReady(true)}
          />
          <View pointerEvents="none" style={styles.guideOverlay}>
            <View style={styles.paperGuideBox}>
              <View style={[styles.cornerMark, styles.cornerTopLeft]} />
              <View style={[styles.cornerMark, styles.cornerTopRight]} />
              <View style={[styles.cornerMark, styles.cornerBottomLeft]} />
              <View style={[styles.cornerMark, styles.cornerBottomRight]} />
            </View>
          </View>
        </View>
      </View>

      <View style={styles.bottomControls}>
        <View style={styles.hintPill}>
          <Text style={styles.hintText}>{isScanning ? 'กำลังอ่านคำตอบ...' : message}</Text>
        </View>

        <Pressable
          onPress={() => void handleScan()}
          disabled={!isCameraReady || isScanning}
          style={({ pressed }) => [
            styles.doneButton,
            (pressed || !isCameraReady || isScanning) && styles.pressed,
          ]}>
          {isScanning ? (
            <ActivityIndicator color={ExamColors.white} />
          ) : (
            <Text style={styles.doneButtonText}>สแกน</Text>
          )}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
