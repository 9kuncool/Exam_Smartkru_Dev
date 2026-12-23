import { router } from 'expo-router';

import { StudentForm } from '@/features/student/student-form';
import { useStudents } from '@/features/student/student-store';
import type { StudentInput } from '@/features/student/types';

export default function CreateStudentScreen() {
  const { createStudent } = useStudents();

  const handleCreate = (values: StudentInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก await studentApi.createStudent(values)
    const created = createStudent(values);
    router.replace({ pathname: '/student/[id]', params: { id: created.id } });
  };

  return (
    <StudentForm
      mode="create"
      initialValues={{
        firstName: '',
        lastName: '',
        studentCode: '',
      }}
      onSubmit={handleCreate}
    />
  );
}
