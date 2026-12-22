import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import type { Classroom, ClassroomInput } from './types';

interface ClassroomContextValue {
  classrooms: Classroom[];
  isLoading: boolean;
  error: string | null;
  refreshClassrooms: (search?: string) => Promise<void>;
  getClassroomById: (id: string) => Classroom | undefined;
  createClassroom: (input: ClassroomInput) => Classroom;
  updateClassroom: (id: string, input: ClassroomInput) => void;
  deleteClassroom: (id: string) => void;
}

const INITIAL_CLASSROOMS: Classroom[] = [
  {
    id: 'class-4-2',
    grade: '4',
    room: '2',
    advisorName: 'สมหมาย ยินดี',
    students: [
      {
        id: 'stu-1',
        studentCode: '20202448',
        fullName: 'โพก้า ซัง',
      },
      {
        id: 'stu-2',
        studentCode: '20202449',
        fullName: 'ณัฐธิดา ใจดี',
      },
      {
        id: 'stu-3',
        studentCode: '20202450',
        fullName: 'ธนากร ศรีสุข',
      },
    ],
  },
  {
    id: 'class-5-1',
    grade: '5',
    room: '1',
    advisorName: 'วิภาดา รักษ์เรียน',
    students: [
      {
        id: 'stu-4',
        studentCode: '20203101',
        fullName: 'กิตติพงศ์ วัฒนา',
      },
      {
        id: 'stu-5',
        studentCode: '20203102',
        fullName: 'ปิยะนุช แก้วใส',
      },
    ],
  },
  {
    id: 'class-6-3',
    grade: '6',
    room: '3',
    advisorName: 'ประเสริฐ มั่นคง',
    students: [
      {
        id: 'stu-6',
        studentCode: '20204215',
        fullName: 'ศุภชัย พงษ์พานิช',
      },
    ],
  },
];

const ClassroomContext = createContext<ClassroomContextValue | undefined>(undefined);

export function ClassroomProvider({ children }: { children: React.ReactNode }) {
  // TODO(API): เปลี่ยนค่าเริ่มต้นเป็น [] เมื่อดึงข้อมูลจาก classroomApi.fetchClassrooms()
  const [classrooms, setClassrooms] = useState<Classroom[]>(INITIAL_CLASSROOMS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshClassrooms = useCallback(async (_search?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // TODO(API): const response = await classroomApi.fetchClassrooms({ search: _search });
      // setClassrooms(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลห้องเรียนได้');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<ClassroomContextValue>(
    () => ({
      classrooms,
      isLoading,
      error,
      refreshClassrooms,
      getClassroomById: (id: string) => classrooms.find((item) => item.id === id),
      createClassroom: (input: ClassroomInput) => {
        // TODO(API): เรียก await classroomApi.createClassroom(input) แล้วนำข้อมูลที่ server ส่งกลับมาเก็บใน state
        const newClassroom: Classroom = {
          id: `class-${Date.now()}`,
          grade: input.grade.trim(),
          room: input.room.trim(),
          advisorName: input.advisorName.trim(),
          students: input.students,
        };
        setClassrooms((prev) => [newClassroom, ...prev]);
        return newClassroom;
      },
      updateClassroom: (id: string, input: ClassroomInput) => {
        // TODO(API): เรียก await classroomApi.updateClassroom(id, input)
        setClassrooms((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  grade: input.grade.trim(),
                  room: input.room.trim(),
                  advisorName: input.advisorName.trim(),
                  students: input.students,
                }
              : item
          )
        );
      },
      deleteClassroom: (id: string) => {
        // TODO(API): เรียก await classroomApi.deleteClassroom(id)
        setClassrooms((prev) => prev.filter((item) => item.id !== id));
      },
    }),
    [classrooms, error, isLoading, refreshClassrooms]
  );

  return <ClassroomContext.Provider value={value}>{children}</ClassroomContext.Provider>;
}

export function useClassrooms() {
  const context = useContext(ClassroomContext);
  if (!context) {
    throw new Error('useClassrooms must be used within a ClassroomProvider');
  }
  return context;
}
