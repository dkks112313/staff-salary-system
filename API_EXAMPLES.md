# API Usage Examples

This file contains example HTTP requests for testing the Staff Salary Management System.

## Prerequisites
- Application running on `http://localhost:3000`
- Use tools like `curl`, Postman, or any HTTP client

---

## 1. Create Staff Members

### Create CEO (Manager)
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Alice CEO",
    "joinDate": "2015-01-01",
    "baseSalary": 100000,
    "type": "manager"
  }'
```

### Create Sales Director (Sales)
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bob Sales Director",
    "joinDate": "2018-06-15",
    "baseSalary": 80000,
    "type": "sales",
    "supervisorId": 1
  }'
```

### Create Manager
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Carol Manager",
    "joinDate": "2020-03-20",
    "baseSalary": 70000,
    "type": "manager",
    "supervisorId": 2
  }'
```

### Create Employees
```bash
# Employee 1
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "David Employee",
    "joinDate": "2021-09-01",
    "baseSalary": 50000,
    "type": "employee",
    "supervisorId": 3
  }'

# Employee 2
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Eve Employee",
    "joinDate": "2022-02-14",
    "baseSalary": 55000,
    "type": "employee",
    "supervisorId": 3
  }'
```

---

## 2. Query Staff Members

### Get All Staff Members
```bash
curl http://localhost:3000/staff
```

### Get Specific Staff Member
```bash
curl http://localhost:3000/staff/1
```

---

## 3. Calculate Salaries

### Calculate Individual Salary (Current Date)
```bash
curl http://localhost:3000/staff/1/salary
```

### Calculate Individual Salary (Specific Date)
```bash
curl http://localhost:3000/staff/1/salary?atDate=2025-12-31
```

### Calculate Total Company Salary
```bash
curl http://localhost:3000/staff/total/salary
```

### Calculate Total Company Salary (Future Date)
```bash
curl http://localhost:3000/staff/total/salary?atDate=2026-06-30
```

---

## 4. Update Hierarchy

### Change Supervisor
```bash
curl -X POST http://localhost:3000/staff/4/supervisor \
  -H "Content-Type: application/json" \
  -d '{
    "supervisorId": 2
  }'
```

---

## 5. Test Scenarios

### Scenario 1: Simple Employee
**Setup**: Employee with 5 years tenure
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Employee",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee"
  }'

# Calculate salary
curl "http://localhost:3000/staff/6/salary?atDate=2025-01-01"

# Expected: 50000 + 15% = 57500
```

### Scenario 2: Manager with Subordinates
**Setup**: Manager with 2 employees
```bash
# Create manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Manager",
    "joinDate": "2020-01-01",
    "baseSalary": 70000,
    "type": "manager"
  }'

# Create employee 1 under manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sub Employee 1",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee",
    "supervisorId": 7
  }'

# Create employee 2 under manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Sub Employee 2",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee",
    "supervisorId": 7
  }'

# Calculate manager salary
curl "http://localhost:3000/staff/7/salary?atDate=2025-01-01"

# Expected calculation:
# Manager base: 70000 * 1.25 = 87500
# Employee1: 50000 * 1.15 = 57500
# Employee2: 50000 * 1.15 = 57500
# Subordinate bonus: (57500 + 57500) * 0.005 = 575
# Total: 87500 + 575 = 88075
```

### Scenario 3: Maximum Bonus Cap
**Setup**: Employee with 15+ years tenure
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Senior Employee",
    "joinDate": "2005-01-01",
    "baseSalary": 50000,
    "type": "employee"
  }'

# Calculate salary
curl "http://localhost:3000/staff/10/salary?atDate=2025-01-01"

# Expected: 50000 * 1.30 = 65000 (capped at 30%)
```

### Scenario 4: Sales with Multi-Level Hierarchy
**Setup**: Sales person → Manager → Employee
```bash
# Create sales person
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Top Sales",
    "joinDate": "2015-01-01",
    "baseSalary": 80000,
    "type": "sales"
  }'

# Create manager under sales
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Middle Manager",
    "joinDate": "2018-01-01",
    "baseSalary": 70000,
    "type": "manager",
    "supervisorId": 11
  }'

# Create employee under manager
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Bottom Employee",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee",
    "supervisorId": 12
  }'

# Calculate top sales salary
curl "http://localhost:3000/staff/11/salary?atDate=2025-01-01"
```

---

## 6. Error Cases

### Try to Set Employee as Supervisor (Should Fail)
```bash
# Create employee
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Employee Only",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee"
  }'

# Try to create another staff with employee as supervisor
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Person",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "employee",
    "supervisorId": 14
  }'

# Expected: 400 Bad Request - "Employees cannot have subordinates"
```

### Invalid Staff Type (Should Fail)
```bash
curl -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Invalid Person",
    "joinDate": "2020-01-01",
    "baseSalary": 50000,
    "type": "invalid_type"
  }'

# Expected: 400 Bad Request - Validation error
```

### Non-existent Staff Member (Should Fail)
```bash
curl http://localhost:3000/staff/99999

# Expected: 404 Not Found
```

---

## 7. Useful Scripts

### Create Complete Company Hierarchy
```bash
#!/bin/bash

# CEO
CEO_ID=$(curl -s -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d '{
    "name": "CEO Alice",
    "joinDate": "2010-01-01",
    "baseSalary": 150000,
    "type": "manager"
  }' | jq -r '.data.id')

# VP Sales
VP_SALES_ID=$(curl -s -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"VP Sales Bob\",
    \"joinDate\": \"2015-01-01\",
    \"baseSalary\": 100000,
    \"type\": \"sales\",
    \"supervisorId\": $CEO_ID
  }" | jq -r '.data.id')

# VP Engineering
VP_ENG_ID=$(curl -s -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"VP Engineering Carol\",
    \"joinDate\": \"2015-06-01\",
    \"baseSalary\": 100000,
    \"type\": \"manager\",
    \"supervisorId\": $CEO_ID
  }" | jq -r '.data.id')

# Engineering Manager
ENG_MGR_ID=$(curl -s -X POST http://localhost:3000/staff \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"Engineering Manager David\",
    \"joinDate\": \"2018-01-01\",
    \"baseSalary\": 80000,
    \"type\": \"manager\",
    \"supervisorId\": $VP_ENG_ID
  }" | jq -r '.data.id')

# Engineers
for i in {1..3}; do
  curl -s -X POST http://localhost:3000/staff \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"Engineer $i\",
      \"joinDate\": \"2020-0${i}-01\",
      \"baseSalary\": 70000,
      \"type\": \"employee\",
      \"supervisorId\": $ENG_MGR_ID
    }"
done

echo "Company hierarchy created!"
echo "CEO ID: $CEO_ID"
echo "Calculate total company salary:"
echo "curl http://localhost:3000/staff/total/salary"
```

---

## Notes

- All dates should be in ISO 8601 format: `YYYY-MM-DD`
- Base salary is in the currency unit of your choice (e.g., USD, EUR)
- The `atDate` query parameter allows time-travel salary calculations
- Staff IDs are auto-incremented starting from 1
