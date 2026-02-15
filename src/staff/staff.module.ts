import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffController } from './staff.controller';
import { StaffService } from './services/staff.service';
import { StaffMember } from './entities/staff-member.entity';
import { Employee } from './entities/employee.entity';
import { Manager } from './entities/manager.entity';
import { Sales } from './entities/sales.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([StaffMember, Employee, Manager, Sales]),
  ],
  controllers: [StaffController],
  providers: [StaffService],
  exports: [StaffService],
})
export class StaffModule {}
