import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { MOCK_EXAMS } from '@/data_mock/exams.mock';
import type { Exam, ExamInput } from './types';

interface ExamContextValue {
  exams: Exam[];
  isLoading: boolean;
  error: string | null;
  refreshExams: (search?: string, year?: string) => Promise<void>;
  getExamById: (id: string) => Exam | undefined;
  createExam: (input: ExamInput) => Exam;
  updateExam: (id: string, input: ExamInput) => void;
  deleteExam: (id: string) => void;
}

const ExamContext = createContext<ExamContextValue | undefined>(undefined);

export function ExamProvider({ children }: { children: React.ReactNode }) {
  // TODO(API): เปลี่ยนค่าเริ่มต้นเป็น [] เมื่อดึงข้อมูลจาก examApi.fetchExams()
  const [exams, setExams] = useState<Exam[]>(MOCK_EXAMS);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshExams = useCallback(async (_search?: string, _year?: string) => {
    setIsLoading(true);
    setError(null);
    try {
      // TODO(API): const response = await examApi.fetchExams({ search: _search, year: _year });
      // setExams(response.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ไม่สามารถโหลดข้อมูลข้อสอบได้');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const value = useMemo<ExamContextValue>(
    () => ({
      exams,
      isLoading,
      error,
      refreshExams,
      getExamById: (id: string) => exams.find((item) => item.id === id),
      createExam: (input: ExamInput) => {
        // TODO(API): เรียก await examApi.createExam(input) แล้วนำข้อมูลที่ server ส่งกลับมาเก็บใน state
        const newExam: Exam = {
          id: `exam-${Date.now()}`,
          year: input.year.trim() || '2569',
          subjectCode: input.subjectCode.trim(),
          subjectName: input.subjectName.trim(),
          teacherName: input.teacherName.trim(),
          classroomLabels: input.classroomLabels,
          questionCount: input.questionCount,
          examDate: input.examDate.trim(),
          examTime: input.examTime.trim(),
          choiceFormat: input.choiceFormat,
          questions: input.questions,
        };
        setExams((prev) => [newExam, ...prev]);
        return newExam;
      },
      updateExam: (id: string, input: ExamInput) => {
        // TODO(API): เรียก await examApi.updateExam(id, input)
        setExams((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  year: input.year.trim() || item.year,
                  subjectCode: input.subjectCode.trim(),
                  subjectName: input.subjectName.trim(),
                  teacherName: input.teacherName.trim(),
                  classroomLabels: input.classroomLabels,
                  questionCount: input.questionCount,
                  examDate: input.examDate.trim(),
                  examTime: input.examTime.trim(),
                  choiceFormat: input.choiceFormat,
                  questions: input.questions,
                }
              : item
          )
        );
      },
      deleteExam: (id: string) => {
        // TODO(API): เรียก await examApi.deleteExam(id)
        setExams((prev) => prev.filter((item) => item.id !== id));
      },
    }),
    [error, exams, isLoading, refreshExams]
  );

  return <ExamContext.Provider value={value}>{children}</ExamContext.Provider>;
}

export function useExams() {
  const context = useContext(ExamContext);
  if (!context) {
    throw new Error('useExams must be used within an ExamProvider');
  }
  return context;
}
