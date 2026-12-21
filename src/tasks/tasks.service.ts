import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PopulateOptions } from 'mongoose';
import { UsersService } from '../users/users.service';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { Task, TaskDocument } from './schemas/task.schema';

const USER_PUBLIC_FIELDS = 'firstName lastName username jobTitle avatarUrl';

const POPULATE_USERS: PopulateOptions[] = [
  { path: 'createdBy', select: USER_PUBLIC_FIELDS },
  { path: 'participants', select: USER_PUBLIC_FIELDS },
];

@Injectable()
export class TasksService {
  constructor(
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    private readonly usersService: UsersService,
  ) {}

  async create(createTaskDto: CreateTaskDto): Promise<TaskDocument> {
    const { startDate, endDate, createdBy, participants = [] } = createTaskDto;

    this.assertValidDateRange(startDate, endDate);
    await this.usersService.ensureExist([createdBy, ...participants]);

    const task = await this.taskModel.create(createTaskDto);
    return task.populate(POPULATE_USERS);
  }

  async findAll(): Promise<TaskDocument[]> {
    return this.taskModel.find().populate(POPULATE_USERS).exec();
  }

  async findOne(id: string): Promise<TaskDocument> {
    const task = await this.taskModel
      .findById(id)
      .populate(POPULATE_USERS)
      .exec();
    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }
    return task;
  }

  async update(
    id: string,
    updateTaskDto: UpdateTaskDto,
  ): Promise<TaskDocument> {
    const { startDate, endDate } = updateTaskDto;

    if (startDate || endDate) {
      const current = await this.findOne(id);
      this.assertValidDateRange(
        startDate ?? current.startDate,
        endDate ?? current.endDate,
      );
    }

    const task = await this.taskModel
      .findByIdAndUpdate(id, updateTaskDto, {
        returnDocument: 'after',
        runValidators: true,
      })
      .populate(POPULATE_USERS)
      .exec();
    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }
    return task;
  }

  async remove(id: string): Promise<void> {
    const task = await this.taskModel.findByIdAndDelete(id).exec();
    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }
  }

  private assertValidDateRange(
    startDate: string | Date,
    endDate: string | Date,
  ): void {
    if (new Date(endDate) <= new Date(startDate)) {
      throw new BadRequestException('endDate must be after startDate');
    }
  }
}