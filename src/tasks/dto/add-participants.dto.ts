import { PickType } from '@nestjs/mapped-types';
import { CreateTaskDto } from './create-task.dto';

export class AddParticipantsDto extends PickType(CreateTaskDto, [
  'participants',
] as const) {}
