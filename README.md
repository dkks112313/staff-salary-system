# Staff Salary System

A NestJS application for managing company staff members and calculating their salaries based on tenure and organizational hierarchy.

## Overview

This system manages three types of staff members (Employee, Manager, Sales) with different salary calculation rules. It supports hierarchical organization structures and provides REST API endpoints for CRUD operations and salary calculations.

## Features

- Create, read, update, and delete staff members
- Support for three staff types: Employee, Manager, Sales
- Hierarchical organization structure (supervisors/subordinates)
- Dynamic salary calculation based on:
  - Years of service
  - Staff type
  - Subordinates' salaries (for managers and sales)
- Calculate individual or total company salary at any point in time
- SQLite database for persistence
- Swagger API documentation
- Comprehensive unit and E2E tests

## Installation

```bash
# Install dependencies
npm install
```

## Running the Application

```bash
# Development mode
npm run start:dev

# Production mode
npm run build
npm run start:prod
```

The application will start on `http://localhost:3000`

## API Documentation

Once running, access Swagger documentation at: `http://localhost:3000/api`

### Key Endpoints

- `POST /staff` - Create a new staff member
- `GET /staff` - Get all staff members
- `GET /staff/:id` - Get a specific staff member
- `GET /staff/:id/salary?atDate=YYYY-MM-DD` - Calculate salary for a staff member
- `GET /staff/total-salary?atDate=YYYY-MM-DD` - Calculate total company salary
- `PATCH /staff/:id` - Update a staff member
- `DELETE /staff/:id` - Delete a staff member

## Testing

```bash
# Unit tests
npm test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

## Architecture

### Design Pattern: Single Table Inheritance

The application uses TypeORM's Single Table Inheritance (STI) pattern to represent different staff types:

```
StaffMember (abstract base class)
├── Employee
├── Manager
└── Sales
```

All staff types are stored in a single `staff_members` table with a `type` discriminator column.

### Layer Structure

```
src/
├── staff/
│   ├── entities/          # Domain models
│   │   ├── staff-member.entity.ts (base)
│   │   ├── employee.entity.ts
│   │   ├── manager.entity.ts
│   │   └── sales.entity.ts
│   ├── dto/              # Data Transfer Objects
│   │   ├── create-staff-member.dto.ts
│   │   ├── update-staff-member.dto.ts
│   │   └── salary-calculation.dto.ts
│   ├── services/         # Business logic
│   │   └── staff.service.ts
│   ├── staff.controller.ts
│   └── staff.module.ts
├── app.module.ts
└── main.ts
```

### Key Design Decisions

#### 1. Inheritance Strategy
- **Chosen**: Single Table Inheritance (STI)
- **Rationale**: 
  - All staff types share common attributes
  - Simplifies queries (no joins needed)
  - Natural fit for polymorphic behavior
- **Trade-off**: Table may have unused columns for some types

#### 2. Salary Calculation Algorithm
- **Approach**: Recursive calculation with eager loading
- **Implementation**:
  - Each entity implements its own `calculateSalary()` method
  - Subordinates are loaded with deep relations
  - Calculations cascade down the hierarchy
- **Time Complexity**: O(n) where n is the number of subordinates in the hierarchy

#### 3. Data Model

**StaffMember (Base)**
- `id`: Primary key
- `name`: Staff member name
- `joinedDate`: Date when joined the company
- `baseSalary`: Base salary amount
- `type`: Discriminator (employee/manager/sales)
- `supervisorId`: Foreign key to supervisor
- `subordinates`: One-to-many relation

### Salary Calculation Rules

#### Employee
```
Salary = baseSalary × (1 + min(yearsWorked × 0.03, 0.30))
```
- 3% per year, max 30%

#### Manager
```
Salary = baseSalary × (1 + min(yearsWorked × 0.05, 0.40)) 
       + (sum of first-level subordinates' salaries × 0.005)
```
- 5% per year, max 40%
- Plus 0.5% of direct subordinates' salaries

#### Sales
```
Salary = baseSalary × (1 + min(yearsWorked × 0.01, 0.35))
       + (sum of all subordinates' salaries × 0.003)
```
- 1% per year, max 35%
- Plus 0.3% of ALL subordinates' salaries (recursive)

## Advantages

### 1. **Clean Architecture**
- Clear separation of concerns (Controllers, Services, Entities)
- Business logic encapsulated in entities
- Easy to test and maintain

### 2. **Type Safety**
- Full TypeScript support
- Compile-time type checking
- DTOs with validation decorators

### 3. **Scalability**
- Modular structure allows easy feature additions
- Service layer can be extracted to microservices
- Database-agnostic (TypeORM supports multiple databases)

### 4. **Maintainability**
- Well-documented code
- Comprehensive test coverage
- Swagger documentation auto-generated from code

### 5. **Flexibility**
- Salary can be calculated at any point in time
- Easy to add new staff types
- Hierarchical relationships are flexible

## Limitations & Potential Improvements

### Current Limitations

1. **Performance Concerns**
   - **Issue**: Deep relation loading for salary calculation can be slow with large hierarchies
   - **Impact**: O(n) database queries for n levels in hierarchy
   
2. **Circular Dependency Risk**
   - **Issue**: No validation to prevent circular supervisor relationships
   - **Impact**: Could cause infinite loops in salary calculation

3. **Concurrent Modifications**
   - **Issue**: No optimistic locking
   - **Impact**: Race conditions when updating salaries

4. **Limited Query Capabilities**
   - **Issue**: No filtering, sorting, or pagination
   - **Impact**: Performance issues with large datasets

5. **Data Integrity**
   - **Issue**: No transaction management for complex operations
   - **Impact**: Partial updates possible in error scenarios

### Improvements for Production

#### 1. Performance Optimization
- Implement caching for frequently calculated salaries
- Use materialized views for reporting
- Replace deep relation loading with recursive CTEs
- Add database indexes on frequently queried columns

#### 2. Data Integrity
- Add circular reference validation
- Implement optimistic locking for concurrent updates
- Use transactions for multi-step operations
- Add database constraints

#### 3. Advanced Features
- Pagination and filtering for large datasets
- Audit logging for all changes
- Salary history tracking
- Bulk operations support

#### 4. Security
- Authentication and authorization
- Role-based access control
- Input sanitization
- Rate limiting

#### 5. Monitoring
- Application logging
- Performance metrics
- Error tracking
- Health checks

#### 6. Database
- Switch to PostgreSQL/MySQL for production
- Implement proper migrations
- Connection pooling
- Backup and recovery strategy

## Technology Stack

- **Framework**: NestJS 10.x
- **Language**: TypeScript 5.x
- **ORM**: TypeORM 0.3.x
- **Database**: SQLite 3 (can be easily switched to PostgreSQL/MySQL)
- **Testing**: Jest
- **API Documentation**: Swagger/OpenAPI
- **Validation**: class-validator

## Example Usage

### Creating a Staff Hierarchy

```bash
# Create a manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Manager",
    "joinedDate": "2020-01-01",
    "baseSalary": 70000,
    "type": "manager"
  }'
# Returns: { "id": 1, ... }

# Create employees under the manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice Employee",
    "joinedDate": "2022-06-15",
    "baseSalary": 45000,
    "type": "employee",
    "supervisorId": 1
  }'

# Calculate manager's salary
curl http://localhost:3000/staff/1/salary?atDate=2025-01-01
```

## License

MIT
