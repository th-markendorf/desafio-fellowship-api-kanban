import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { IsObjectIdPipe } from '@nestjs/mongoose';
import { AddParticipantsDto } from './dto/add-participants.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskProgressDto } from './dto/update-task-progress.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Post()
  create(@Body() createTaskDto: CreateTaskDto) {
    return this.tasksService.create(createTaskDto);
  }

  @Get()
  findAll() {
    return this.tasksService.findAll();
  }

  @Get(':id')
  findOne(@Param('id', IsObjectIdPipe) id: string) {
    return this.tasksService.findOne(id);
  }

  @Patch(':id')
  update(
    @Param('id', IsObjectIdPipe) id: string,
    @Body() updateTaskDto: UpdateTaskDto,
  ) {
    return this.tasksService.update(id, updateTaskDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', IsObjectIdPipe) id: string) {
    return this.tasksService.remove(id);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id', IsObjectIdPipe) id: string,
    @Body() updateTaskStatusDto: UpdateTaskStatusDto,
  ) {
    return this.tasksService.updateStatus(id, updateTaskStatusDto);
  }

  @Patch(':id/progress')
  updateProgress(
    @Param('id', IsObjectIdPipe) id: string,
    @Body() updateTaskProgressDto: UpdateTaskProgressDto,
  ) {
    return this.tasksService.updateProgress(id, updateTaskProgressDto);
  }

  @Post(':id/participants')
  @HttpCode(HttpStatus.OK)
  addParticipants(
    @Param('id', IsObjectIdPipe) id: string,
    @Body() addParticipantsDto: AddParticipantsDto,
  ) {
    return this.tasksService.addParticipants(id, addParticipantsDto);
  }

  @Delete(':id/participants/:userId')
  removeParticipant(
    @Param('id', IsObjectIdPipe) id: string,
    @Param('userId', IsObjectIdPipe) userId: string,
  ) {
    return this.tasksService.removeParticipant(id, userId);
  }
}
