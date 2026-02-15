import { ChildEntity } from 'typeorm';
import { StaffMember, StaffType } from './staff-member.entity';

@ChildEntity(StaffType.MANAGER)
export class Manager extends StaffMember {
  /**
   * Manager salary calculation:
   * Base salary + 5% for each year worked (max 40%) + 0.5% of first-level subordinates salaries
   */
  async calculateSalary(atDate: Date = new Date()): Promise<number> {
    const yearsWorked = this.getYearsWorked(atDate);
    const yearlyBonus = 0.05; // 5%
    const maxBonus = 0.4; // 40%
    const subordinateBonus = 0.005; // 0.5%

    // Calculate base salary with years bonus
    const bonus = Math.min(yearsWorked * yearlyBonus, maxBonus);
    let salary = Number(this.baseSalary) * (1 + bonus);

    // Add bonus from first-level subordinates
    if (this.subordinates && this.subordinates.length > 0) {
      let subordinatesTotalSalary = 0;

      for (const subordinate of this.subordinates) {
        const subordinateSalary = await subordinate.calculateSalary(atDate);
        subordinatesTotalSalary += subordinateSalary;
      }

      salary += subordinatesTotalSalary * subordinateBonus;
    }

    return Math.round(salary * 100) / 100; // Round to 2 decimal places
  }
}
