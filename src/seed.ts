import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { StaffMember } from './staff/entities/staff-member.entity';
import { Employee } from './staff/entities/employee.entity';
import { Manager } from './staff/entities/manager.entity';
import { Sales } from './staff/entities/sales.entity';

async function seed() {
  const dataSource = new DataSource({
    type: 'sqlite',
    database: 'staff.db',
    entities: [StaffMember, Employee, Manager, Sales],
    synchronize: true,
  });

  await dataSource.initialize();
  console.log('Database connected');

  const staffRepository = dataSource.getRepository(StaffMember);

  // Clear existing data
  await staffRepository.clear();
  console.log('Cleared existing data');

  // Create CEO (Manager)
  const ceo = new Manager();
  ceo.name = 'Alice CEO';
  ceo.joinedDate = new Date('2010-01-01');
  ceo.baseSalary = 150000;
  ceo.type = 'manager' as any;
  await staffRepository.save(ceo);
  console.log('Created CEO');

  // Create VP of Sales (Sales)
  const vpSales = new Sales();
  vpSales.name = 'Bob VP Sales';
  vpSales.joinedDate = new Date('2015-01-01');
  vpSales.baseSalary = 100000;
  vpSales.type = 'sales' as any;
  vpSales.supervisor = ceo;
  await staffRepository.save(vpSales);
  console.log('Created VP Sales');

  // Create VP of Engineering (Manager)
  const vpEng = new Manager();
  vpEng.name = 'Carol VP Engineering';
  vpEng.joinedDate = new Date('2015-06-01');
  vpEng.baseSalary = 100000;
  vpEng.type = 'manager' as any;
  vpEng.supervisor = ceo;
  await staffRepository.save(vpEng);
  console.log('Created VP Engineering');

  // Create Sales Manager
  const salesMgr = new Manager();
  salesMgr.name = 'David Sales Manager';
  salesMgr.joinedDate = new Date('2018-01-01');
  salesMgr.baseSalary = 75000;
  salesMgr.type = 'manager' as any;
  salesMgr.supervisor = vpSales;
  await staffRepository.save(salesMgr);
  console.log('Created Sales Manager');

  // Create Engineering Manager
  const engMgr = new Manager();
  engMgr.name = 'Eve Engineering Manager';
  engMgr.joinedDate = new Date('2018-06-01');
  engMgr.baseSalary = 80000;
  engMgr.type = 'manager' as any;
  engMgr.supervisor = vpEng;
  await staffRepository.save(engMgr);
  console.log('Created Engineering Manager');

  // Create Sales Representatives
  const salesRep1 = new Employee();
  salesRep1.name = 'Frank Sales Rep';
  salesRep1.joinedDate = new Date('2020-01-01');
  salesRep1.baseSalary = 55000;
  salesRep1.type = 'employee' as any;
  salesRep1.supervisor = salesMgr;
  await staffRepository.save(salesRep1);

  const salesRep2 = new Employee();
  salesRep2.name = 'Grace Sales Rep';
  salesRep2.joinedDate = new Date('2021-03-15');
  salesRep2.baseSalary = 52000;
  salesRep2.type = 'employee' as any;
  salesRep2.supervisor = salesMgr;
  await staffRepository.save(salesRep2);
  console.log('Created Sales Representatives');

  // Create Engineers
  const engineer1 = new Employee();
  engineer1.name = 'Henry Engineer';
  engineer1.joinedDate = new Date('2019-09-01');
  engineer1.baseSalary = 75000;
  engineer1.type = 'employee' as any;
  engineer1.supervisor = engMgr;
  await staffRepository.save(engineer1);

  const engineer2 = new Employee();
  engineer2.name = 'Iris Engineer';
  engineer2.joinedDate = new Date('2020-06-15');
  engineer2.baseSalary = 72000;
  engineer2.type = 'employee' as any;
  engineer2.supervisor = engMgr;
  await staffRepository.save(engineer2);

  const engineer3 = new Employee();
  engineer3.name = 'Jack Engineer';
  engineer3.joinedDate = new Date('2022-02-01');
  engineer3.baseSalary = 68000;
  engineer3.type = 'employee' as any;
  engineer3.supervisor = engMgr;
  await staffRepository.save(engineer3);
  console.log('Created Engineers');

  console.log('\nSeed data created successfully!');
  console.log('\nCompany Structure:');
  console.log('CEO (Alice)');
  console.log('├── VP Sales (Bob)');
  console.log('│   └── Sales Manager (David)');
  console.log('│       ├── Sales Rep (Frank)');
  console.log('│       └── Sales Rep (Grace)');
  console.log('└── VP Engineering (Carol)');
  console.log('    └── Engineering Manager (Eve)');
  console.log('        ├── Engineer (Henry)');
  console.log('        ├── Engineer (Iris)');
  console.log('        └── Engineer (Jack)');
  console.log('\nTotal Staff: 10 members');

  await dataSource.destroy();
}

seed()
  .then(() => {
    console.log('\nYou can now start the application with: npm start');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Error seeding database:', error);
    process.exit(1);
  });
