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
import {
  DuplicateExamDto,
  ExamDto,
  ExamListQueryDto,
  ScoreQueryDto,
  SubmitAnswersDto,
} from './exam.dto.js';
import { ExamsService } from './exams.service.js';

@Controller('exams')
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Get()
  async findAll(@Query() query: ExamListQueryDto) {
    return { data: await this.examsService.findAll(query) };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.examsService.findOne(id) };
  }

  @Post()
  async create(@Body() dto: ExamDto) {
    return { data: await this.examsService.create(dto) };
  }

  @Put(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ExamDto) {
    return { data: await this.examsService.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.examsService.remove(id);
    return { data: { deleted: true } };
  }

  @Post(':id/duplicate')
  async duplicate(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DuplicateExamDto,
  ) {
    return {
      data: await this.examsService.duplicate(id, dto.classroomLabels),
    };
  }

  @Get(':id/scores')
  async findScores(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ScoreQueryDto,
  ) {
    return { data: await this.examsService.findScores(id, query) };
  }

  @Post(':id/scores')
  async submitAnswers(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SubmitAnswersDto,
  ) {
    return { data: await this.examsService.submitAnswers(id, dto) };
  }
}
