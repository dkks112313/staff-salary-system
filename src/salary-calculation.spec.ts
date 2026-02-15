import { Employee } from './staff/entities/employee.entity';
import { Manager } from './staff/entities/manager.entity';
import { Sales } from './staff/entities/sales.entity';
import { StaffType } from './staff/entities/staff-member.entity';

describe('Salary Calculation Integration Tests', () => {
  describe('Employee Salary', () => {
    it('should calculate salary with 0 years experience', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2025-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await employee.calculateSalary(atDate);

      expect(salary).toBe(50000); // No bonus
    });

    it('should calculate salary with 3 years experience', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2022-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await employee.calculateSalary(atDate);

      expect(salary).toBe(54500); // 50000 + 9% (3 years * 3%)
    });

    it('should calculate salary with 10 years experience (capped at 30%)', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2015-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await employee.calculateSalary(atDate);

      expect(salary).toBe(65000); // 50000 + 30% (capped)
    });

    it('should calculate salary with 15 years experience (still capped at 30%)', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2010-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await employee.calculateSalary(atDate);

      expect(salary).toBe(65000); // Still capped at 30%
    });
  });

  describe('Manager Salary', () => {
    it('should calculate salary with no subordinates', async () => {
      const manager = new Manager();
      manager.baseSalary = 70000;
      manager.joinedDate = new Date('2020-01-01');
      manager.type = StaffType.MANAGER;
      manager.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await manager.calculateSalary(atDate);

      expect(salary).toBe(87500); // 70000 + 25% (5 years * 5%)
    });

    it('should calculate salary with subordinates', async () => {
      const manager = new Manager();
      manager.baseSalary = 70000;
      manager.joinedDate = new Date('2020-01-01');
      manager.type = StaffType.MANAGER;

      const employee1 = new Employee();
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2020-01-01');
      employee1.type = StaffType.EMPLOYEE;
      employee1.subordinates = [];

      const employee2 = new Employee();
      employee2.baseSalary = 45000;
      employee2.joinedDate = new Date('2020-01-01');
      employee2.type = StaffType.EMPLOYEE;
      employee2.subordinates = [];

      manager.subordinates = [employee1, employee2];

      const atDate = new Date('2025-01-01');
      const salary = await manager.calculateSalary(atDate);

      // Manager: 70000 * 1.25 = 87500
      // Employee1: 40000 * 1.15 = 46000
      // Employee2: 45000 * 1.15 = 51750
      // Bonus: (46000 + 51750) * 0.005 = 488.75
      // Total: 87500 + 488.75 = 87988.75
      expect(salary).toBe(87988.75);
    });

    it('should cap manager years bonus at 40%', async () => {
      const manager = new Manager();
      manager.baseSalary = 70000;
      manager.joinedDate = new Date('2010-01-01');
      manager.type = StaffType.MANAGER;
      manager.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await manager.calculateSalary(atDate);

      expect(salary).toBe(98000); // 70000 + 40% (capped at 8+ years)
    });
  });

  describe('Sales Salary', () => {
    it('should calculate salary with no subordinates', async () => {
      const sales = new Sales();
      sales.baseSalary = 60000;
      sales.joinedDate = new Date('2020-01-01');
      sales.type = StaffType.SALES;
      sales.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await sales.calculateSalary(atDate);

      expect(salary).toBe(63000); // 60000 + 5% (5 years * 1%)
    });

    it('should calculate salary with first level subordinates', async () => {
      const sales = new Sales();
      sales.baseSalary = 60000;
      sales.joinedDate = new Date('2020-01-01');
      sales.type = StaffType.SALES;

      const employee1 = new Employee();
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2020-01-01');
      employee1.type = StaffType.EMPLOYEE;
      employee1.subordinates = [];

      sales.subordinates = [employee1];

      const atDate = new Date('2025-01-01');
      const salary = await sales.calculateSalary(atDate);

      // Sales: 60000 * 1.05 = 63000
      // Employee1: 40000 * 1.15 = 46000
      // Bonus: 46000 * 0.003 = 138
      // Total: 63000 + 138 = 63138
      expect(salary).toBe(63138);
    });

    it('should calculate salary with multi-level subordinates', async () => {
      const sales = new Sales();
      sales.baseSalary = 60000;
      sales.joinedDate = new Date('2020-01-01');
      sales.type = StaffType.SALES;

      const manager = new Manager();
      manager.baseSalary = 50000;
      manager.joinedDate = new Date('2020-01-01');
      manager.type = StaffType.MANAGER;

      const employee = new Employee();
      employee.baseSalary = 40000;
      employee.joinedDate = new Date('2020-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      manager.subordinates = [employee];
      sales.subordinates = [manager];

      const atDate = new Date('2025-01-01');
      const salary = await sales.calculateSalary(atDate);

      // Sales: 60000 * 1.05 = 63000
      // Employee: 40000 * 1.15 = 46000
      // Manager: 50000 * 1.25 + 46000 * 0.005 = 62500 + 230 = 62730
      // Bonus: (62730 + 46000) * 0.003 = 326.19
      // Total: 63000 + 326.19 = 63326.19
      expect(salary).toBe(63326.19);
    });

    it('should cap sales years bonus at 35%', async () => {
      const sales = new Sales();
      sales.baseSalary = 60000;
      sales.joinedDate = new Date('1980-01-01');
      sales.type = StaffType.SALES;
      sales.subordinates = [];

      const atDate = new Date('2025-01-01');
      const salary = await sales.calculateSalary(atDate);

      expect(salary).toBe(81000); // 60000 + 35% (capped)
    });
  });

  describe('Complex Hierarchy', () => {
    it('should calculate salaries correctly in a complex hierarchy', async () => {
      const employee1 = new Employee();
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2022-01-01');
      employee1.subordinates = [];

      const employee2 = new Employee();
      employee2.baseSalary = 42000;
      employee2.joinedDate = new Date('2022-01-01');
      employee2.subordinates = [];

      const employee3 = new Employee();
      employee3.baseSalary = 38000;
      employee3.joinedDate = new Date('2022-01-01');
      employee3.subordinates = [];

      const manager1 = new Manager();
      manager1.baseSalary = 55000;
      manager1.joinedDate = new Date('2021-01-01');
      manager1.subordinates = [employee1, employee2];

      const manager2 = new Manager();
      manager2.baseSalary = 57000;
      manager2.joinedDate = new Date('2021-01-01');
      manager2.subordinates = [employee3];

      const director = new Sales();
      director.baseSalary = 80000;
      director.joinedDate = new Date('2018-01-01');
      director.subordinates = [manager1, manager2];

      const atDate = new Date('2025-01-01');

      const emp1Salary = await employee1.calculateSalary(atDate);
      const emp2Salary = await employee2.calculateSalary(atDate);
      const emp3Salary = await employee3.calculateSalary(atDate);
      
      // 3 years * 3% = 9%
      expect(emp1Salary).toBe(43600); // 40000 * 1.09
      expect(emp2Salary).toBe(45780); // 42000 * 1.09
      expect(emp3Salary).toBe(41420); // 38000 * 1.09

      const directorSalary = await director.calculateSalary(atDate);
      
      // Director should have salary > base
      expect(directorSalary).toBeGreaterThan(80000);
    });
  });
});
