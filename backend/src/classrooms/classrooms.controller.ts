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
import { ClassroomDto } from './classroom.dto.js';
import { ClassroomsService } from './classrooms.service.js';

@Controller('classrooms')
export class ClassroomsController {
  constructor(private readonly classroomsService: ClassroomsService) {}

  @Get()
  async findAll(@Query() query: ListQueryDto) {
    return { data: await this.classroomsService.findAll(query) };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    return { data: await this.classroomsService.findOne(id) };
  }

  @Post()
  async create(@Body() dto: ClassroomDto) {
    return { data: await this.classroomsService.create(dto) };
  }

  @Put(':id')
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClassroomDto,
  ) {
    return { data: await this.classroomsService.update(id, dto) };
  }

  @Delete(':id')
  async remove(@Param('id', ParseUUIDPipe) id: string) {
    await this.classroomsService.remove(id);
    return { data: { deleted: true } };
  }
}
