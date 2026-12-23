import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { ListQueryDto } from '../common/list-query.dto.js';
import { classrooms, students } from '../db/schema.js';
import { ClassroomDto, ClassroomStudentDto } from './classroom.dto.js';

type Classroom = typeof classrooms.$inferSelect;
type Transaction = Parameters<Parameters<NodePgDatabase['transaction']>[0]>[0];

@Injectable()
export class ClassroomsService {
  constructor(@InjectDrizzle() private readonly db: NodePgDatabase) {}

  async findAll({ search, page, limit }: ListQueryDto) {
    const keyword = `%${search?.trim()}%`;

    const rows = await this.db
      .select()
      .from(classrooms)
      .where(
        search
          ? or(
              // lets the user search "4/2"
              ilike(
                sql`${classrooms.grade} || '/' || ${classrooms.room}`,
                keyword,
              ),
              ilike(classrooms.advisorName, keyword),
            )
          : undefined,
      )
      .orderBy(desc(classrooms.createdAt))
      .limit(limit)
      .offset((page - 1) * limit);

    return this.addStudents(rows);
  }

  async findOne(id: string) {
    const rows = await this.db
      .select()
      .from(classrooms)
      .where(eq(classrooms.id, id));

    if (rows.length === 0) {
      throw new NotFoundException('Classroom not found');
    }
    const [classroom] = await this.addStudents(rows);
    return classroom;
  }

  async create(dto: ClassroomDto) {
    await this.checkDuplicate(dto);

    // Transaction: if saving a student fails, the classroom is not saved either
    const id = await this.db.transaction(async (tx) => {
      const [created] = await tx
        .insert(classrooms)
        .values({
          grade: dto.grade,
          room: dto.room,
          advisorName: dto.advisorName,
        })
        .returning();
      await this.saveStudents(tx, created.id, dto.students);
      return created.id;
    });
    return this.findOne(id);
  }

  async update(id: string, dto: ClassroomDto) {
    await this.findOne(id);
    await this.checkDuplicate(dto, id);

    await this.db.transaction(async (tx) => {
      await tx
        .update(classrooms)
        .set({
          grade: dto.grade,
          room: dto.room,
          advisorName: dto.advisorName,
        })
        .where(eq(classrooms.id, id));

      // Take everyone out first, then add back the students in the new list
      await tx
        .update(students)
        .set({ classroomId: null })
        .where(eq(students.classroomId, id));
      await this.saveStudents(tx, id, dto.students);
    });
    return this.findOne(id);
  }

  async remove(id: string) {
    await this.findOne(id);
    await this.db.delete(classrooms).where(eq(classrooms.id, id));
  }

  // Put students in the classroom. Students that don't exist yet are created.
  private async saveStudents(
    tx: Transaction,
    classroomId: string,
    list: ClassroomStudentDto[],
  ) {
    for (const item of list) {
      const [firstName, ...rest] = item.fullName.trim().split(/\s+/);
      const lastName = rest.join(' ');

      const [existing] = await tx
        .select()
        .from(students)
        .where(eq(students.studentCode, item.studentCode));

      if (!existing) {
        await tx.insert(students).values({
          studentCode: item.studentCode,
          firstName,
          lastName,
          classroomId,
        });
        continue;
      }

      // Same code but another name means the code belongs to someone else
      const existingName = `${existing.firstName} ${existing.lastName}`;
      if (
        existingName.trim().replace(/\s+/g, ' ') !==
        `${firstName} ${lastName}`.trim()
      ) {
        throw new ConflictException(
          `Student code ${item.studentCode} is already used by ${existingName}`,
        );
      }
      await tx
        .update(students)
        .set({ classroomId })
        .where(eq(students.id, existing.id));
    }
  }

  // Add the student list to each classroom
  private async addStudents(rows: Classroom[]) {
    const studentRows = await this.db
      .select()
      .from(students)
      .where(
        inArray(
          students.classroomId,
          rows.map((row) => row.id),
        ),
      )
      .orderBy(students.studentCode);

    return rows.map((row) => ({
      id: row.id,
      grade: row.grade,
      room: row.room,
      advisorName: row.advisorName,
      students: studentRows
        .filter((student) => student.classroomId === row.id)
        .map((student) => ({
          id: student.id,
          studentCode: student.studentCode,
          fullName: `${student.firstName} ${student.lastName}`.trim(),
        })),
    }));
  }

  private async checkDuplicate(dto: ClassroomDto, currentId?: string) {
    const [found] = await this.db
      .select()
      .from(classrooms)
      .where(
        and(eq(classrooms.grade, dto.grade), eq(classrooms.room, dto.room)),
      );

    if (found && found.id !== currentId) {
      throw new ConflictException('Classroom already exists');
    }
  }
}
