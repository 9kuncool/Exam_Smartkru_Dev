# Exam Scan API

NestJS + Drizzle ORM + PostgreSQL.

## Setup

1. Create an empty PostgreSQL database, for example `exam_scan`.
2. Copy `.env.example` to `.env` and fill in `DATABASE_URL`.
3. Run:

```bash
npm install
npm run db:migrate   # creates the tables
npm run start:dev    # http://localhost:3000
```

After changing `src/db/schema.ts`, run `npm run db:generate` and then `npm run db:migrate`.

## Endpoints

Success responses look like `{ "data": ... }`. Lists accept `search`, `page` and `limit` (default and maximum 1000).

| Method | Path | Notes |
| --- | --- | --- |
| GET, POST | `/classrooms` | |
| GET, PUT, DELETE | `/classrooms/:id` | Deleting a classroom keeps its students |
| GET, POST | `/students` | |
| GET, PUT, DELETE | `/students/:id` | Deleting a student deletes their scores |
| GET | `/students/:id/scores` | |
| GET, POST | `/exams` | List also accepts `year` |
| GET, PUT, DELETE | `/exams/:id` | Deleting an exam deletes its scores |
| POST | `/exams/:id/duplicate` | Body: `{ "classroomLabels": ["5/1"] }` |
| GET | `/exams/:id/scores` | Accepts `classroom` and `search` |
| POST | `/exams/:id/scores` | Body: `{ "studentId": "...", "answers": ["ก", ""] }`. Returns 409 if the student was already scanned |

There is no login yet, so do not put this API on the internet.
