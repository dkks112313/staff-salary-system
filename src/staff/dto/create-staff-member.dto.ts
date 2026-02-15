import { IsString, IsDateString, IsNumber, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { StaffType } from '../entities/staff-member.entity';

export class CreateStaffMemberDto {
  @ApiProperty({ example: 'John Doe' })
  @IsString()
  name: string;

  @ApiProperty({ example: '2020-01-15' })
  @IsDateString()
  joinedDate: string;

  @ApiProperty({ example: 50000 })
  @IsNumber()
  baseSalary: number;

  @ApiProperty({ enum: StaffType, example: StaffType.EMPLOYEE })
  @IsEnum(StaffType)
  type: StaffType;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  supervisorId?: number;
}
