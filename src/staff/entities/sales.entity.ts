import { ChildEntity } from 'typeorm';
import { StaffMember, StaffType } from './staff-member.entity';

@ChildEntity(StaffType.SALES)
export class Sales extends StaffMember {
  /**
   * Sales salary calculation:
   * Base salary + 1% for each year worked (max 35%) + 0.3% of all subordinates salaries (any level)
   */
  async calculateSalary(atDate: Date = new Date()): Promise<number> {
    const yearsWorked = this.getYearsWorked(atDate);
    const yearlyBonus = 0.01; // 1%
    const maxBonus = 0.35; // 35%
    const subordinateBonus = 0.003; // 0.3%

    // Calculate base salary with years bonus
    const bonus = Math.min(yearsWorked * yearlyBonus, maxBonus);
    let salary = Number(this.baseSalary) * (1 + bonus);

    // Add bonus from all subordinates (recursive)
    if (this.subordinates && this.subordinates.length > 0) {
      const subordinatesTotalSalary = await this.getAllSubordinatesSalary(
        this.subordinates,
        atDate,
      );
      salary += subordinatesTotalSalary * subordinateBonus;
    }

    return Math.round(salary * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Recursively calculate total salary of all subordinates (any level)
   */
  private async getAllSubordinatesSalary(
    subordinates: StaffMember[],
    atDate: Date,
  ): Promise<number> {
    let total = 0;

    for (const subordinate of subordinates) {
      const subordinateSalary = await subordinate.calculateSalary(atDate);
      total += subordinateSalary;

      // Recursively add nested subordinates
      if (subordinate.subordinates && subordinate.subordinates.length > 0) {
        total += await this.getAllSubordinatesSalary(
          subordinate.subordinates,
          atDate,
        );
      }
    }

    return total;
  }
}
