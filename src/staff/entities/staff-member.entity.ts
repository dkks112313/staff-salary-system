import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  TableInheritance,
  JoinColumn,
} from 'typeorm';

export enum StaffType {
  EMPLOYEE = 'employee',
  MANAGER = 'manager',
  SALES = 'sales',
}

@Entity('staff_members')
@TableInheritance({ column: { type: 'varchar', name: 'type' } })
export abstract class StaffMember {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ type: 'date' })
  joinedDate: Date;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  baseSalary: number;

  @Column({
    type: 'varchar',
    length: 20,
  })
  type: StaffType;

  @ManyToOne(() => StaffMember, (staff) => staff.subordinates, {
    nullable: true,
    onDelete: 'SET NULL',
  })
  @JoinColumn({ name: 'supervisorId' })
  supervisor: StaffMember;

  @Column({ nullable: true })
  supervisorId: number;

  @OneToMany(() => StaffMember, (staff) => staff.supervisor)
  subordinates: StaffMember[];

  /**
   * Calculate years worked at a specific date
   * Uses full completed years (rounds down)
   */
  getYearsWorked(atDate: Date = new Date()): number {
    const joined = new Date(this.joinedDate);
    const diffTime = atDate.getTime() - joined.getTime();
    const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
    return Math.max(0, Math.floor(diffYears));
  }

  /**
   * Abstract method to calculate salary - must be implemented by child classes
   */
  abstract calculateSalary(atDate?: Date): Promise<number>;
}
