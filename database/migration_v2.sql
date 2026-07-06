USE blockchain_hr;

CREATE TABLE IF NOT EXISTS pay_grades (
  id CHAR(36) PRIMARY KEY,
  code VARCHAR(10) UNIQUE NOT NULL,
  name VARCHAR(100) NOT NULL,
  level INT NOT NULL DEFAULT 1,
  min_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  max_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  monthly_salary DECIMAL(12, 2) NOT NULL DEFAULT 0,
  description TEXT DEFAULT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT IGNORE INTO pay_grades (id, code, name, level, min_salary, max_salary, monthly_salary, description) VALUES
('grade-g1', 'G1', 'Entry Level', 1, 480000, 720000, 50000, 'Junior staff and interns'),
('grade-g2', 'G2', 'Associate', 2, 720000, 960000, 75000, 'Associate-level professionals'),
('grade-g3', 'G3', 'Mid-Level', 3, 960000, 1320000, 100000, 'Experienced individual contributors'),
('grade-g4', 'G4', 'Senior', 4, 1320000, 1680000, 125000, 'Senior professionals and team leads'),
('grade-g5', 'G5', 'Lead / Manager', 5, 1680000, 2160000, 150000, 'Department leads and managers'),
('grade-g6', 'G6', 'Director', 6, 2160000, 3000000, 200000, 'Directors and senior management'),
('grade-g7', 'G7', 'Executive', 7, 3000000, 6000000, 350000, 'C-suite and executive leadership');

SET @col_exists = (SELECT COUNT(*) FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = 'blockchain_hr' AND TABLE_NAME = 'employees' AND COLUMN_NAME = 'grade_id');
SET @sql = IF(@col_exists = 0, 'ALTER TABLE employees ADD COLUMN grade_id CHAR(36) DEFAULT NULL', 'SELECT 1');
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

CREATE TABLE IF NOT EXISTS employee_documents (
  id CHAR(36) PRIMARY KEY,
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

CREATE TABLE IF NOT EXISTS employee_absences (
  id CHAR(36) PRIMARY KEY,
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

UPDATE employees SET grade_id = 'grade-g4', salary = 1500000 WHERE employee_id = 'EMP-001';
UPDATE employees SET grade_id = 'grade-g3', salary = 1200000 WHERE employee_id = 'EMP-002';
UPDATE employees SET grade_id = 'grade-g5', salary = 1800000 WHERE employee_id = 'EMP-003';
UPDATE employees SET grade_id = 'grade-g6', salary = 2400000 WHERE employee_id = 'EMP-004';
UPDATE employees SET grade_id = 'grade-g4', salary = 1500000 WHERE employee_id = 'EMP-005';
UPDATE employees SET grade_id = 'grade-g5', salary = 1800000 WHERE employee_id = 'EMP-006';
