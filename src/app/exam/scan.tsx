import { CameraView, useCameraPermissions } from 'expo-camera';
import { router, useLocalSearchParams } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ExamColors } from '@/styles/exam/colors';
import { examScanStyles as styles } from '@/styles/exam/scan.styles';

export default function ExamScanScreen() {
  const { examId } = useLocalSearchParams<{ examId?: string }>();
  const [permission, requestPermission] = useCameraPermissions();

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

  // TODO(API): เพิ่มการถ่ายภาพ / ตรวจจับกระดาษคำตอบ (OMR) และส่งคะแนนผูกกับ examId ภายหลัง
  void examId;

  const handleFinish = () => {
    // TODO(API): เมื่อตรวจเสร็จและบันทึกคะแนนแล้ว สามารถนำทางไปหน้า /exam/scores/[id]
    router.back();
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
          <CameraView style={styles.camera} facing="back" ratio="4:3" />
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
          <Text style={styles.hintText}>โปรดให้กระดาษอยู่ในกรอบ</Text>
        </View>

        <Pressable
          onPress={handleFinish}
          style={({ pressed }) => [styles.doneButton, pressed && styles.pressed]}>
          <Text style={styles.doneButtonText}>เสร็จสิ้น</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
