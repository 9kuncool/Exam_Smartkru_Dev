import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, eq, ilike, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ListQueryDto } from '../common/list-query.dto.js';
import { classrooms, examResults, exams, students } from '../db/schema.js';
import { calculateScore, getTotalScore } from '../exams/score.js';
import { StudentDto } from './student.dto.js';

// fullName is used by the classroom screen, firstName/lastName by the student screen
const studentFields = {
  id: students.id,
  studentCode: students.studentCode,
  firstName: students.firstName,
  lastName: students.lastName,
  fullName: sql<string>`trim(${students.firstName} || ' ' || ${students.lastName})`,
  grade: classrooms.grade,
  room: classrooms.room,
};

@Injectable()
export class StudentsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  findAll({ search, page, limit }: ListQueryDto) {
    const keyword = `%${search?.trim()}%`;

    return this.db
      .select(studentFields)
      .from(students)
      .leftJoin(classrooms, eq(students.classroomId, classrooms.id))
      .where(
        search
          ? or(
              ilike(students.studentCode, keyword),
              ilike(studentFields.fullName, keyword),
            )
          : undefined,
      )
      .orderBy(students.studentCode)
      .limit(limit)
      .offset((page - 1) * limit);
  }

  async findOne(id: string) {
    const [student] = await this.db
      .select(studentFields)
      .from(students)
      .leftJoin(classrooms, eq(students.classroomId, classrooms.id))
      .where(eq(students.id, id));

    if (!student) {
      throw new NotFoundException('Student not found');
    }
    return student;
  }

  async findScores(id: string) {
    await this.findOne(id);

    const rows = await this.db
      .select({ result: examResults, exam: exams })
      .from(examResults)
      .innerJoin(exams, eq(examResults.examId, exams.id))
      .where(eq(examResults.studentId, id))
      .orderBy(examResults.submittedAt);

    return rows.map(({ result, exam }) => ({
      id: result.id,
      examId: exam.id,
      subjectCode: exam.subjectCode,
      subjectName: exam.subjectName,
      score: calculateScore(exam.questions, result.answers),
      totalScore: getTotalScore(exam.questions),
    }));
  }

  async create(dto: StudentDto) {
    await this.checkStudentCode(dto.studentCode);
    const classroomId = await this.findClassroomId(dto.grade, dto.room);

    const [created] = await this.db
      .insert(students)
      .values({
        studentCode: dto.studentCode,
        firstName: dto.firstName,
        lastName: dto.lastName,
        classroomId,
      })
      .returning();
    return this.findOne(created.id);
  }

  async update(id: string, dto: StudentDto) {
    await this.findOne(id);
    await this.checkStudentCode(dto.studentCode, id);
    const classroomId = await this.findClassroomId(dto.grade, dto.room);

    await this.db
      .update(students)
      .set({
        studentCode: dto.studentCode,
        firstName: dto.firstName,
        lastName: dto.lastName,
        classroomId,
      })
      .where(eq(students.id, id));
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.delete(students).where(eq(students.id, id));
  }

  // Student codes must be unique. When updating, ignore the student itself.
  private async checkStudentCode(studentCode: string, currentId?: string) {
    const [found] = await this.db
      .select()
      .from(students)
      .where(eq(students.studentCode, studentCode));

    if (found && found.id !== currentId) {
      throw new ConflictException('Student code already exists');
    }
  }

  private async findClassroomId(grade?: string, room?: string) {
    if (!grade && !room) {
      return null;
    }
    const [classroom] = await this.db
      .select()
      .from(classrooms)
      .where(
        and(eq(classrooms.grade, grade ?? ''), eq(classrooms.room, room ?? '')),
      );

    if (!classroom) {
      throw new BadRequestException('Classroom not found');
    }
    return classroom.id;
  }
}
