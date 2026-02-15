import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { StaffService } from './services/staff.service';
import { CreateStaffMemberDto } from './dto/create-staff-member.dto';
import { UpdateStaffMemberDto } from './dto/update-staff-member.dto';
import { SalaryCalculationDto } from './dto/salary-calculation.dto';

@ApiTags('staff')
@Controller('staff')
export class StaffController {
  constructor(private readonly staffService: StaffService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new staff member' })
  @ApiResponse({ status: 201, description: 'Staff member created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  create(@Body() createStaffMemberDto: CreateStaffMemberDto) {
    return this.staffService.create(createStaffMemberDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all staff members' })
  @ApiResponse({ status: 200, description: 'Return all staff members' })
  findAll() {
    return this.staffService.findAll();
  }

  @Get('total-salary')
  @ApiOperation({ summary: 'Calculate total salary of all staff members' })
  @ApiResponse({ 
    status: 200, 
    description: 'Return total salary with breakdown',
    schema: {
      type: 'object',
      properties: {
        totalSalary: { type: 'number', example: 500000 },
        staffCount: { type: 'number', example: 10 },
        breakdown: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'number' },
              name: { type: 'string' },
              type: { type: 'string' },
              salary: { type: 'number' },
            },
          },
        },
      },
    },
  })
  async calculateTotalSalary(@Query() query: SalaryCalculationDto) {
    const atDate = query.atDate ? new Date(query.atDate) : undefined;
    return this.staffService.calculateTotalSalary(atDate);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a staff member by ID' })
  @ApiResponse({ status: 200, description: 'Return staff member' })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.staffService.findOne(id);
  }

  @Get(':id/salary')
  @ApiOperation({ summary: 'Calculate salary for a staff member' })
  @ApiResponse({ 
    status: 200, 
    description: 'Return calculated salary',
    schema: {
      type: 'object',
      properties: {
        staffId: { type: 'number' },
        salary: { type: 'number' },
        calculatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async calculateSalary(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: SalaryCalculationDto,
  ) {
    const atDate = query.atDate ? new Date(query.atDate) : new Date();
    const salary = await this.staffService.calculateSalary(id, atDate);
    
    return {
      staffId: id,
      salary,
      calculatedAt: atDate.toISOString(),
    };
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update a staff member' })
  @ApiResponse({ status: 200, description: 'Staff member updated successfully' })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateStaffMemberDto: UpdateStaffMemberDto,
  ) {
    return this.staffService.update(id, updateStaffMemberDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a staff member' })
  @ApiResponse({ status: 200, description: 'Staff member deleted successfully' })
  @ApiResponse({ status: 404, description: 'Staff member not found' })
  async remove(@Param('id', ParseIntPipe) id: number) {
    await this.staffService.remove(id);
    return { message: 'Staff member deleted successfully' };
  }
}
