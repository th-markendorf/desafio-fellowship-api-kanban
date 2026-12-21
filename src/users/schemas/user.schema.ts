import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

@Schema({ _id: false })
export class Socials {
  @Prop({ trim: true })
  twitter?: string;

  @Prop({ trim: true })
  instagram?: string;

  @Prop({ trim: true })
  linkedin?: string;
}

export const SocialsSchema = SchemaFactory.createForClass(Socials);

@Schema({ timestamps: true })
export class User {
  @Prop({ required: true, trim: true })
  firstName: string;

  @Prop({ required: true, trim: true })
  lastName: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  email: string;

  @Prop({ required: true, unique: true, trim: true, lowercase: true })
  username: string;

  @Prop({ trim: true })
  jobTitle?: string;

  @Prop({ trim: true })
  avatarUrl?: string;

  @Prop({ type: SocialsSchema })
  socials?: Socials;
}

export type UserDocument = HydratedDocument<User>;
export const UserSchema = SchemaFactory.createForClass(User);
