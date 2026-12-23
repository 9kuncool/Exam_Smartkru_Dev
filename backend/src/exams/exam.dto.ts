import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { ListQueryDto } from '../common/list-query.dto.js';

export const CHOICE_FORMATS = ['ก ข ค', 'ก ข ค ง', 'ก ข ค ง จ', 'A B C D', 'A B C D E'];

export class ExamQuestionDto {
  @IsInt()
  @Min(1)
  number: number;

  @IsString()
  @IsNotEmpty()
  correctChoice: string;

  @IsNumber()
  @Min(0)
  score: number;
}

export class ExamDto {
  @IsString()
  @IsNotEmpty()
  year: string;

  @IsString()
  @IsNotEmpty()
  subjectCode: string;

  @IsString()
  @IsNotEmpty()
  subjectName: string;

  @IsString()
  @IsNotEmpty()
  teacherName: string;

  @IsArray()
  @IsString({ each: true })
  classroomLabels: string[];

  @IsInt()
  @Min(1)
  questionCount: number;

  @IsString()
  examDate: string;

  @IsString()
  examTime: string;

  @IsIn(CHOICE_FORMATS)
  choiceFormat: string;

  @IsArray()
  @ArrayUnique((question: ExamQuestionDto) => question?.number)
  @ValidateNested({ each: true })
  @Type(() => ExamQuestionDto)
  questions: ExamQuestionDto[];
}

export class DuplicateExamDto {
  @IsArray()
  @IsString({ each: true })
  classroomLabels: string[];
}

export class SubmitAnswersDto {
  @IsUUID()
  studentId: string;

  // One item per question. Use "" when the student left it blank.
  @IsArray()
  @IsString({ each: true })
  answers: string[];
}

export class ExamListQueryDto extends ListQueryDto {
  @IsOptional()
  @IsString()
  year?: string;
}

export class ScoreQueryDto {
  @IsOptional()
  @IsString()
  classroom?: string;

  @IsOptional()
  @IsString()
  search?: string;
}
