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

    if (socials) {
      for (const [network, handle] of Object.entries(socials)) {
        changes[`socials.${network}`] = handle;
      }
    }

    try {
      const user = await this.userModel
        .findByIdAndUpdate(id, changes, {
          returnDocument: 'after',
          runValidators: true,
        })
        .exec();
      if (!user) {
        throw new NotFoundException(`User with id "${id}" not found`);
      }
      return user;
    } catch (error) {
      this.handleDuplicateKey(error);
    }
  }

  async ensureExist(ids: string[]): Promise<void> {
    const uniqueIds = [...new Set(ids)];
    const found = await this.userModel
      .find({ _id: { $in: uniqueIds } })
      .select('_id')
      .lean()
      .exec();

    if (found.length !== uniqueIds.length) {
      const foundIds = new Set(found.map((user) => user._id.toString()));
      const missingIds = uniqueIds.filter((id) => !foundIds.has(id));
      throw new NotFoundException(
        `User(s) not found: ${missingIds.join(', ')}`,
      );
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
