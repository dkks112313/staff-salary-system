import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StaffMember, StaffType } from '../entities/staff-member.entity';
import { Employee } from '../entities/employee.entity';
import { Manager } from '../entities/manager.entity';
import { Sales } from '../entities/sales.entity';
import { CreateStaffMemberDto } from '../dto/create-staff-member.dto';
import { UpdateStaffMemberDto } from '../dto/update-staff-member.dto';

@Injectable()
export class StaffService {
  constructor(
    @InjectRepository(StaffMember)
    private staffRepository: Repository<StaffMember>,
  ) {}

  /**
   * Create a new staff member
   */
  async create(createStaffMemberDto: CreateStaffMemberDto): Promise<StaffMember> {
    const { type, supervisorId, ...data } = createStaffMemberDto;

    // Validate supervisor if provided
    if (supervisorId) {
      const supervisor = await this.staffRepository.findOne({
        where: { id: supervisorId },
      });

      if (!supervisor) {
        throw new NotFoundException(`Supervisor with ID ${supervisorId} not found`);
      }

      // Employees cannot be supervisors
      if (supervisor.type === StaffType.EMPLOYEE) {
        throw new BadRequestException('Employees cannot have subordinates');
      }
    }

    // Create appropriate entity based on type
    let staff: StaffMember;
    switch (type) {
      case StaffType.EMPLOYEE:
        staff = this.staffRepository.create({
          ...data,
          type,
          supervisorId,
        }) as StaffMember;
        break;
      case StaffType.MANAGER:
        staff = this.staffRepository.create({
          ...data,
          type,
          supervisorId,
        }) as StaffMember;
        break;
      case StaffType.SALES:
        staff = this.staffRepository.create({
          ...data,
          type,
          supervisorId,
        }) as StaffMember;
        break;
      default:
        throw new BadRequestException('Invalid staff type');
    }

    return this.staffRepository.save(staff);
  }

  /**
   * Find all staff members
   */
  async findAll(): Promise<StaffMember[]> {
    return this.staffRepository.find({
      relations: ['supervisor', 'subordinates'],
    });
  }

  /**
   * Find one staff member by ID
   */
  async findOne(id: number): Promise<StaffMember> {
    const staff = await this.staffRepository.findOne({
      where: { id },
      relations: ['supervisor', 'subordinates'],
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with ID ${id} not found`);
    }

    return staff;
  }

  /**
   * Update a staff member
   */
  async update(
    id: number,
    updateStaffMemberDto: UpdateStaffMemberDto,
  ): Promise<StaffMember> {
    const staff = await this.findOne(id);

    // Validate supervisor if being updated
    if (updateStaffMemberDto.supervisorId) {
      const supervisor = await this.staffRepository.findOne({
        where: { id: updateStaffMemberDto.supervisorId },
      });

      if (!supervisor) {
        throw new NotFoundException(
          `Supervisor with ID ${updateStaffMemberDto.supervisorId} not found`,
        );
      }

      if (supervisor.type === StaffType.EMPLOYEE) {
        throw new BadRequestException('Employees cannot have subordinates');
      }
    }

    Object.assign(staff, updateStaffMemberDto);
    return this.staffRepository.save(staff);
  }

  /**
   * Remove a staff member
   */
  async remove(id: number): Promise<void> {
    const staff = await this.findOne(id);
    await this.staffRepository.remove(staff);
  }

  /**
   * Calculate salary for a specific staff member at a given date
   */
  async calculateSalary(id: number, atDate?: Date): Promise<number> {
    const staff = await this.staffRepository.findOne({
      where: { id },
      relations: this.getRelationsForSalaryCalculation(),
    });

    if (!staff) {
      throw new NotFoundException(`Staff member with ID ${id} not found`);
    }

    return staff.calculateSalary(atDate);
  }

  /**
   * Calculate total salary of all staff members
   */
  async calculateTotalSalary(atDate?: Date): Promise<{
    totalSalary: number;
    staffCount: number;
    breakdown: Array<{ id: number; name: string; type: string; salary: number }>;
  }> {
    const allStaff = await this.staffRepository.find({
      relations: this.getRelationsForSalaryCalculation(),
    });

    let totalSalary = 0;
    const breakdown = [];

    for (const staff of allStaff) {
      const salary = await staff.calculateSalary(atDate);
      totalSalary += salary;
      breakdown.push({
        id: staff.id,
        name: staff.name,
        type: staff.type,
        salary,
      });
    }

    return {
      totalSalary: Math.round(totalSalary * 100) / 100,
      staffCount: allStaff.length,
      breakdown,
    };
  }

  /**
   * Get deep relations needed for salary calculation
   */
  private getRelationsForSalaryCalculation(): string[] {
    // We need to load subordinates recursively for proper salary calculation
    return [
      'subordinates',
      'subordinates.subordinates',
      'subordinates.subordinates.subordinates',
      'subordinates.subordinates.subordinates.subordinates',
      'subordinates.subordinates.subordinates.subordinates.subordinates',
    ];
  }
}
