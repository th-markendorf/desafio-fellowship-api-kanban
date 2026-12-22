import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, PopulateOptions } from 'mongoose';
import { UsersService } from '../users/users.service';
import { AddParticipantsDto } from './dto/add-participants.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskProgressDto } from './dto/update-task-progress.dto';
import { UpdateTaskStatusDto } from './dto/update-task-status.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TaskStatus } from './enums/task-status.enum';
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
    const { startDate, endDate, createdBy, participants } = createTaskDto;

    this.assertValidDateRange(startDate, endDate);
    await this.usersService.ensureExist([createdBy, ...participants]);

    const task = new this.taskModel(createTaskDto);

    // Tarefa criada direto em "done" já nasce concluída
    if (task.status === TaskStatus.DONE) {
      task.progress = 100;
      task.completedAt = new Date();
    }

    await task.save();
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

  async updateStatus(
    id: string,
    { status }: UpdateTaskStatusDto,
  ): Promise<TaskDocument> {
    const task = await this.findDocumentOrFail(id);

    // Mover para o mesmo status não altera nada, nem a data de conclusão
    if (task.status !== status) {
      if (status === TaskStatus.DONE) {
        task.progress = 100;
        task.completedAt = new Date();
      } else if (task.status === TaskStatus.DONE) {
        task.completedAt = undefined;
      }
      task.status = status;
      await task.save();
    }

    return task.populate(POPULATE_USERS);
  }

  async updateProgress(
    id: string,
    { progress }: UpdateTaskProgressDto,
  ): Promise<TaskDocument> {
    const task = await this.findDocumentOrFail(id);

    if (task.status === TaskStatus.DONE) {
      throw new BadRequestException(
        'Cannot change the progress of a task in "done". Move it to another status first.',
      );
    }

    task.progress = progress;
    await task.save();
    return task.populate(POPULATE_USERS);
  }

  async addParticipants(
    id: string,
    { participants }: AddParticipantsDto,
  ): Promise<TaskDocument> {
    await this.usersService.ensureExist(participants);

    // $addToSet acrescenta só quem ainda não participa da tarefa
    const task = await this.taskModel
      .findByIdAndUpdate(
        id,
        { $addToSet: { participants: { $each: participants } } },
        { returnDocument: 'after', runValidators: true },
      )
      .populate(POPULATE_USERS)
      .exec();
    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }
    return task;
  }

  async removeParticipant(id: string, userId: string): Promise<TaskDocument> {
    const task = await this.findDocumentOrFail(id);

    if (!task.participants.some((participant) => participant.equals(userId))) {
      throw new NotFoundException(
        `User with id "${userId}" is not a participant of this task`,
      );
    }
    if (task.participants.length === 1) {
      throw new BadRequestException(
        'A task must have at least one participant',
      );
    }

    // $pull retira da lista só o usuário informado
    await this.taskModel
      .updateOne({ _id: id }, { $pull: { participants: userId } })
      .exec();
    return this.findOne(id);
  }

  private async findDocumentOrFail(id: string): Promise<TaskDocument> {
    const task = await this.taskModel.findById(id).exec();
    if (!task) {
      throw new NotFoundException(`Task with id "${id}" not found`);
    }
    return task;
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
