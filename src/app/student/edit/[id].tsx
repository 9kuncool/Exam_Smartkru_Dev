import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { StudentForm } from '@/features/student/student-form';
import { useStudents } from '@/features/student/student-store';
import type { StudentInput } from '@/features/student/types';
import { studentDetailStyles as styles } from '@/styles/student/detail.styles';

export default function EditStudentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getStudentById, updateStudent } = useStudents();

  // TODO(API): เมื่อเชื่อมต่อ API จริง ให้ดึงข้อมูลนักเรียนจาก studentApi.fetchStudentById(id)
  const student = id ? getStudentById(id) : undefined;

  if (!student) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.notFoundContainer}>
          <Text style={styles.notFoundText}>ไม่พบข้อมูลนักเรียน</Text>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}>
            <Text style={styles.actionButtonText}>ย้อนกลับ</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const handleUpdate = (values: StudentInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก await studentApi.updateStudent(student.id, values)
    updateStudent(student.id, values);
    router.back();
  };

  return (
    <StudentForm
      mode="edit"
      initialValues={{
        firstName: student.firstName,
        lastName: student.lastName,
        studentCode: student.studentCode,
        grade: student.grade,
        room: student.room,
      }}
      onSubmit={handleUpdate}
    />
  );
}
