import { IsDateString, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class SalaryCalculationDto {
  @ApiPropertyOptional({ 
    example: '2024-12-31',
    description: 'Date for salary calculation. If not provided, current date is used.'
  })
  @IsOptional()
  @IsDateString()
  atDate?: string;
}
