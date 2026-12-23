import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

// The app also sends a temporary id for new students.
// We ignore it and use studentCode to find the student.
export class ClassroomStudentDto {
  @IsString()
  @IsNotEmpty()
  studentCode: string;

  @IsString()
  @IsNotEmpty()
  fullName: string;
}

export class ClassroomDto {
  @IsString()
  @IsNotEmpty()
  grade: string;

  @IsString()
  @IsNotEmpty()
  room: string;

  @IsString()
  advisorName: string;

  @IsArray()
  @ArrayUnique((student: ClassroomStudentDto) => student?.studentCode)
  @ValidateNested({ each: true })
  @Type(() => ClassroomStudentDto)
  students: ClassroomStudentDto[];
}
