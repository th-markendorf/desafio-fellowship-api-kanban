import { IsOptional, IsString, MaxLength } from 'class-validator';

export class SocialsDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  twitter?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  instagram?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  linkedin?: string;
}