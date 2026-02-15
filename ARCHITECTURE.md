# Architecture & Solution Description

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Design Decisions](#design-decisions)
4. [Advantages](#advantages)
5. [Drawbacks](#drawbacks)
6. [Production Readiness](#production-readiness)

## Overview

This is a NestJS-based staff management system that models a company's organizational hierarchy and calculates salaries based on tenure and position in the hierarchy.

### Problem Statement
- Company has staff members: Employees, Managers, and Sales
- Different salary calculation rules for each type
- Hierarchical relationships (supervisors/subordinates)
- Need to calculate salaries at arbitrary points in time

### Solution Approach
- Object-oriented design with inheritance
- Domain-driven design principles
- RESTful API with comprehensive validation
- Test-driven development

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     HTTP Layer (REST API)                    │
│                  Controllers (Swagger Docs)                  │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                    Service Layer                             │
│           Business Logic & Orchestration                     │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                   Domain Layer                               │
│         Entities with Business Logic                         │
│    (Employee, Manager, Sales extends StaffMember)            │
└───────────────────────┬─────────────────────────────────────┘
                        │
┌───────────────────────▼─────────────────────────────────────┐
│                Persistence Layer (TypeORM)                   │
│              Repository Pattern + SQLite                     │
└─────────────────────────────────────────────────────────────┘
```

### Module Structure

```
AppModule (root)
  └── StaffModule
      ├── StaffController (HTTP endpoints)
      ├── StaffService (business logic)
      └── Entities
          ├── StaffMember (abstract)
          ├── Employee
          ├── Manager
          └── Sales
```

### Data Flow

#### Creating a Staff Member
```
HTTP POST /staff
    ↓
StaffController.create()
    ↓
StaffService.create()
    ├── Validate supervisor exists
    ├── Validate supervisor is not Employee
    ├── Create appropriate entity (Employee/Manager/Sales)
    └── Save to database
    ↓
Return created entity
```

#### Calculating Salary
```
HTTP GET /staff/:id/salary?atDate=2025-01-01
    ↓
StaffController.calculateSalary()
    ↓
StaffService.calculateSalary()
    ├── Load staff with deep relations (subordinates tree)
    └── Call entity.calculateSalary(atDate)
        ├── Employee: base + years bonus
        ├── Manager: base + years bonus + 0.5% of subordinates
        └── Sales: base + years bonus + 0.3% of all subordinates
    ↓
Return calculated salary
```

## Design Decisions

### 1. Single Table Inheritance (STI)

**Decision**: Use TypeORM's Single Table Inheritance to store all staff types in one table.

**Rationale**:
- All staff types share common attributes (name, joinedDate, baseSalary)
- Polymorphic queries are simple (no joins needed)
- Easy to implement discriminator-based type checking
- Natural fit for the domain model

**Alternatives Considered**:
- **Class Table Inheritance (CTI)**: Separate tables for each type
  - Rejected: More complex queries, requires joins
- **Concrete Table Inheritance**: Complete separate tables
  - Rejected: Data duplication, difficult to query across types

**Implementation**:
```typescript
@Entity('staff_members')
@TableInheritance({ column: { type: 'varchar', name: 'type' } })
export abstract class StaffMember {
  @Column({ type: 'varchar', length: 20 })
  type: StaffType;
}

@ChildEntity(StaffType.EMPLOYEE)
export class Employee extends StaffMember { }
```

### 2. Domain Logic in Entities

**Decision**: Place salary calculation logic in entity classes.

**Rationale**:
- Domain-driven design principle
- Encapsulation of business rules
- Each entity knows how to calculate its own salary
- Easy to extend with new staff types

**Implementation**:
```typescript
export abstract class StaffMember {
  abstract calculateSalary(atDate?: Date): Promise<number>;
}

export class Manager extends StaffMember {
  async calculateSalary(atDate: Date): Promise<number> {
    // Manager-specific calculation
  }
}
```

### 3. Recursive Hierarchy Loading

**Decision**: Load subordinates with deep relations for salary calculation.

**Rationale**:
- Sales need to access all levels of subordinates
- Ensures accurate calculations
- Simple to implement

**Trade-offs**:
- Performance impact with deep hierarchies
- Many database queries
- Memory consumption with large trees

**Alternative**: Could use recursive CTEs for better performance.

### 4. Validation Strategy

**Decision**: Use class-validator decorators on DTOs + service-level business validation.

**Layers**:
1. **DTO Validation**: Type checking, format validation
2. **Service Validation**: Business rules (e.g., Employee can't be supervisor)

**Example**:
```typescript
// DTO validation
export class CreateStaffMemberDto {
  @IsString()
  name: string;
  
  @IsNumber()
  @Min(0)
  baseSalary: number;
}

// Service validation
async create(dto: CreateStaffMemberDto) {
  if (supervisor.type === StaffType.EMPLOYEE) {
    throw new BadRequestException('Employees cannot have subordinates');
  }
}
```

### 5. Time-Based Calculations

**Decision**: Accept optional `atDate` parameter for all salary calculations.

**Rationale**:
- Requirement: Calculate salary at arbitrary time
- Historical reporting capability
- Flexible for auditing

**Implementation**:
```typescript
async calculateSalary(atDate: Date = new Date()): Promise<number> {
  const yearsWorked = this.getYearsWorked(atDate);
  // ...
}
```

## Advantages

### 1. Clean Code Architecture

**Separation of Concerns**
- Controllers: HTTP handling
- Services: Business orchestration
- Entities: Domain logic
- DTOs: Data validation

**SOLID Principles**
- Single Responsibility: Each class has one job
- Open/Closed: Easy to extend with new staff types
- Liskov Substitution: Child classes can replace parent
- Interface Segregation: Small, focused interfaces
- Dependency Inversion: Depends on abstractions

### 2. Type Safety

**Compile-Time Checking**
```typescript
// TypeScript prevents errors at compile time
const employee: Employee = new Manager(); // Error!
const salary: string = await calculateSalary(1); // Error!
```

**Runtime Validation**
```typescript
// class-validator ensures data integrity
@IsNumber()
baseSalary: number; // Validates incoming data
```

### 3. Testability

 **Unit Tests**: Each component tested in isolation
 **Integration Tests**: Service layer with mocked repository
 **E2E Tests**: Full API testing with real database

**Test Coverage Areas**:
- Salary calculations for each staff type
- Hierarchy relationships
- Edge cases (max bonuses, no subordinates)
- Error handling (not found, invalid supervisor)

### 4. Developer Experience

 **Auto-Generated Documentation**: Swagger UI
 **Type Hints**: Full IntelliSense support
 **Hot Reload**: Fast development iteration
 **Clear Error Messages**: Validation errors are descriptive

### 5. Flexibility

 **Database Agnostic**: Can switch from SQLite to PostgreSQL/MySQL
 **Easy to Extend**: Add new staff types by creating new entity class
 **Configurable**: Environment-based configuration

## Drawbacks

### 1. Performance Issues

 **Problem**: N+1 query problem with deep hierarchies

**Scenario**: Calculating salary for top-level Sales with 100 subordinates across 5 levels
- Result: Hundreds of database queries

**Example**:
```typescript
// Current approach
const staff = await repository.findOne({
  relations: [
    'subordinates',
    'subordinates.subordinates',
    'subordinates.subordinates.subordinates',
    // ...
  ]
});
```

**Impact**:
- Slow response times (>1s for deep hierarchies)
- High database load
- Memory consumption

**Solution**: Use recursive CTEs (Common Table Expressions)
```sql
WITH RECURSIVE subordinates AS (
  SELECT * FROM staff_members WHERE id = ?
  UNION ALL
  SELECT s.* FROM staff_members s
  INNER JOIN subordinates sub ON s.supervisor_id = sub.id
)
SELECT * FROM subordinates;
```

### 2. No Circular Reference Protection

 **Problem**: System doesn't prevent circular supervisor relationships

**Scenario**:
```
A → supervisor of → B
B → supervisor of → C
C → supervisor of → A  ← Creates cycle!
```

**Impact**:
- Infinite loops in salary calculation
- Stack overflow errors
- Data integrity issues

**Solution**: Add validation
```typescript
async validateNoCycle(staffId: number, supervisorId: number) {
  let current = supervisorId;
  const visited = new Set([staffId]);
  
  while (current) {
    if (visited.has(current)) {
      throw new Error('Circular reference detected');
    }
    visited.add(current);
    current = await this.getSuperId(current);
  }
}
```

### 3. Lack of Caching

 **Problem**: Same salary recalculated multiple times

**Scenario**: Manager with 50 subordinates
- Each subordinate calculated individually
- Manager's subordinates calculated again for manager's salary
- No caching between calculations

**Impact**:
- Wasted computation
- Slower response times

**Solution**: Implement caching strategy
```typescript
@Injectable()
export class SalaryCacheService {
  private cache = new Map<string, CacheEntry>();
  
  async getOrCalculate(id: number, date: Date): Promise<number> {
    const key = `${id}-${date.toISOString()}`;
    
    if (this.cache.has(key)) {
      return this.cache.get(key).salary;
    }
    
    const salary = await this.calculate(id, date);
    this.cache.set(key, { salary, timestamp: Date.now() });
    return salary;
  }
}
```

### 4. Limited Query Capabilities

 **Problem**: No pagination, filtering, or sorting

**Impact**:
- Cannot efficiently query large datasets
- No way to filter by salary range, department, etc.
- Poor UX with many staff members

**Solution**: Add query builder
```typescript
async findAll(query: QueryDto) {
  const qb = this.repository.createQueryBuilder('staff');
  
  if (query.type) {
    qb.andWhere('staff.type = :type', { type: query.type });
  }
  
  if (query.minSalary) {
    // Would need to calculate on-the-fly or use materialized view
  }
  
  return qb
    .skip((query.page - 1) * query.limit)
    .take(query.limit)
    .orderBy(`staff.${query.sortBy}`, query.order)
    .getMany();
}
```

### 5. No Transaction Management

 **Problem**: Operations are not atomic

**Scenario**: Transferring employee to new supervisor
1. Remove from old supervisor ✓
2. Add to new supervisor ✗ (error occurs)
Result: Employee has no supervisor

**Solution**: Use transactions
```typescript
async transferEmployee(empId: number, newSuperId: number) {
  await this.connection.transaction(async (manager) => {
    const emp = await manager.findOne(StaffMember, empId);
    const newSuper = await manager.findOne(StaffMember, newSuperId);
    
    // Validate
    this.validateTransfer(emp, newSuper);
    
    // Update (atomic)
    emp.supervisor = newSuper;
    await manager.save(emp);
    
    // Audit log
    await manager.save(new AuditLog({...}));
  });
}
```

### 6. Missing Production Features

 **No Authentication/Authorization**
 **No Audit Logging**
 **No Rate Limiting**
 **No Monitoring/Metrics**
 **No Backup Strategy**
 **No Migration System** (using synchronize: true)

## Production Readiness

### Critical Changes Needed

#### 1. Performance Optimization

**Priority: HIGH**

**Current Issue**: Deep relation loading causes performance problems

**Solutions**:
1. **Implement Caching**
   ```typescript
   @Injectable()
   export class SalaryService {
     constructor(private redis: Redis) {}
     
     async calculateWithCache(id: number, date: Date) {
       const cached = await this.redis.get(`salary:${id}:${date}`);
       if (cached) return JSON.parse(cached);
       
       const salary = await this.calculate(id, date);
       await this.redis.setex(`salary:${id}:${date}`, 3600, JSON.stringify(salary));
       return salary;
     }
   }
   ```

2. **Use Materialized Views**
   ```sql
   CREATE MATERIALIZED VIEW staff_salaries AS
   SELECT 
     id,
     name,
     calculate_salary(id, CURRENT_DATE) as current_salary
   FROM staff_members;
   
   -- Refresh periodically
   REFRESH MATERIALIZED VIEW staff_salaries;
   ```

3. **Optimize Queries with CTEs**
   ```typescript
   async calculateSalaryOptimized(id: number) {
     const result = await this.connection.query(`
       WITH RECURSIVE org_tree AS (
         SELECT id, base_salary, type, joined_date, 0 as level
         FROM staff_members WHERE id = $1
         
         UNION ALL
         
         SELECT s.id, s.base_salary, s.type, s.joined_date, t.level + 1
         FROM staff_members s
         INNER JOIN org_tree t ON s.supervisor_id = t.id
       )
       SELECT * FROM org_tree
     `, [id]);
     
     // Calculate from flat result
   }
   ```

#### 2. Data Integrity

**Priority: HIGH**

1. **Add Constraints**
   ```typescript
   @Entity()
   @Check('base_salary >= 0')
   @Check('joined_date <= CURRENT_DATE')
   export class StaffMember {
     @BeforeInsert()
     @BeforeUpdate()
     async validate() {
       await this.validateNoCycles();
       await this.validateSupervisorType();
     }
   }
   ```

2. **Implement Transactions**
   ```typescript
   async reorganizeDepartment(changes: Change[]) {
     await this.connection.transaction(async (manager) => {
       for (const change of changes) {
         await manager.save(change);
       }
     });
   }
   ```

#### 3. Security

**Priority: HIGH**

1. **Add Authentication**
   ```typescript
   @Controller('staff')
   @UseGuards(JwtAuthGuard)
   export class StaffController {
     @Get(':id/salary')
     @UseGuards(RolesGuard)
     @Roles('admin', 'hr', 'self')
     getSalary(@Param('id') id, @User() user) {
       // Check permissions
     }
   }
   ```

2. **Rate Limiting**
   ```typescript
   @Controller('staff')
   @UseGuards(ThrottlerGuard)
   @Throttle(10, 60) // 10 requests per minute
   export class StaffController {}
   ```

#### 4. Monitoring

**Priority: MEDIUM**

1. **Logging**
   ```typescript
   @Injectable()
   export class StaffService {
     private logger = new Logger(StaffService.name);
     
     async calculateSalary(id: number) {
       const startTime = Date.now();
       try {
         const result = await this.doCalculate(id);
         this.logger.log(`Calculated salary for ${id} in ${Date.now() - startTime}ms`);
         return result;
       } catch (error) {
         this.logger.error(`Failed to calculate salary for ${id}`, error.stack);
         throw error;
       }
     }
   }
   ```

2. **Metrics**
   ```typescript
   import { Counter, Histogram } from 'prom-client';
   
   const salaryCalcDuration = new Histogram({
     name: 'salary_calculation_duration_seconds',
     help: 'Time to calculate salary',
     labelNames: ['staff_type'],
   });
   
   const salaryCalcErrors = new Counter({
     name: 'salary_calculation_errors_total',
     help: 'Total salary calculation errors',
   });
   ```

#### 5. Database Migration

**Priority: HIGH**

**Current**: Using `synchronize: true` (dangerous in production)

**Solution**: Use TypeORM migrations
```bash
# Generate migration
npm run typeorm migration:generate -- -n AddStaffMembers

# Run migrations
npm run typeorm migration:run

# Revert migration
npm run typeorm migration:revert
```

```typescript
export class AddStaffMembers1234567890 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(new Table({
      name: 'staff_members',
      columns: [
        { name: 'id', type: 'int', isPrimary: true, isGenerated: true },
        { name: 'name', type: 'varchar' },
        // ...
      ]
    }));
  }
  
  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('staff_members');
  }
}
```

### Recommended Tech Stack Changes

**Current** → **Production**

- **Database**: SQLite → PostgreSQL (scalability, features)
- **Caching**: None → Redis (performance)
- **Auth**: None → JWT + Passport (security)
- **Logging**: Console → Winston + ELK Stack (observability)
- **Monitoring**: None → Prometheus + Grafana (metrics)
- **API Gateway**: Direct → Kong/nginx (rate limiting, load balancing)

### Deployment Considerations

1. **Environment Configuration**
   ```typescript
   @Module({
     imports: [
       ConfigModule.forRoot({
         envFilePath: `.env.${process.env.NODE_ENV}`,
       }),
     ],
   })
   ```

2. **Health Checks**
   ```typescript
   @Controller('health')
   export class HealthController {
     @Get()
     check() {
       return {
         status: 'ok',
         database: await this.checkDatabase(),
         timestamp: new Date(),
       };
     }
   }
   ```

3. **Graceful Shutdown**
   ```typescript
   async function bootstrap() {
     const app = await NestFactory.create(AppModule);
     app.enableShutdownHooks();
     await app.listen(3000);
   }
   ```

## Conclusion

### Current State
 Functional prototype with core features
 Clean architecture and code organization
 Comprehensive test coverage
 Good documentation

### Production Gaps
 Performance optimization needed
 Security features missing
 Monitoring and observability required
 Data integrity safeguards needed

### Recommendation
This solution is **production-ready as a foundation** but requires the improvements outlined above before handling real-world workloads at scale. The architecture is sound and can support these enhancements without major refactoring.
