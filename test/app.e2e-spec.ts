import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { StaffType } from '../src/staff/entities/staff-member.entity';

describe('Staff API (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('/staff (POST)', () => {
    it('should create an employee', () => {
      return request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'John Doe',
          joinedDate: '2020-01-15',
          baseSalary: 50000,
          type: StaffType.EMPLOYEE,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body).toHaveProperty('id');
          expect(res.body.name).toBe('John Doe');
          expect(res.body.type).toBe(StaffType.EMPLOYEE);
        });
    });

    it('should create a manager', () => {
      return request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Jane Smith',
          joinedDate: '2019-03-20',
          baseSalary: 70000,
          type: StaffType.MANAGER,
        })
        .expect(201)
        .expect((res) => {
          expect(res.body.type).toBe(StaffType.MANAGER);
        });
    });

    it('should fail with invalid data', () => {
      return request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Invalid',
          joinedDate: 'not-a-date',
          baseSalary: 'not-a-number',
          type: 'invalid-type',
        })
        .expect(400);
    });
  });

  describe('/staff (GET)', () => {
    it('should return all staff members', async () => {
      const response = await request(app.getHttpServer())
        .get('/staff')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBeGreaterThan(0);
    });
  });

  describe('/staff/:id (GET)', () => {
    it('should return a specific staff member', async () => {
      // First create a staff member
      const createResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Test User',
          joinedDate: '2021-01-01',
          baseSalary: 45000,
          type: StaffType.EMPLOYEE,
        });

      const id = createResponse.body.id;

      return request(app.getHttpServer())
        .get(`/staff/${id}`)
        .expect(200)
        .expect((res) => {
          expect(res.body.id).toBe(id);
          expect(res.body.name).toBe('Test User');
        });
    });

    it('should return 404 for non-existent staff member', () => {
      return request(app.getHttpServer()).get('/staff/99999').expect(404);
    });
  });

  describe('/staff/:id/salary (GET)', () => {
    it('should calculate salary for an employee', async () => {
      // Create employee who joined 5 years ago
      const createResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Salary Test Employee',
          joinedDate: '2020-01-01',
          baseSalary: 50000,
          type: StaffType.EMPLOYEE,
        });

      const id = createResponse.body.id;

      const response = await request(app.getHttpServer())
        .get(`/staff/${id}/salary`)
        .query({ atDate: '2025-01-01' })
        .expect(200);

      expect(response.body).toHaveProperty('salary');
      expect(response.body).toHaveProperty('staffId');
      expect(response.body).toHaveProperty('calculatedAt');
      
      // 5 years * 3% = 15% bonus
      // 50000 * 1.15 = 57500
      expect(response.body.salary).toBe(57500);
    });

    it('should calculate salary at current date if not specified', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Current Salary Test',
          joinedDate: new Date().toISOString().split('T')[0],
          baseSalary: 50000,
          type: StaffType.EMPLOYEE,
        });

      const id = createResponse.body.id;

      const response = await request(app.getHttpServer())
        .get(`/staff/${id}/salary`)
        .expect(200);

      // Should be base salary (no years yet)
      expect(response.body.salary).toBe(50000);
    });
  });

  describe('/staff/total-salary (GET)', () => {
    it('should calculate total salary of all staff', async () => {
      const response = await request(app.getHttpServer())
        .get('/staff/total-salary')
        .expect(200);

      expect(response.body).toHaveProperty('totalSalary');
      expect(response.body).toHaveProperty('staffCount');
      expect(response.body).toHaveProperty('breakdown');
      expect(Array.isArray(response.body.breakdown)).toBe(true);
      expect(response.body.totalSalary).toBeGreaterThan(0);
    });
  });

  describe('/staff/:id (PATCH)', () => {
    it('should update a staff member', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Update Test',
          joinedDate: '2021-01-01',
          baseSalary: 45000,
          type: StaffType.EMPLOYEE,
        });

      const id = createResponse.body.id;

      return request(app.getHttpServer())
        .patch(`/staff/${id}`)
        .send({
          name: 'Updated Name',
          baseSalary: 55000,
        })
        .expect(200)
        .expect((res) => {
          expect(res.body.name).toBe('Updated Name');
          expect(Number(res.body.baseSalary)).toBe(55000);
        });
    });
  });

  describe('/staff/:id (DELETE)', () => {
    it('should delete a staff member', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Delete Test',
          joinedDate: '2021-01-01',
          baseSalary: 45000,
          type: StaffType.EMPLOYEE,
        });

      const id = createResponse.body.id;

      await request(app.getHttpServer()).delete(`/staff/${id}`).expect(200);

      // Verify deletion
      await request(app.getHttpServer()).get(`/staff/${id}`).expect(404);
    });
  });

  describe('Hierarchy tests', () => {
    it('should create and calculate salaries for a hierarchy', async () => {
      // Create manager
      const managerResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Manager',
          joinedDate: '2020-01-01',
          baseSalary: 70000,
          type: StaffType.MANAGER,
        });

      const managerId = managerResponse.body.id;

      // Create employees under manager
      await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Employee 1',
          joinedDate: '2022-01-01',
          baseSalary: 40000,
          type: StaffType.EMPLOYEE,
          supervisorId: managerId,
        });

      await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Employee 2',
          joinedDate: '2022-01-01',
          baseSalary: 45000,
          type: StaffType.EMPLOYEE,
          supervisorId: managerId,
        });

      // Calculate manager's salary (should include subordinate bonus)
      const salaryResponse = await request(app.getHttpServer())
        .get(`/staff/${managerId}/salary`)
        .query({ atDate: '2025-01-01' })
        .expect(200);

      // Manager base: 70000 * 1.25 (5 years * 5%) = 87500
      // Employee1: 40000 * 1.09 (3 years * 3%) = 43600
      // Employee2: 45000 * 1.09 = 49050
      // Manager bonus: (43600 + 49050) * 0.005 = 463.25
      // Total: 87500 + 463.25 = 87963.25
      expect(salaryResponse.body.salary).toBeGreaterThan(87500);
      expect(salaryResponse.body.salary).toBeLessThan(88500);
    });

    it('should reject employee as supervisor', async () => {
      // Create employee
      const employeeResponse = await request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Employee Supervisor Test',
          joinedDate: '2020-01-01',
          baseSalary: 50000,
          type: StaffType.EMPLOYEE,
        });

      const employeeId = employeeResponse.body.id;

      // Try to create another staff member with employee as supervisor
      return request(app.getHttpServer())
        .post('/staff')
        .send({
          name: 'Subordinate',
          joinedDate: '2021-01-01',
          baseSalary: 45000,
          type: StaffType.EMPLOYEE,
          supervisorId: employeeId,
        })
        .expect(400);
    });
  });
});
