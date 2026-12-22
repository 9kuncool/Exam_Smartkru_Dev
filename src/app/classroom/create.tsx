import { router } from 'expo-router';

import { MOCK_CREATE_CLASSROOM_INITIAL } from '@/data_mock/classrooms.mock';
import { ClassroomForm } from '@/features/classroom/classroom-form';
import { useClassrooms } from '@/features/classroom/classroom-store';
import type { ClassroomInput } from '@/features/classroom/types';

export default function CreateClassroomScreen() {
  const { createClassroom } = useClassrooms();

  const handleCreate = (values: ClassroomInput) => {
    // TODO(API): เปลี่ยนเป็น async แล้วเรียก await classroomApi.createClassroom(values)
    // พร้อมจัดการ loading/error ก่อน redirect ไปหน้ารายละเอียดห้องเรียน
    const created = createClassroom(values);
    router.replace({ pathname: '/classroom/[id]', params: { id: created.id } });
  };

  return (
    <ClassroomForm
      mode="create"
      initialValues={{
        ...MOCK_CREATE_CLASSROOM_INITIAL,
        students: MOCK_CREATE_CLASSROOM_INITIAL.students.map((s) => ({ ...s })),
      }}
      onSubmit={handleCreate}
    />
  );
}
