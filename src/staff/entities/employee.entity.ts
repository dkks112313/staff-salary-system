import { ChildEntity } from 'typeorm';
import { StaffMember, StaffType } from './staff-member.entity';

@ChildEntity(StaffType.EMPLOYEE)
export class Employee extends StaffMember {
  /**
   * Employee salary calculation:
   * Base salary + 3% for each year worked (max 30%)
   */
  async calculateSalary(atDate: Date = new Date()): Promise<number> {
    const yearsWorked = this.getYearsWorked(atDate);
    const yearlyBonus = 0.03; // 3%
    const maxBonus = 0.3; // 30%

    const bonus = Math.min(yearsWorked * yearlyBonus, maxBonus);
    const salary = Number(this.baseSalary) * (1 + bonus);

    return Math.round(salary * 100) / 100; // Round to 2 decimal places
  }
}
