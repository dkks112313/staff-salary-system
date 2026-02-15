import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { StaffModule } from './staff/staff.module';
import { StaffMember } from './staff/entities/staff-member.entity';
import { Employee } from './staff/entities/employee.entity';
import { Manager } from './staff/entities/manager.entity';
import { Sales } from './staff/entities/sales.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'staff.db',
      entities: [StaffMember, Employee, Manager, Sales],
      synchronize: true, // Set to false in production
      logging: false,
    }),
    StaffModule,
  ],
})
export class AppModule {}
