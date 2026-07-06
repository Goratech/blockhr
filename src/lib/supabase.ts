import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Employee = {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
  department: string;
  position: string;
  salary: number;
  wallet_address: string | null;
  blockchain_id: string | null;
  status: string;
  hire_date: string;
  created_at: string;
};

export type PayrollTransaction = {
  id: string;
  transaction_hash: string;
  employee_id: string;
  amount: number;
  currency: string;
  payment_type: string;
  status: string;
  block_number: number | null;
  blockchain_timestamp: string | null;
  from_address: string | null;
  to_address: string | null;
  gas_fee: number;
  pay_period_start: string | null;
  pay_period_end: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  employees?: Employee;
};

export type HRRecord = {
  id: string;
  record_hash: string;
  employee_id: string;
  record_type: string;
  title: string;
  description: string | null;
  document_url: string | null;
  issuer: string;
  is_verified: boolean;
  block_number: number | null;
  blockchain_timestamp: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  employees?: Employee;
};

export type SmartContract = {
  id: string;
  contract_address: string;
  contract_name: string;
  contract_type: string;
  status: string;
  deployed_at: string | null;
  expires_at: string | null;
  parameters: Record<string, unknown>;
  created_at: string;
};

export type AuditLog = {
  id: string;
  log_hash: string;
  action: string;
  actor: string;
  target_type: string | null;
  target_id: string | null;
  details: Record<string, unknown>;
  ip_address: string | null;
  block_number: number | null;
  created_at: string;
};
