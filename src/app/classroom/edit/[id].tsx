import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ClassroomForm } from '@/features/classroom/classroom-form';
import { useClassrooms } from '@/features/classroom/classroom-store';
import type { ClassroomInput } from '@/features/classroom/types';
import { classroomDetailStyles as styles } from '@/styles/classroom/detail.styles';

export default function EditClassroomScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getClassroomById, updateClassroom } = useClassrooms();

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลห้องเรียนจาก classroomApi.fetchClassroomById(id)
  const classroom = id ? getClassroomById(id) : undefined;

  if (!classroom) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลห้องเรียน</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleUpdate = (values: ClassroomInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก await classroomApi.updateClassroom(classroom.id, values)
    updateClassroom(classroom.id, values);
    router.back();
  };

  return (
    <ClassroomForm
      mode="edit"
      initialValues={{
        advisorName: classroom.advisorName,
        grade: classroom.grade,
        room: classroom.room,
        students: classroom.students,
      }}
      onSubmit={handleUpdate}
    />
  );
}
