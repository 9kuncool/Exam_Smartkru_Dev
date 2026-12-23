import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';

export interface ExamQuestion {
  number: number;
  correctChoice: string;
  score: number;
}

export const classrooms = pgTable(
  'classrooms',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    grade: text('grade').notNull(),
    room: text('room').notNull(),
    advisorName: text('advisor_name').notNull(),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (table) => [unique().on(table.grade, table.room)],
);

export const students = pgTable('students', {
  id: uuid('id').primaryKey().defaultRandom(),
  studentCode: text('student_code').notNull().unique(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  // A student can exist without a classroom
  classroomId: uuid('classroom_id').references(() => classrooms.id, {
    onDelete: 'set null',
  }),
});

export const exams = pgTable('exams', {
  id: uuid('id').primaryKey().defaultRandom(),
  year: text('year').notNull(),
  subjectCode: text('subject_code').notNull(),
  subjectName: text('subject_name').notNull(),
  teacherName: text('teacher_name').notNull(),
  classroomLabels: text('classroom_labels').array().notNull(), // e.g. ["4/2", "5/1"]
  questionCount: integer('question_count').notNull(),
  // The app sends dates as Thai text, e.g. "15/05/2569" and "09:00 - 10:00"
  examDate: text('exam_date').notNull(),
  examTime: text('exam_time').notNull(),
  choiceFormat: text('choice_format').notNull(),
  // Questions are always read and saved together with the exam
  questions: jsonb('questions').$type<ExamQuestion[]>().notNull(),
  createdAt: timestamp('created_at').notNull().defaultNow(),
});

// We save only the answers. The score is calculated when reading,
// so it stays correct if the teacher fixes the answer key later.
export const examResults = pgTable(
  'exam_results',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    examId: uuid('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .notNull()
      .references(() => students.id, { onDelete: 'cascade' }),
    answers: text('answers').array().notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  // One student has one result per exam (prevents scanning twice)
  (table) => [unique().on(table.examId, table.studentId)],
);
