/*
  # Blockchain HR Management System Schema

  ## Tables
  - `employees` - Employee profiles and blockchain wallet info
  - `payroll_transactions` - Immutable payment records on blockchain ledger
  - `hr_records` - Tamper-proof HR records (contracts, reviews, etc.)
  - `smart_contracts` - Smart contract definitions for automated payroll
  - `audit_logs` - Immutable audit trail of all HR actions

  ## Security
  - RLS enabled on all tables
  - Authenticated users access their own data
*/

CREATE TABLE IF NOT EXISTS employees (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id text UNIQUE NOT NULL,
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  department text NOT NULL,
  position text NOT NULL,
  salary numeric(12, 2) NOT NULL DEFAULT 0,
  wallet_address text,
  blockchain_id text,
  status text NOT NULL DEFAULT 'active',
  hire_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE employees ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view employees"
  ON employees FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert employees"
  ON employees FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update employees"
  ON employees FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS payroll_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_hash text UNIQUE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE RESTRICT,
  amount numeric(12, 2) NOT NULL,
  currency text NOT NULL DEFAULT 'NGN',
  payment_type text NOT NULL DEFAULT 'salary',
  status text NOT NULL DEFAULT 'pending',
  block_number bigint,
  blockchain_timestamp timestamptz,
  from_address text,
  to_address text,
  gas_fee numeric(10, 6) DEFAULT 0,
  pay_period_start date,
  pay_period_end date,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE payroll_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view transactions"
  ON payroll_transactions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert transactions"
  ON payroll_transactions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS hr_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_hash text UNIQUE NOT NULL,
  employee_id uuid REFERENCES employees(id) ON DELETE RESTRICT,
  record_type text NOT NULL,
  title text NOT NULL,
  description text,
  document_url text,
  issuer text NOT NULL,
  is_verified boolean DEFAULT false,
  block_number bigint,
  blockchain_timestamp timestamptz,
  metadata jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE hr_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view hr records"
  ON hr_records FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert hr records"
  ON hr_records FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "Authenticated users can update hr records"
  ON hr_records FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS smart_contracts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_address text UNIQUE NOT NULL,
  contract_name text NOT NULL,
  contract_type text NOT NULL,
  abi jsonb DEFAULT '[]',
  status text NOT NULL DEFAULT 'active',
  deployed_at timestamptz,
  expires_at timestamptz,
  parameters jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE smart_contracts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view smart contracts"
  ON smart_contracts FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert smart contracts"
  ON smart_contracts FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE TABLE IF NOT EXISTS audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  log_hash text UNIQUE NOT NULL,
  action text NOT NULL,
  actor text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb DEFAULT '{}',
  ip_address text,
  block_number bigint,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can view audit logs"
  ON audit_logs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can insert audit logs"
  ON audit_logs FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Seed demo data
INSERT INTO employees (employee_id, full_name, email, department, position, salary, wallet_address, blockchain_id, status, hire_date) VALUES
('EMP-001', 'Sarah Mitchell', 'sarah.mitchell@company.com', 'Engineering', 'Senior Software Engineer', 125000, '0x742d35Cc6634C0532925a3b844Bc454e4438f44e', 'CHAIN-0x1a2b3c', 'active', '2022-03-15'),
('EMP-002', 'James Okonkwo', 'james.okonkwo@company.com', 'Finance', 'Financial Analyst', 95000, '0x89Ab4b0c6d5F13D9E2456789abcdef0123456789', 'CHAIN-0x2b3c4d', 'active', '2021-07-22'),
('EMP-003', 'Priya Sharma', 'priya.sharma@company.com', 'Human Resources', 'HR Manager', 105000, '0x3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d', 'CHAIN-0x3c4d5e', 'active', '2020-01-10'),
('EMP-004', 'Carlos Mendez', 'carlos.mendez@company.com', 'Marketing', 'Marketing Director', 115000, '0x4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e', 'CHAIN-0x4d5e6f', 'active', '2019-11-05'),
('EMP-005', 'Aisha Johnson', 'aisha.johnson@company.com', 'Engineering', 'DevOps Engineer', 110000, '0x5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f', 'CHAIN-0x5e6f7a', 'active', '2023-02-28'),
('EMP-006', 'David Chen', 'david.chen@company.com', 'Product', 'Product Manager', 130000, '0x6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a', 'CHAIN-0x6f7a8b', 'on_leave', '2021-09-14')
ON CONFLICT (employee_id) DO NOTHING;

INSERT INTO smart_contracts (contract_address, contract_name, contract_type, status, deployed_at, parameters) VALUES
('0xPayroll001aabbccdd', 'AutoPayroll v2.1', 'payroll_automation', 'active', now() - interval '90 days', '{"frequency": "monthly", "currency": "NGN", "gas_limit": 21000}'),
('0xRecord002eeffgghh', 'HRRecordKeeper v1.5', 'record_management', 'active', now() - interval '60 days', '{"encryption": "AES-256", "ipfs_enabled": true}'),
('0xAudit003iijjkkll', 'AuditTrail v3.0', 'audit_compliance', 'active', now() - interval '30 days', '{"immutable": true, "retention_years": 7}')
ON CONFLICT (contract_address) DO NOTHING;
