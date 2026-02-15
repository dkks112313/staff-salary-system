# Quick Start Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn package manager

## Installation

1. **Install dependencies**
```bash
npm install
```

2. **Seed sample data** (optional but recommended)
```bash
npm run seed
```

This creates a sample company hierarchy with 10 staff members.

3. **Start the application**
```bash
npm start
```

The API will be available at `http://localhost:3000`

## Quick Test

### 1. Get all staff members
```bash
curl http://localhost:3000/staff
```

### 2. Calculate a salary
```bash
curl http://localhost:3000/staff/1/salary
```

### 3. Calculate total company salary
```bash
curl http://localhost:3000/staff/total/salary
```

### 4. Create a new employee
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "New Employee",
    "joinDate": "2023-01-15",
    "baseSalary": 50000,
    "type": "employee"
  }'
```

## Running Tests

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:cov
```

## Development Mode

```bash
# Start with hot reload
npm run start:dev
```

## Project Structure

```
src/
├── entities/          # Database entities
│   ├── staff-member.entity.ts
│   ├── employee.entity.ts
│   ├── manager.entity.ts
│   └── sales.entity.ts
├── dto/              # Data transfer objects
├── staff.controller.ts
├── staff.service.ts
├── staff.module.ts
└── main.ts
```

## Next Steps

- Read `API_EXAMPLES.md` for detailed API usage
- Read `SOLUTION.md` for architecture details
- Read `README.md` for complete documentation

## Troubleshooting

**Port already in use?**
```bash
# Change port in src/main.ts or set environment variable
PORT=3001 npm start
```

**Database issues?**
```bash
# Delete and recreate database
rm staff.db
npm run seed
```

**Dependencies not installing?**
```bash
# Clear npm cache
npm cache clean --force
rm -rf node_modules package-lock.json
npm install
```
