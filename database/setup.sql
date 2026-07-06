CREATE DATABASE IF NOT EXISTS blockchain_hr CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE blockchain_hr;

-- ============================================================
-- EMPLOYEES (Employee Registry)
-- ============================================================
CREATE TABLE IF NOT EXISTS pay_grades (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  code VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  level INT NOT NULL DEFAULT 1,
  min_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  max_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  monthly_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  description TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS employees (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  employee_id VARCHAR(20) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  department VARCHAR(100) NOT NULL,
  position VARCHAR(150) NOT NULL,
  grade_id CHAR(36) DEFAULT NULL,
  salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  wallet_address VARCHAR(255) DEFAULT NULL,
  blockchain_id VARCHAR(100) DEFAULT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  hire_date DATE NOT NULL DEFAULT (CURRENT_DATE),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (grade_id) REFERENCES pay_grades(id) ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS employee_documents (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  employee_id CHAR(36) NOT NULL,
  document_type VARCHAR(50) NOT NULL DEFAULT 'other',
  title VARCHAR(255) NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  file_size INT NOT NULL DEFAULT 0,
  mime_type VARCHAR(100) DEFAULT NULL,
  file_hash VARCHAR(255) DEFAULT NULL,
  uploaded_by VARCHAR(255) NOT NULL DEFAULT 'HR Department',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ============================================================
-- PAYROLL TRANSACTIONS (Payroll Payments)
-- ============================================================
CREATE TABLE IF NOT EXISTS payroll_transactions (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  transaction_hash VARCHAR(255) UNIQUE NOT NULL,
  employee_id CHAR(36),
  amount DECIMAL(12, 2) NOT NULL,
  currency VARCHAR(10) NOT NULL DEFAULT 'NGN',
  payment_type VARCHAR(50) NOT NULL DEFAULT 'salary',
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  block_number BIGINT DEFAULT NULL,
  blockchain_timestamp DATETIME DEFAULT NULL,
  from_address VARCHAR(255) DEFAULT NULL,
  to_address VARCHAR(255) DEFAULT NULL,
  gas_fee DECIMAL(10, 6) DEFAULT 0,
  pay_period_start DATE DEFAULT NULL,
  pay_period_end DATE DEFAULT NULL,
  metadata JSON DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- EMPLOYEE ABSENCES (HR-marked, triggers salary deductions)
-- ============================================================
CREATE TABLE IF NOT EXISTS employee_absences (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  employee_id CHAR(36) NOT NULL,
  absence_date DATE NOT NULL,
  end_date DATE DEFAULT NULL,
  days_count DECIMAL(4, 1) NOT NULL DEFAULT 1,
  absence_type VARCHAR(50) NOT NULL DEFAULT 'unexcused',
  reason TEXT DEFAULT NULL,
  deduction_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
  daily_rate DECIMAL(12, 2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  marked_by VARCHAR(255) NOT NULL DEFAULT 'HR Department',
  notes TEXT DEFAULT NULL,
  payroll_transaction_id CHAR(36) DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE,
  FOREIGN KEY (payroll_transaction_id) REFERENCES payroll_transactions(id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ============================================================
-- HR RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS hr_records (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  record_hash VARCHAR(255) UNIQUE NOT NULL,
  employee_id CHAR(36),
  record_type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  document_url VARCHAR(500) DEFAULT NULL,
  issuer VARCHAR(255) NOT NULL,
  is_verified TINYINT(1) DEFAULT 0,
  block_number BIGINT DEFAULT NULL,
  blockchain_timestamp DATETIME DEFAULT NULL,
  metadata JSON DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================
-- SMART CONTRACTS
-- ============================================================
CREATE TABLE IF NOT EXISTS smart_contracts (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  contract_address VARCHAR(255) UNIQUE NOT NULL,
  contract_name VARCHAR(150) NOT NULL,
  contract_type VARCHAR(50) NOT NULL,
  abi JSON DEFAULT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'active',
  deployed_at DATETIME DEFAULT NULL,
  expires_at DATETIME DEFAULT NULL,
  parameters JSON DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- AUDIT LOGS (Audit Trail)
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  log_hash VARCHAR(255) UNIQUE NOT NULL,
  action VARCHAR(100) NOT NULL,
  actor VARCHAR(255) NOT NULL,
  target_type VARCHAR(50) DEFAULT NULL,
  target_id CHAR(36) DEFAULT NULL,
  details JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  block_number BIGINT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ============================================================
-- ANALYTICS SNAPSHOTS
-- Stores periodic analytics summaries for historical tracking
-- ============================================================
CREATE TABLE IF NOT EXISTS analytics_snapshots (
  id CHAR(36) PRIMARY KEY DEFAULT (UUID()),
  snapshot_date DATE NOT NULL,
  total_employees INT DEFAULT 0,
  active_employees INT DEFAULT 0,
  total_payroll DECIMAL(14, 2) DEFAULT 0,
  total_transactions INT DEFAULT 0,
  confirmed_transactions INT DEFAULT 0,
  total_gas_fees DECIMAL(12, 6) DEFAULT 0,
  avg_transaction_value DECIMAL(12, 2) DEFAULT 0,
  department_breakdown JSON DEFAULT NULL,
  salary_distribution JSON DEFAULT NULL,
  payment_type_breakdown JSON DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_snapshot_date (snapshot_date)
) ENGINE=InnoDB;

-- ============================================================
-- INDEXES for performance
-- ============================================================
CREATE INDEX idx_employees_status ON employees(status);
CREATE INDEX idx_employees_department ON employees(department);
CREATE INDEX idx_employees_grade ON employees(grade_id);
CREATE INDEX idx_absences_employee ON employee_absences(employee_id);
CREATE INDEX idx_absences_status ON employee_absences(status);
CREATE INDEX idx_absences_date ON employee_absences(absence_date);
CREATE INDEX idx_documents_employee ON employee_documents(employee_id);
CREATE INDEX idx_payroll_status ON payroll_transactions(status);
CREATE INDEX idx_payroll_employee ON payroll_transactions(employee_id);
CREATE INDEX idx_payroll_created ON payroll_transactions(created_at);
CREATE INDEX idx_hr_records_type ON hr_records(record_type);
CREATE INDEX idx_hr_records_employee ON hr_records(employee_id);
CREATE INDEX idx_audit_action ON audit_logs(action);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- ============================================================
-- SEED DATA: Pay Grades
-- ============================================================
INSERT INTO pay_grades (id, code, name, level, min_salary, max_salary, monthly_salary, description) VALUES
('grade-g1', 'G1', 'Entry Level', 1, 480000, 720000, 50000, 'Junior staff and interns'),
('grade-g2', 'G2', 'Associate', 2, 720000, 960000, 75000, 'Associate-level professionals'),
('grade-g3', 'G3', 'Mid-Level', 3, 960000, 1320000, 100000, 'Experienced individual contributors'),
('grade-g4', 'G4', 'Senior', 4, 1320000, 1680000, 125000, 'Senior professionals and team leads'),
('grade-g5', 'G5', 'Lead / Manager', 5, 1680000, 2160000, 150000, 'Department leads and managers'),
('grade-g6', 'G6', 'Director', 6, 2160000, 3000000, 200000, 'Directors and senior management'),
('grade-g7', 'G7', 'Executive', 7, 3000000, 6000000, 350000, 'C-suite and executive leadership');

-- ============================================================
-- SEED DATA: Employees
-- ============================================================
INSERT INTO employees (id, employee_id, full_name, email, department, position, grade_id, salary, wallet_address, blockchain_id, status, hire_date) VALUES
(UUID(), 'EMP-001', 'Sarah Mitchell', 'sarah.mitchell@company.com', 'Engineering', 'Senior Software Engineer', 'grade-g4', 1500000, '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', 'CHAIN-0x1a2b3c', 'active', '2022-03-15'),
(UUID(), 'EMP-002', 'James Okonkwo', 'james.okonkwo@company.com', 'Finance', 'Financial Analyst', 'grade-g3', 1200000, '0x89Ab4b0c6d5F13D9E2456789abcdef0123456789', 'CHAIN-0x2b3c4d', 'active', '2021-07-22'),
(UUID(), 'EMP-003', 'Priya Sharma', 'priya.sharma@company.com', 'Human Resources', 'HR Manager', 'grade-g5', 1800000, '0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d', 'CHAIN-0x3c4d5e', 'active', '2020-01-10'),
(UUID(), 'EMP-004', 'Carlos Mendez', 'carlos.mendez@company.com', 'Marketing', 'Marketing Director', 'grade-g6', 2400000, '0x4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e', 'CHAIN-0x4d5e6f', 'active', '2019-11-05'),
(UUID(), 'EMP-005', 'Aisha Johnson', 'aisha.johnson@company.com', 'Engineering', 'DevOps Engineer', 'grade-g4', 1500000, '0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f', 'CHAIN-0x5e6f7a', 'active', '2023-02-28'),
(UUID(), 'EMP-006', 'David Chen', 'david.chen@company.com', 'Product', 'Product Manager', 'grade-g5', 1800000, '0x6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a', 'CHAIN-0x6f7a8b', 'on_leave', '2021-09-14');

-- ============================================================
-- SEED DATA: Smart Contracts
-- ============================================================
INSERT INTO smart_contracts (id, contract_address, contract_name, contract_type, status, deployed_at, parameters) VALUES
(UUID(), '0xPayroll001aabbccdd', 'AutoPayroll v2.1', 'payroll_automation', 'active', DATE_SUB(NOW(), INTERVAL 90 DAY), '{"frequency": "monthly", "currency": "NGN", "gas_limit": 21000}'),
(UUID(), '0xRecord002eeffgghh', 'HRRecordKeeper v1.5', 'record_management', 'active', DATE_SUB(NOW(), INTERVAL 60 DAY), '{"encryption": "AES-256", "ipfs_enabled": true}'),
(UUID(), '0xAudit003iijjkkll', 'AuditTrail v3.0', 'audit_compliance', 'active', DATE_SUB(NOW(), INTERVAL 30 DAY), '{"immutable": true, "retention_years": 7}');
