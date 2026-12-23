import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, ilike, or } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { classrooms, examResults, exams, students } from '../db/schema.js';
import {
  ExamDto,
  ExamListQueryDto,
  ScoreQueryDto,
  SubmitAnswersDto,
} from './exam.dto.js';
import { calculateScore, getTotalScore } from './score.js';

// The app uses this word for "no filter"
const ALL = 'ทั้งหมด';

@Injectable()
export class ExamsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  findAll({ search, year, page, limit }: ExamListQueryDto) {
    const keyword = `%${search?.trim()}%`;

    return this.db
      .select()
      .from(exams)
      .where(
        and(
          year && year !== ALL ? eq(exams.year, year) : undefined,
          search
            ? or(
                ilike(exams.subjectCode, keyword),
                ilike(exams.subjectName, keyword),
                ilike(exams.teacherName, keyword),
              )
            : undefined,
        ),
      )
      .orderBy(desc(exams.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);
  }

  async findOne(id: string) {
    const [exam] = await this.db.select().from(exams).where(eq(exams.id, id));

    if (!exam) {
      throw new NotFoundException('Exam not found');
    }
    return exam;
  }

  async create(dto: ExamDto) {
    this.checkQuestions(dto);
    const [exam] = await this.db.insert(exams).values(dto).returning();
    return exam;
  }

  async update(id: string, dto: ExamDto) {
    await this.findOne(id);
    this.checkQuestions(dto);

    const [exam] = await this.db
      .update(exams)
      .set(dto)
      .where(eq(exams.id, id))
      .returning();
    return exam;
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.delete(exams).where(eq(exams.id, id));
  }

  // Copy an exam for other classrooms
  async duplicate(id: string, classroomLabels: string[]) {
    // Leave out id and createdAt so the copy gets new ones
    const { id: _id, createdAt: _createdAt, ...data } = await this.findOne(id);

    const [copy] = await this.db
      .insert(exams)
      .values({ ...data, classroomLabels })
      .returning();
    return copy;
  }

  async findScores(examId: string, { classroom, search }: ScoreQueryDto) {
    const exam = await this.findOne(examId);

    const rows = await this.db
      .select({ result: examResults, student: students, classroom: classrooms })
      .from(examResults)
      .innerJoin(students, eq(examResults.studentId, students.id))
      .leftJoin(classrooms, eq(students.classroomId, classrooms.id))
      .where(eq(examResults.examId, examId))
      .orderBy(students.studentCode);

    const scores = rows.map((row) => ({
      id: row.result.id,
      examId,
      studentId: row.student.id,
      studentCode: row.student.studentCode,
      fullName: `${row.student.firstName} ${row.student.lastName}`.trim(),
      classroomLabel: row.classroom
        ? `${row.classroom.grade}/${row.classroom.room}`
        : '',
      score: calculateScore(exam.questions, row.result.answers),
      totalScore: getTotalScore(exam.questions),
      submittedAt: row.result.submittedAt,
      answers: row.result.answers,
    }));

    const keyword = search?.trim().toLowerCase() ?? '';
    return scores.filter(
      (item) =>
        (!classroom ||
          classroom === ALL ||
          item.classroomLabel === classroom) &&
        (item.fullName.toLowerCase().includes(keyword) ||
          item.studentCode.toLowerCase().includes(keyword)),
    );
  }

  async submitAnswers(examId: string, dto: SubmitAnswersDto) {
    const exam = await this.findOne(examId);
    if (dto.answers.length !== exam.questionCount) {
      throw new BadRequestException(
        `This exam needs ${exam.questionCount} answers`,
      );
    }

    const [student] = await this.db
      .select()
      .from(students)
      .where(eq(students.id, dto.studentId));
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    // The table allows one result per student, so a second scan inserts nothing
    const [result] = await this.db
      .insert(examResults)
      .values({ examId, studentId: dto.studentId, answers: dto.answers })
      .onConflictDoNothing()
      .returning();
    if (!result) {
      throw new ConflictException('This student already has a score');
    }

    const scores = await this.findScores(examId, {});
    return scores.find((item) => item.id === result.id);
  }

  private checkQuestions(dto: ExamDto) {
    if (dto.questions.length !== dto.questionCount) {
      throw new BadRequestException(
        'questionCount must match the number of questions',
      );
    }

    const choices = dto.choiceFormat.split(' ');
    for (const question of dto.questions) {
      if (question.number > dto.questionCount) {
        throw new BadRequestException(
          `Question number ${question.number} is too high`,
        );
      }
      if (!choices.includes(question.correctChoice)) {
        throw new BadRequestException(
          `Question ${question.number}: correctChoice must be one of ${choices.join(', ')}`,
        );
      }
    }
  }
}
