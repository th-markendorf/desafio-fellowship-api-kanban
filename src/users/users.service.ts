import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, mongo } from 'mongoose';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { User, UserDocument } from './schemas/user.schema';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserDocument> {
    try {
      return await this.userModel.create(createUserDto);
    } catch (error) {
      this.handleDuplicateKey(error);
    }
  }

  async findAll(): Promise<UserDocument[]> {
    return this.userModel.find().exec();
  }

  async findOne(id: string): Promise<UserDocument> {
    const user = await this.userModel.findById(id).exec();
    if (!user) {
      throw new NotFoundException(`User with id "${id}" not found`);
    }
    return user;
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserDocument> {
    const { socials, ...fields } = updateUserDto;
    const changes: Record<string, unknown> = { ...fields };

    // Atualiza cada rede social individualmente, sem apagar as que não vieram
    if (socials) {
      for (const [network, handle] of Object.entries(socials)) {
        changes[`socials.${network}`] = handle;
      }
    }

    try {
      const user = await this.userModel
        .findByIdAndUpdate(id, changes, { new: true, runValidators: true })
        .exec();
      if (!user) {
        throw new NotFoundException(`User with id "${id}" not found`);
      }
      return user;
    } catch (error) {
      this.handleDuplicateKey(error);
    }
  }

  private handleDuplicateKey(error: unknown): never {
    if (error instanceof mongo.MongoServerError && error.code === 11000) {
      const field = Object.keys(error.keyValue ?? {})[0] ?? 'field';
      throw new ConflictException(`${field} is already in use`);
    }
    throw error;
  }
}
