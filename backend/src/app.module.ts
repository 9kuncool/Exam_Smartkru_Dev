import 'dotenv/config'; // must be first, DATABASE_URL is used below
import { Module } from '@nestjs/common';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { ClassroomsModule } from './classrooms/classrooms.module.js';
import { ExamsModule } from './exams/exams.module.js';
import { StudentsModule } from './students/students.module.js';

@Module({
  imports: [
    DrizzleModule.forRoot({
      drizzle,
      connection: process.env.DATABASE_URL!,
    }),
    ClassroomsModule,
    StudentsModule,
    ExamsModule,
  ],
})
export class AppModule {}
