import { IsOptional, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../common/decorators/trim.decorator';

export class SocialsDto {
  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  twitter?: string;

  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  instagram?: string;

  @Trim()
  @IsOptional()
  @IsString()
  @MaxLength(50)
  linkedin?: string;
}
