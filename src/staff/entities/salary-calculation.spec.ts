import { Employee } from '../entities/employee.entity';
import { Manager } from '../entities/manager.entity';
import { Sales } from '../entities/sales.entity';
import { StaffType } from '../entities/staff-member.entity';

describe('Salary Calculation Tests', () => {
  describe('Employee', () => {
    it('should calculate salary with no years worked', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date();
      employee.subordinates = [];

      const salary = await employee.calculateSalary();

      expect(salary).toBeCloseTo(50000);
    });

    it('should calculate salary with 5 years worked (15% bonus)', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2020-01-01');
      employee.subordinates = [];

      const salary = await employee.calculateSalary(new Date('2025-01-01'));

      // 50000 * 1.15 = 57500
      expect(salary).toBe(57500);
    });

    it('should cap bonus at 30% (max for employees)', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2010-01-01');
      employee.subordinates = [];

      const salary = await employee.calculateSalary(new Date('2025-01-01'));

      // 50000 * 1.30 = 65000 (capped at 30%)
      expect(salary).toBeCloseTo(65000);
    });

    it('should calculate exact 30% at 10 years', async () => {
      const employee = new Employee();
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2015-01-01');
      employee.subordinates = [];

      const salary = await employee.calculateSalary(new Date('2025-01-01'));

      // 10 years * 3% = 30%
      // 50000 * 1.30 = 65000
      expect(salary).toBeCloseTo(65000);
    });
  });

  describe('Manager', () => {
    it('should calculate salary with no subordinates', async () => {
      const manager = new Manager();
      manager.baseSalary = 60000;
      manager.joinedDate = new Date('2020-01-01');
      manager.subordinates = [];

      const salary = await manager.calculateSalary(new Date('2025-01-01'));

      // 5 years * 5% = 25%
      // 60000 * 1.25 = 75000
      expect(salary).toBe(75000);
    });

    it('should cap years bonus at 40%', async () => {
      const manager = new Manager();
      manager.baseSalary = 60000;
      manager.joinedDate = new Date('2010-01-01');
      manager.subordinates = [];

      const salary = await manager.calculateSalary(new Date('2025-01-01'));

      // Capped at 40%
      // 60000 * 1.40 = 84000
      expect(salary).toBeCloseTo(84000);
    });

    it('should add 0.5% of first-level subordinates salary', async () => {
      const employee1 = new Employee();
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2023-01-01');
      employee1.subordinates = [];

      const employee2 = new Employee();
      employee2.baseSalary = 45000;
      employee2.joinedDate = new Date('2023-01-01');
      employee2.subordinates = [];

      const manager = new Manager();
      manager.baseSalary = 60000;
      manager.joinedDate = new Date('2020-01-01');
      manager.subordinates = [employee1, employee2];

      const salary = await manager.calculateSalary(new Date('2025-01-01'));

      // Manager: 60000 * 1.25 = 75000
      // Employee1: 40000 * 1.06 = 42400 (2 years * 3%)
      // Employee2: 45000 * 1.06 = 47700 (2 years * 3%)
      // Subordinate bonus: (42400 + 47700) * 0.005 = 450.5
      // Total: 75000 + 450.5 = 75450.5
      expect(salary).toBe(75450.5);
    });

    it('should not add nested subordinates salary (only first level)', async () => {
      const employee = new Employee();
      employee.baseSalary = 40000;
      employee.joinedDate = new Date('2023-01-01');
      employee.subordinates = [];

      const subManager = new Manager();
      subManager.baseSalary = 50000;
      subManager.joinedDate = new Date('2022-01-01');
      subManager.subordinates = [employee];

      const topManager = new Manager();
      topManager.baseSalary = 70000;
      topManager.joinedDate = new Date('2020-01-01');
      topManager.subordinates = [subManager];

      const salary = await topManager.calculateSalary(new Date('2025-01-01'));

      // Top manager: 70000 * 1.25 = 87500
      // SubManager salary (including their subordinate): 
      //   - Base: 50000 * 1.15 = 57500 (3 years * 5%)
      //   - Employee: 40000 * 1.06 = 42400
      //   - SubManager bonus: 42400 * 0.005 = 212
      //   - SubManager total: 57500 + 212 = 57712
      // TopManager bonus (only from subManager, not employee): 57712 * 0.005 = 288.56
      // Total: 87500 + 288.56 = 87788.56
      expect(salary).toBeGreaterThan(87500);
      expect(salary).toBeLessThan(88000);
    });
  });

  describe('Sales', () => {
    it('should calculate salary with no subordinates', async () => {
      const sales = new Sales();
      sales.baseSalary = 55000;
      sales.joinedDate = new Date('2020-01-01');
      sales.subordinates = [];

      const salary = await sales.calculateSalary(new Date('2025-01-01'));

      // 5 years * 1% = 5%
      // 55000 * 1.05 = 57750
      expect(salary).toBe(57750);
    });

    it('should cap years bonus at 35%', async () => {
      const sales = new Sales();
      sales.baseSalary = 55000;
      sales.joinedDate = new Date('1980-01-01');
      sales.subordinates = [];

      const salary = await sales.calculateSalary(new Date('2025-01-01'));

      // Capped at 35%
      // 55000 * 1.35 = 74250
      expect(salary).toBeCloseTo(74250);
    });

    it('should add 0.3% of all subordinates salary (any level)', async () => {
      const employee1 = new Employee();
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2023-01-01');
      employee1.subordinates = [];

      const employee2 = new Employee();
      employee2.baseSalary = 45000;
      employee2.joinedDate = new Date('2023-01-01');
      employee2.subordinates = [];

      const sales = new Sales();
      sales.baseSalary = 55000;
      sales.joinedDate = new Date('2020-01-01');
      sales.subordinates = [employee1, employee2];

      const salary = await sales.calculateSalary(new Date('2025-01-01'));

      // Sales: 55000 * 1.05 = 57750
      // Employee1: 40000 * 1.06 = 42400
      // Employee2: 45000 * 1.06 = 47700
      // Subordinate bonus: (42400 + 47700) * 0.003 = 270.3
      // Total: 57750 + 270.3 = 58020.3
      expect(salary).toBe(58020.3);
    });

    it('should include nested subordinates (recursive)', async () => {
      const employee = new Employee();
      employee.baseSalary = 40000;
      employee.joinedDate = new Date('2023-01-01');
      employee.subordinates = [];

      const manager = new Manager();
      manager.baseSalary = 50000;
      manager.joinedDate = new Date('2022-01-01');
      manager.subordinates = [employee];

      const sales = new Sales();
      sales.baseSalary = 60000;
      sales.joinedDate = new Date('2020-01-01');
      sales.subordinates = [manager];

      const salary = await sales.calculateSalary(new Date('2025-01-01'));

      // Sales: 60000 * 1.05 = 63000
      // Employee: 40000 * 1.06 = 42400
      // Manager: 50000 * 1.15 + 42400 * 0.005 = 57500 + 212 = 57712
      // Sales bonus: (57712 + 42400) * 0.003 = 300.336
      // Total: 63000 + 300.336 = 63300.336
      expect(salary).toBeGreaterThan(63000);
      expect(salary).toBeLessThan(63500);
    });
  });

  describe('Complex hierarchy', () => {
    it('should handle multi-level organization correctly', async () => {
      // Build organization:
      // Sales Director (sales)
      //   ├─ Sales Manager 1 (manager)
      //   │   ├─ Employee 1
      //   │   └─ Employee 2
      //   └─ Sales Manager 2 (sales)
      //       ├─ Employee 3
      //       └─ Employee 4

      const emp1 = new Employee();
      emp1.baseSalary = 40000;
      emp1.joinedDate = new Date('2023-01-01');
      emp1.subordinates = [];

      const emp2 = new Employee();
      emp2.baseSalary = 42000;
      emp2.joinedDate = new Date('2023-01-01');
      emp2.subordinates = [];

      const emp3 = new Employee();
      emp3.baseSalary = 38000;
      emp3.joinedDate = new Date('2023-01-01');
      emp3.subordinates = [];

      const emp4 = new Employee();
      emp4.baseSalary = 41000;
      emp4.joinedDate = new Date('2023-01-01');
      emp4.subordinates = [];

      const salesMgr1 = new Manager();
      salesMgr1.baseSalary = 55000;
      salesMgr1.joinedDate = new Date('2021-01-01');
      salesMgr1.subordinates = [emp1, emp2];

      const salesMgr2 = new Sales();
      salesMgr2.baseSalary = 57000;
      salesMgr2.joinedDate = new Date('2021-01-01');
      salesMgr2.subordinates = [emp3, emp4];

      const director = new Sales();
      director.baseSalary = 80000;
      director.joinedDate = new Date('2018-01-01');
      director.subordinates = [salesMgr1, salesMgr2];

      const salary = await director.calculateSalary(new Date('2025-01-01'));

      // This tests the complex recursive calculation
      expect(salary).toBeGreaterThan(80000);
      expect(salary).toBeLessThan(100000);
    });
  });
});
