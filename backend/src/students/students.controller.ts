import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ListQueryDto } from '../common/list-query.dto.js';
import { StudentDto } from './student.dto.js';
import { StudentsService } from './students.service.js';

@Controller('students')
export class StudentsController {
  constructor(private readonly studentsService: StudentsService) {}

  @Get()
  async findAll(@Query() query: ListQueryDto) {
    return { data: await this.studentsService.findAll(query) };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.studentsService.findOne(id) };
  }

  @Get(':id/scores')
  async findScores(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.studentsService.findScores(id) };
  }

  @Post()
  async create(@Body() dto: StudentDto) {
    return { data: await this.studentsService.create(dto) };
  }

  @Put(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: StudentDto,
  ) {
    return { data: await this.studentsService.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.studentsService.remove(id);
    return { data: { deleted: true } };
  }
}
