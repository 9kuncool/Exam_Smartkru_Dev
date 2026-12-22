import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { MOCK_STUDENT_PROFILES_BY_ID } from '@/data_mock/teachers.mock';
import type { StudentInput, StudentRecord } from './types';

interface StudentContextValue {
  students: StudentRecord[];
  isLoading: boolean;
  error: string | null;
  refreshStudents: (search?: string) => Promise<void>;
  getStudentById: (id: string) => StudentRecord | undefined;
  createStudent: (input: StudentInput) => StudentRecord;
  updateStudent: (id: string, input: StudentInput) => void;
  deleteStudent: (id: string) => void;
}

function splitFullName(fullName: string): { firstName: string; lastName: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) {
    return { firstName: parts[0] ?? '', lastName: '' };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

// TODO(API): ลบข้อมูลจำลองนี้เมื่อเชื่อมต่อฐานข้อมูลจริงผ่าน studentApi.fetchStudents()
const INITIAL_STUDENTS: StudentRecord[] = Object.values(MOCK_STUDENT_PROFILES_BY_ID).map(
  (profile) => {
    const { firstName, lastName } = splitFullName(profile.fullName);
    return {
      id: profile.id,
      studentCode: profile.studentCode,
      firstName,
      lastName,
      grade: profile.grade,
      room: profile.room,
    };
  }
);

const StudentContext = createContext<StudentContextValue | undefined>(undefined);

export function StudentProvider({ children }: { children: React.ReactNode }) {
  // TODO(API): เปลี่ยนค่าเริ่มต้นเป็น [] เมื่อดึงข้อมูลจาก studentApi.fetchStudents()
  const [students, setStudents] = useState<StudentRecord[]>(INITIAL_STUDENTS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshStudents = useCallback(async (_search?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // TODO(API): const response = await studentApi.fetchStudents({ search: _search });
      // setStudents(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลนักเรียนได้');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<StudentContextValue>(
    () => ({
      students,
      isLoading,
      error,
      refreshStudents,
      getStudentById: (id: string) => students.find((item) => item.id === id),
      createStudent: (input: StudentInput) => {
        // TODO(API): เรียก await studentApi.createStudent(input)
        const newStudent: StudentRecord = {
          id: `stu-${Date.now()}`,
          studentCode: input.studentCode.trim(),
          firstName: input.firstName.trim(),
          lastName: input.lastName.trim(),
          grade: input.grade?.trim(),
          room: input.room?.trim(),
        };
        setStudents((prev) => [newStudent, ...prev]);
        return newStudent;
      },
      updateStudent: (id: string, input: StudentInput) => {
        // TODO(API): เรียก await studentApi.updateStudent(id, input)
        setStudents((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  studentCode: input.studentCode.trim(),
                  firstName: input.firstName.trim(),
                  lastName: input.lastName.trim(),
                  grade: input.grade?.trim() ?? item.grade,
                  room: input.room?.trim() ?? item.room,
                }
              : item
          )
        );
      },
      deleteStudent: (id: string) => {
        // TODO(API): เรียก await studentApi.deleteStudent(id)
        setStudents((prev) => prev.filter((item) => item.id !== id));
      },
    }),
    [error, isLoading, refreshStudents, students]
  );

  return <StudentContext.Provider value={value}>{children}</StudentContext.Provider>;
}

export function useStudents() {
  const context = useContext(StudentContext);
  if (!context) {
    throw new Error('useStudents must be used within a StudentProvider');
  }
  return context;
}
