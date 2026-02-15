import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StaffService } from '../services/staff.service';
import { StaffMember, StaffType } from '../entities/staff-member.entity';
import { Employee } from '../entities/employee.entity';
import { Manager } from '../entities/manager.entity';
import { Sales } from '../entities/sales.entity';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('StaffService', () => {
  let service: StaffService;
  let repository: Repository<StaffMember>;

  const mockRepository = {
    create: jest.fn((dto) => dto),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StaffService,
        {
          provide: getRepositoryToken(StaffMember),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<StaffService>(StaffService);
    repository = module.get<Repository<StaffMember>>(
      getRepositoryToken(StaffMember),
    );

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create an employee', async () => {
      const createDto = {
        name: 'John Doe',
        joinedDate: '2020-01-01',
        baseSalary: 50000,
        type: StaffType.EMPLOYEE,
      };

      const employee = new Employee();
      Object.assign(employee, createDto);

      mockRepository.create.mockReturnValue(employee);
      mockRepository.save.mockResolvedValue(employee);

      const result = await service.create(createDto);

      expect(result).toEqual(employee);
      expect(mockRepository.create).toHaveBeenCalled();
      expect(mockRepository.save).toHaveBeenCalledWith(employee);
    });

    it('should throw NotFoundException if supervisor not found', async () => {
      const createDto = {
        name: 'John Doe',
        joinedDate: '2020-01-01',
        baseSalary: 50000,
        type: StaffType.EMPLOYEE,
        supervisorId: 999,
      };

      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.create(createDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException if supervisor is an employee', async () => {
      const supervisor = new Employee();
      supervisor.id = 1;
      supervisor.type = StaffType.EMPLOYEE;

      const createDto = {
        name: 'John Doe',
        joinedDate: '2020-01-01',
        baseSalary: 50000,
        type: StaffType.EMPLOYEE,
        supervisorId: 1,
      };

      mockRepository.findOne.mockResolvedValue(supervisor);

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return all staff members', async () => {
      const staff = [new Employee(), new Manager()];
      mockRepository.find.mockResolvedValue(staff);

      const result = await service.findAll();

      expect(result).toEqual(staff);
      expect(mockRepository.find).toHaveBeenCalledWith({
        relations: ['supervisor', 'subordinates'],
      });
    });
  });

  describe('findOne', () => {
    it('should return a staff member by id', async () => {
      const employee = new Employee();
      employee.id = 1;
      mockRepository.findOne.mockResolvedValue(employee);

      const result = await service.findOne(1);

      expect(result).toEqual(employee);
    });

    it('should throw NotFoundException if staff member not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('calculateSalary', () => {
    it('should calculate employee salary correctly', async () => {
      const employee = new Employee();
      employee.id = 1;
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2020-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.subordinates = [];

      mockRepository.findOne.mockResolvedValue(employee);

      // Employee: base + 3% per year, max 30%
      // 5 years * 3% = 15%
      const expectedSalary = 50000 * 1.15;

      const result = await service.calculateSalary(1, new Date('2025-01-01'));

      expect(result).toBeCloseTo(expectedSalary, 2);
    });

    it('should calculate manager salary with subordinates', async () => {
      const employee1 = new Employee();
      employee1.id = 2;
      employee1.baseSalary = 40000;
      employee1.joinedDate = new Date('2023-01-01');
      employee1.type = StaffType.EMPLOYEE;
      employee1.subordinates = [];

      const employee2 = new Employee();
      employee2.id = 3;
      employee2.baseSalary = 45000;
      employee2.joinedDate = new Date('2023-01-01');
      employee2.type = StaffType.EMPLOYEE;
      employee2.subordinates = [];

      const manager = new Manager();
      manager.id = 1;
      manager.baseSalary = 60000;
      manager.joinedDate = new Date('2020-01-01');
      manager.type = StaffType.MANAGER;
      manager.subordinates = [employee1, employee2];

      mockRepository.findOne.mockResolvedValue(manager);

      const result = await service.calculateSalary(1, new Date('2025-01-01'));

      // Manager: base * 1.25 (5 years * 5%) + 0.5% of subordinates
      // Employee1: 40000 * 1.06 = 42400 (2 years * 3%)
      // Employee2: 45000 * 1.06 = 47700 (2 years * 3%)
      // Manager: 60000 * 1.25 + (42400 + 47700) * 0.005 = 75000 + 450.5 = 75450.5

      expect(result).toBeGreaterThan(75000);
      expect(result).toBeLessThan(76000);
    });
  });

  describe('calculateTotalSalary', () => {
    it('should calculate total salary of all staff members', async () => {
      const employee = new Employee();
      employee.id = 1;
      employee.baseSalary = 50000;
      employee.joinedDate = new Date('2020-01-01');
      employee.type = StaffType.EMPLOYEE;
      employee.name = 'John Doe';
      employee.subordinates = [];

      const manager = new Manager();
      manager.id = 2;
      manager.baseSalary = 60000;
      manager.joinedDate = new Date('2020-01-01');
      manager.type = StaffType.MANAGER;
      manager.name = 'Jane Smith';
      manager.subordinates = [];

      mockRepository.find.mockResolvedValue([employee, manager]);

      const result = await service.calculateTotalSalary(new Date('2025-01-01'));

      expect(result.staffCount).toBe(2);
      expect(result.totalSalary).toBeGreaterThan(0);
      expect(result.breakdown).toHaveLength(2);
    });
  });
});
