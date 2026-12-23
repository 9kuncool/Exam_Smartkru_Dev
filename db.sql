-- ============================================================================
-- Exam SmartKru Database Schema & Seed Data (MySQL 8.0+ / MariaDB 10.6+)
-- สร้างจากข้อมูลจำลองและโครงสร้าง Type ที่แสดงในแอป:
--   - src/constants/classrooms.ts
--   - src/constants/subjects.ts
--   - src/data_mock/teachers.mock.ts
--   - src/data_mock/classrooms.mock.ts
--   - src/data_mock/students.mock.ts
--   - src/data_mock/exams.mock.ts
--   - src/data_mock/exam-scores.mock.ts
--
-- หมายเหตุวันที่:
--   ในแอปแสดงปี พ.ศ. (เช่น 2569, 2568, 2567)
--   ในฐานข้อมูลแปลงเป็น ค.ศ. (2026, 2025, 2024) เพื่อใช้ชนิดข้อมูล DATE / DATETIME มาตรฐาน
-- ============================================================================

SET NAMES utf8mb4;
SET CHARACTER SET utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------------------------------------------------------
-- Drop tables (เรียงตามความสัมพันธ์จากตารางลูกไปตารางแม่)
-- ----------------------------------------------------------------------------
DROP TABLE IF EXISTS exam_student_answers;
DROP TABLE IF EXISTS exam_scores;
DROP TABLE IF EXISTS exam_questions;
DROP TABLE IF EXISTS exam_classrooms;
DROP TABLE IF EXISTS exams;
DROP TABLE IF EXISTS classroom_students;
DROP TABLE IF EXISTS students;
DROP TABLE IF EXISTS classrooms;
DROP TABLE IF EXISTS subjects;
DROP TABLE IF EXISTS teachers;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. ตารางครูผู้สอน / ครูที่ปรึกษา (teachers)
-- ============================================================================
CREATE TABLE teachers (
  id          VARCHAR(64)  NOT NULL,
  full_name   VARCHAR(150) NOT NULL,
  department  VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_teachers_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. ตารางรายวิชา (subjects)
-- ============================================================================
CREATE TABLE subjects (
  id          VARCHAR(64)  NOT NULL,
  code        VARCHAR(20)  NOT NULL,
  name        VARCHAR(150) NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_subjects_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. ตารางห้องเรียน (classrooms)
-- ============================================================================
CREATE TABLE classrooms (
  id                  VARCHAR(64) NOT NULL,
  grade               VARCHAR(10) NOT NULL COMMENT 'ระดับชั้น เช่น 1-6',
  room                VARCHAR(10) NOT NULL COMMENT 'เลขห้อง เช่น 1, 2, 3',
  label               VARCHAR(20) NOT NULL COMMENT 'รูปแบบ n/m เช่น 4/2, 5/1',
  advisor_teacher_id  VARCHAR(64) NULL COMMENT 'รหัสครูที่ปรึกษา',
  created_at          DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at          DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_classrooms_label (label),
  UNIQUE KEY uq_classrooms_grade_room (grade, room),
  KEY idx_classrooms_advisor (advisor_teacher_id),
  CONSTRAINT fk_classrooms_advisor
    FOREIGN KEY (advisor_teacher_id) REFERENCES teachers (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. ตารางนักเรียน (students)
-- ============================================================================
CREATE TABLE students (
  id             VARCHAR(64)  NOT NULL,
  student_code   VARCHAR(30)  NOT NULL,
  first_name     VARCHAR(100) NOT NULL COMMENT 'ชื่อตาม StudentRecord (แยกจาก fullName)',
  last_name      VARCHAR(100) NOT NULL COMMENT 'นามสกุลตาม StudentRecord',
  full_name      VARCHAR(200) NOT NULL COMMENT 'ชื่อ-นามสกุลเต็มตามที่แสดงในแอป',
  classroom_id   VARCHAR(64)  NULL,
  grade          VARCHAR(10)  NULL,
  room           VARCHAR(10)  NULL,
  seat_number    INT          NULL,
  phone          VARCHAR(30)  NULL,
  guardian_name  VARCHAR(150) NULL,
  status         ENUM('กำลังศึกษา', 'พักการเรียน', 'สำเร็จการศึกษา')
                 NOT NULL DEFAULT 'กำลังศึกษา',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_students_code (student_code),
  KEY idx_students_classroom (classroom_id),
  KEY idx_students_status (status),
  CONSTRAINT fk_students_classroom
    FOREIGN KEY (classroom_id) REFERENCES classrooms (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. ตารางเชื่อมห้องเรียน-นักเรียน (classroom_students)
-- ============================================================================
CREATE TABLE classroom_students (
  classroom_id  VARCHAR(64) NOT NULL,
  student_id    VARCHAR(64) NOT NULL,
  seat_number   INT         NULL,
  enrolled_at   DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (classroom_id, student_id),
  KEY idx_cs_student (student_id),
  CONSTRAINT fk_cs_classroom
    FOREIGN KEY (classroom_id) REFERENCES classrooms (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cs_student
    FOREIGN KEY (student_id) REFERENCES students (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. ตารางชุดข้อสอบ (exams)
-- ============================================================================
CREATE TABLE exams (
  id              VARCHAR(64)   NOT NULL,
  academic_year   VARCHAR(10)   NOT NULL COMMENT 'ปีการศึกษา พ.ศ. เช่น 2569',
  subject_id      VARCHAR(64)   NOT NULL,
  subject_code    VARCHAR(20)   NOT NULL,
  subject_name    VARCHAR(150)  NOT NULL,
  teacher_id      VARCHAR(64)   NULL,
  teacher_name    VARCHAR(150)  NOT NULL,
  question_count  INT           NOT NULL,
  total_score     DECIMAL(6,2)  NOT NULL DEFAULT 0.00,
  exam_date       DATE          NOT NULL COMMENT 'วันที่สอบ (ค.ศ.)',
  exam_start_time TIME          NOT NULL,
  exam_end_time   TIME          NOT NULL,
  choice_format   ENUM('ก ข ค', 'ก ข ค ง', 'ก ข ค ง จ', 'A B C D') NOT NULL,
  created_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_exams_year (academic_year),
  KEY idx_exams_subject (subject_id),
  KEY idx_exams_teacher (teacher_id),
  KEY idx_exams_date (exam_date),
  CONSTRAINT fk_exams_subject
    FOREIGN KEY (subject_id) REFERENCES subjects (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,
  CONSTRAINT fk_exams_teacher
    FOREIGN KEY (teacher_id) REFERENCES teachers (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. ตารางเชื่อมชุดข้อสอบ-ห้องเรียนที่เข้าสอบ (exam_classrooms)
-- ============================================================================
CREATE TABLE exam_classrooms (
  exam_id          VARCHAR(64) NOT NULL,
  classroom_id     VARCHAR(64) NOT NULL,
  classroom_label  VARCHAR(20) NOT NULL,
  PRIMARY KEY (exam_id, classroom_id),
  KEY idx_ec_classroom (classroom_id),
  CONSTRAINT fk_ec_exam
    FOREIGN KEY (exam_id) REFERENCES exams (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_ec_classroom
    FOREIGN KEY (classroom_id) REFERENCES classrooms (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. ตารางเฉลยคำตอบรายข้อ (exam_questions)
-- ============================================================================
CREATE TABLE exam_questions (
  exam_id          VARCHAR(64)  NOT NULL,
  question_number  INT          NOT NULL,
  correct_choice   VARCHAR(10)  NOT NULL,
  score            DECIMAL(6,2) NOT NULL DEFAULT 1.00,
  PRIMARY KEY (exam_id, question_number),
  CONSTRAINT fk_eq_exam
    FOREIGN KEY (exam_id) REFERENCES exams (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. ตารางคะแนนสอบของนักเรียน (exam_scores)
-- ============================================================================
CREATE TABLE exam_scores (
  id              VARCHAR(64)  NOT NULL,
  exam_id         VARCHAR(64)  NOT NULL,
  student_id      VARCHAR(64)  NOT NULL,
  classroom_id    VARCHAR(64)  NULL,
  score           DECIMAL(6,2) NOT NULL,
  total_score     DECIMAL(6,2) NOT NULL,
  submitted_at    DATETIME     NOT NULL COMMENT 'วันเวลาที่ส่ง/ตรวจข้อสอบ (ค.ศ.)',
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_exam_scores_exam_student (exam_id, student_id),
  KEY idx_exam_scores_student (student_id),
  KEY idx_exam_scores_classroom (classroom_id),
  CONSTRAINT fk_es_exam
    FOREIGN KEY (exam_id) REFERENCES exams (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_es_student
    FOREIGN KEY (student_id) REFERENCES students (id)
    ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_es_classroom
    FOREIGN KEY (classroom_id) REFERENCES classrooms (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. ตารางคำตอบรายข้อของนักเรียน (exam_student_answers)
-- ============================================================================
CREATE TABLE exam_student_answers (
  exam_score_id    VARCHAR(64) NOT NULL,
  question_number  INT         NOT NULL,
  selected_choice  VARCHAR(10) NOT NULL,
  is_correct       TINYINT(1)  NOT NULL DEFAULT 0,
  PRIMARY KEY (exam_score_id, question_number),
  CONSTRAINT fk_esa_score
    FOREIGN KEY (exam_score_id) REFERENCES exam_scores (id)
    ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- ============================================================================
-- SEED DATA (ข้อมูลตัวอย่างตรงตามที่แสดงในแอป)
-- ============================================================================

-- 1) teachers (จาก MOCK_TEACHERS)
INSERT INTO teachers (id, full_name, department, email) VALUES
  ('teacher-1', 'สมหมาย ยินดี',      'ภาษาไทย',        'sommai.y@smartkru.ac.th'),
  ('teacher-2', 'วิภาดา รักษ์เรียน',  'วิทยาศาสตร์',    'wipada.r@smartkru.ac.th'),
  ('teacher-3', 'ประเสริฐ มั่นคง',    'คณิตศาสตร์',     'prasert.m@smartkru.ac.th'),
  ('teacher-4', 'กานต์พิชชา ใจงาม',   'ภาษาต่างประเทศ', 'kanpitcha.j@smartkru.ac.th');

-- 2) subjects (จาก DEFAULT_SUBJECT_OPTIONS)
INSERT INTO subjects (id, code, name) VALUES
  ('subject-020213', '020213', 'ภาษาไทย'),
  ('subject-020214', '020214', 'วิทยาศาสตร์'),
  ('subject-020215', '020215', 'คณิตศาสตร์'),
  ('subject-020216', '020216', 'ภาษาอังกฤษ');

-- 3) classrooms (จาก DEFAULT_CLASSROOM_OPTIONS + ห้องที่อ้างอิงใน MOCK_CLASSROOMS / MOCK_EXAMS / MOCK_STUDENT_PROFILES_BY_ID)
INSERT INTO classrooms (id, grade, room, label, advisor_teacher_id) VALUES
  ('class-1-1', '1', '1', '1/1', NULL),
  ('class-2-1', '2', '1', '2/1', NULL),
  ('class-2-2', '2', '2', '2/2', NULL),
  ('class-3-1', '3', '1', '3/1', NULL),
  ('class-4-1', '4', '1', '4/1', NULL),
  ('class-4-2', '4', '2', '4/2', NULL),
  ('class-5-1', '5', '1', '5/1', 'teacher-2'),
  ('class-6-1', '6', '1', '6/1', NULL),
  ('class-6-3', '6', '3', '6/3', NULL);

-- 4) students (จาก MOCK_STUDENT_DIRECTORY & MOCK_STUDENT_PROFILES_BY_ID)
INSERT INTO students (
  id, student_code, first_name, last_name, full_name,
  classroom_id, grade, room, seat_number, phone, guardian_name, status
) VALUES
  ('stu-1',  '20202448', 'นายโพก้า',     'ซัง',       'นายโพก้า ซัง',          'class-4-2', '4', '2', 1, '081-234-5678', 'นายสมชาย ซัง',          'กำลังศึกษา'),
  ('stu-2',  '20202449', 'นางสาวณัฐธิดา', 'ใจดี',      'นางสาวณัฐธิดา ใจดี',    'class-4-2', '4', '2', 2, '082-345-6789', 'นางสมหญิง ใจดี',        'กำลังศึกษา'),
  ('stu-3',  '20202450', 'นายธนากร',     'ศรีสุข',    'นายธนากร ศรีสุข',       'class-4-2', '4', '2', 3, '083-456-7890', 'นายสุชาติ ศรีสุข',      'กำลังศึกษา'),
  ('stu-4',  '20203101', 'นายกิตติพงศ์',  'วัฒนา',     'นายกิตติพงศ์ วัฒนา',    'class-5-1', '5', '1', 1, '084-567-8901', 'นายวิทยา วัฒนา',        'กำลังศึกษา'),
  ('stu-5',  '20203102', 'นางสาวปิยะนุช', 'แก้วใส',    'นางสาวปิยะนุช แก้วใส',  'class-5-1', '5', '1', 2, '085-678-9012', 'นางมาลี แก้วใส',        'กำลังศึกษา'),
  ('stu-6',  '20204215', 'นายศุภชัย',     'พงษ์พานิช', 'นายศุภชัย พงษ์พานิช',   'class-6-3', '6', '3', 1, '086-789-0123', 'นายอนันต์ พงษ์พานิช',   'กำลังศึกษา'),
  ('stu-7',  '20204216', 'นางสาวพรทิพย์', 'สมใจ',      'นางสาวพรทิพย์ สมใจ',    'class-6-3', '6', '3', 2, '087-890-1234', 'นางสุภา สมใจ',          'กำลังศึกษา'),
  ('stu-8',  '20204217', 'นายชนาธิป',    'สายฝน',     'นายชนาธิป สายฝน',       'class-2-2', '2', '2', 1, '088-901-2345', 'นายไพบูลย์ สายฝน',      'กำลังศึกษา'),
  ('stu-9',  '20204218', 'นางสาวพิมพ์ชนก', 'แสงทอง',   'นางสาวพิมพ์ชนก แสงทอง', 'class-2-2', '2', '2', 2, '089-012-3456', 'นางอรุณ แสงทอง',        'กำลังศึกษา'),
  ('stu-10', '20204219', 'นายวรเมธ',     'จันทร์เพ็ญ', 'นายวรเมธ จันทร์เพ็ญ',   'class-2-2', '2', '2', 3, '090-123-4567', 'นายเกรียงไกร จันทร์เพ็ญ', 'กำลังศึกษา'),
  ('stu-11', '20204220', 'นางสาวสุภาพร',  'บุญมี',     'นางสาวสุภาพร บุญมี',    'class-4-2', '4', '2', 4, '091-234-5678', 'นางวันเพ็ญ บุญมี',      'กำลังศึกษา'),
  ('stu-12', '20204221', 'นายภาคภูมิ',    'รัตนากร',   'นายภาคภูมิ รัตนากร',    'class-5-1', '5', '1', 3, '092-345-6789', 'นายดำรง รัตนากร',       'กำลังศึกษา');

-- 5) classroom_students (class-5-1 มาจาก MOCK_CLASSROOMS และห้องอื่นอิงจาก MOCK_STUDENT_PROFILES_BY_ID)
INSERT INTO classroom_students (classroom_id, student_id, seat_number) VALUES
  ('class-4-2', 'stu-1',  1),
  ('class-4-2', 'stu-2',  2),
  ('class-4-2', 'stu-3',  3),
  ('class-4-2', 'stu-11', 4),
  ('class-5-1', 'stu-4',  1),
  ('class-5-1', 'stu-5',  2),
  ('class-5-1', 'stu-12', 3),
  ('class-6-3', 'stu-6',  1),
  ('class-6-3', 'stu-7',  2),
  ('class-2-2', 'stu-8',  1),
  ('class-2-2', 'stu-9',  2),
  ('class-2-2', 'stu-10', 3);

-- 6) exams (จาก MOCK_EXAMS)
INSERT INTO exams (
  id, academic_year, subject_id, subject_code, subject_name,
  teacher_id, teacher_name, question_count, total_score,
  exam_date, exam_start_time, exam_end_time, choice_format
) VALUES
  ('exam-020213-4-2', '2569', 'subject-020213', '020213', 'ภาษาไทย',     'teacher-1', 'สมหมาย ยินดี',     5, 5.00, '2026-05-15', '09:00:00', '10:00:00', 'ก ข ค ง'),
  ('exam-020214-2-2', '2569', 'subject-020214', '020214', 'วิทยาศาสตร์', 'teacher-2', 'วิภาดา รักษ์เรียน', 5, 5.00, '2026-05-16', '10:30:00', '11:30:00', 'ก ข ค ง'),
  ('exam-020215-5-1', '2568', 'subject-020215', '020215', 'คณิตศาสตร์',  'teacher-3', 'ประเสริฐ มั่นคง',   5, 5.00, '2025-02-20', '13:00:00', '14:30:00', 'ก ข ค ง'),
  ('exam-020216-6-3', '2567', 'subject-020216', '020216', 'ภาษาอังกฤษ',  'teacher-4', 'กานต์พิชชา ใจงาม',  5, 5.00, '2024-11-10', '08:30:00', '09:30:00', 'A B C D');

-- 7) exam_classrooms
INSERT INTO exam_classrooms (exam_id, classroom_id, classroom_label) VALUES
  ('exam-020213-4-2', 'class-4-2', '4/2'),
  ('exam-020214-2-2', 'class-2-2', '2/2'),
  ('exam-020215-5-1', 'class-5-1', '5/1'),
  ('exam-020215-5-1', 'class-6-3', '6/3'),
  ('exam-020216-6-3', 'class-6-3', '6/3');

-- 8) exam_questions (เฉลยและคะแนนรายข้อ)
INSERT INTO exam_questions (exam_id, question_number, correct_choice, score) VALUES
  -- 020213 ภาษาไทย ม.4/2 (เฉลย: ข ก ค ง ก)
  ('exam-020213-4-2', 1, 'ข', 1.00),
  ('exam-020213-4-2', 2, 'ก', 1.00),
  ('exam-020213-4-2', 3, 'ค', 1.00),
  ('exam-020213-4-2', 4, 'ง', 1.00),
  ('exam-020213-4-2', 5, 'ก', 1.00),

  -- 020214 วิทยาศาสตร์ ม.2/2 (เฉลย: ค ง ข ก ค)
  ('exam-020214-2-2', 1, 'ค', 1.00),
  ('exam-020214-2-2', 2, 'ง', 1.00),
  ('exam-020214-2-2', 3, 'ข', 1.00),
  ('exam-020214-2-2', 4, 'ก', 1.00),
  ('exam-020214-2-2', 5, 'ค', 1.00),

  -- 020215 คณิตศาสตร์ ม.5/1, ม.6/3 (เฉลย: ง ข ก ค ง)
  ('exam-020215-5-1', 1, 'ง', 1.00),
  ('exam-020215-5-1', 2, 'ข', 1.00),
  ('exam-020215-5-1', 3, 'ก', 1.00),
  ('exam-020215-5-1', 4, 'ค', 1.00),
  ('exam-020215-5-1', 5, 'ง', 1.00),

  -- 020216 ภาษาอังกฤษ ม.6/3 (เฉลย: A C B D A)
  ('exam-020216-6-3', 1, 'A', 1.00),
  ('exam-020216-6-3', 2, 'C', 1.00),
  ('exam-020216-6-3', 3, 'B', 1.00),
  ('exam-020216-6-3', 4, 'D', 1.00),
  ('exam-020216-6-3', 5, 'A', 1.00);

-- 9) exam_scores (จาก MOCK_EXAM_SCORES)
INSERT INTO exam_scores (id, exam_id, student_id, classroom_id, score, total_score, submitted_at) VALUES
  -- 020213 ภาษาไทย ม.4/2
  ('score-1',  'exam-020213-4-2', 'stu-1',  'class-4-2', 5.00, 5.00, '2026-05-15 09:42:00'),
  ('score-2',  'exam-020213-4-2', 'stu-2',  'class-4-2', 4.00, 5.00, '2026-05-15 09:48:00'),
  ('score-3',  'exam-020213-4-2', 'stu-3',  'class-4-2', 3.00, 5.00, '2026-05-15 09:55:00'),
  ('score-4',  'exam-020213-4-2', 'stu-11', 'class-4-2', 4.00, 5.00, '2026-05-15 09:51:00'),

  -- 020214 วิทยาศาสตร์ ม.2/2
  ('score-5',  'exam-020214-2-2', 'stu-8',  'class-2-2', 4.00, 5.00, '2026-05-16 11:12:00'),
  ('score-6',  'exam-020214-2-2', 'stu-9',  'class-2-2', 5.00, 5.00, '2026-05-16 11:20:00'),
  ('score-7',  'exam-020214-2-2', 'stu-10', 'class-2-2', 3.00, 5.00, '2026-05-16 11:26:00'),

  -- 020215 คณิตศาสตร์ ม.5/1, ม.6/3
  ('score-8',  'exam-020215-5-1', 'stu-4',  'class-5-1', 4.00, 5.00, '2025-02-20 14:05:00'),
  ('score-9',  'exam-020215-5-1', 'stu-5',  'class-5-1', 5.00, 5.00, '2025-02-20 14:11:00'),
  ('score-10', 'exam-020215-5-1', 'stu-12', 'class-5-1', 2.00, 5.00, '2025-02-20 14:24:00'),
  ('score-11', 'exam-020215-5-1', 'stu-6',  'class-6-3', 5.00, 5.00, '2025-02-20 14:15:00'),
  ('score-12', 'exam-020215-5-1', 'stu-7',  'class-6-3', 3.00, 5.00, '2025-02-20 14:28:00'),

  -- 020216 ภาษาอังกฤษ ม.6/3
  ('score-13', 'exam-020216-6-3', 'stu-6',  'class-6-3', 5.00, 5.00, '2024-11-10 09:14:00'),
  ('score-14', 'exam-020216-6-3', 'stu-7',  'class-6-3', 4.00, 5.00, '2024-11-10 09:18:00');

-- 10) exam_student_answers (คำตอบรายข้อของนักเรียนจาก answers[])
INSERT INTO exam_student_answers (exam_score_id, question_number, selected_choice, is_correct) VALUES
  -- score-1 (เฉลย: ข ก ค ง ก)
  ('score-1',  1, 'ข', 1), ('score-1',  2, 'ก', 1), ('score-1',  3, 'ค', 1), ('score-1',  4, 'ง', 1), ('score-1',  5, 'ก', 1),
  -- score-2
  ('score-2',  1, 'ข', 1), ('score-2',  2, 'ก', 1), ('score-2',  3, 'ค', 1), ('score-2',  4, 'ก', 0), ('score-2',  5, 'ก', 1),
  -- score-3
  ('score-3',  1, 'ก', 0), ('score-3',  2, 'ก', 1), ('score-3',  3, 'ค', 1), ('score-3',  4, 'ง', 1), ('score-3',  5, 'ข', 0),
  -- score-4
  ('score-4',  1, 'ข', 1), ('score-4',  2, 'ข', 0), ('score-4',  3, 'ค', 1), ('score-4',  4, 'ง', 1), ('score-4',  5, 'ก', 1),

  -- score-5 (เฉลย: ค ง ข ก ค)
  ('score-5',  1, 'ค', 1), ('score-5',  2, 'ง', 1), ('score-5',  3, 'ข', 1), ('score-5',  4, 'ข', 0), ('score-5',  5, 'ค', 1),
  -- score-6
  ('score-6',  1, 'ค', 1), ('score-6',  2, 'ง', 1), ('score-6',  3, 'ข', 1), ('score-6',  4, 'ก', 1), ('score-6',  5, 'ค', 1),
  -- score-7
  ('score-7',  1, 'ค', 1), ('score-7',  2, 'ก', 0), ('score-7',  3, 'ข', 1), ('score-7',  4, 'ข', 0), ('score-7',  5, 'ค', 1),

  -- score-8 (เฉลย: ง ข ก ค ง)
  ('score-8',  1, 'ง', 1), ('score-8',  2, 'ข', 1), ('score-8',  3, 'ก', 1), ('score-8',  4, 'ค', 1), ('score-8',  5, 'ก', 0),
  -- score-9
  ('score-9',  1, 'ง', 1), ('score-9',  2, 'ข', 1), ('score-9',  3, 'ก', 1), ('score-9',  4, 'ค', 1), ('score-9',  5, 'ง', 1),
  -- score-10
  ('score-10', 1, 'ก', 0), ('score-10', 2, 'ข', 1), ('score-10', 3, 'ค', 0), ('score-10', 4, 'ค', 1), ('score-10', 5, 'ก', 0),
  -- score-11
  ('score-11', 1, 'ง', 1), ('score-11', 2, 'ข', 1), ('score-11', 3, 'ก', 1), ('score-11', 4, 'ค', 1), ('score-11', 5, 'ง', 1),
  -- score-12
  ('score-12', 1, 'ง', 1), ('score-12', 2, 'ก', 0), ('score-12', 3, 'ก', 1), ('score-12', 4, 'ค', 1), ('score-12', 5, 'ข', 0),

  -- score-13 (เฉลย: A C B D A)
  ('score-13', 1, 'A', 1), ('score-13', 2, 'C', 1), ('score-13', 3, 'B', 1), ('score-13', 4, 'D', 1), ('score-13', 5, 'A', 1),
  -- score-14
  ('score-14', 1, 'A', 1), ('score-14', 2, 'C', 1), ('score-14', 3, 'B', 1), ('score-14', 4, 'A', 0), ('score-14', 5, 'A', 1);
