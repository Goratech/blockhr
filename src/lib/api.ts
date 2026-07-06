const API_BASE = '/HR/api';

async function request<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Request failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

async function uploadFile(file: File, employeeId: string): Promise<UploadResult> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('employee_id', employeeId);
  const res = await fetch(`${API_BASE}/upload.php`, { method: 'POST', body: formData });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  employees: {
    getAll(orderBy = 'full_name', dir = 'ASC') {
      return request<Employee[]>(`/employees.php?order_by=${orderBy}&order_dir=${dir}`);
    },
    getActive() {
      return request<Employee[]>('/employees.php?status=active');
    },
    create(data: Partial<Employee>) {
      return request<Employee>('/employees.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id: string, data: Partial<Employee>) {
      return request<Employee>(`/employees.php?id=${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
  },

  payGrades: {
    getAll() {
      return request<PayGrade[]>('/pay-grades.php');
    },
    create(data: Partial<PayGrade>) {
      return request<PayGrade>('/pay-grades.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id: string, data: Partial<PayGrade>) {
      return request<PayGrade>(`/pay-grades.php?id=${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
  },

  absences: {
    getAll(params?: { employee_id?: string; status?: string; from_date?: string; to_date?: string }) {
      const qs = new URLSearchParams();
      if (params?.employee_id) qs.set('employee_id', params.employee_id);
      if (params?.status) qs.set('status', params.status);
      if (params?.from_date) qs.set('from_date', params.from_date);
      if (params?.to_date) qs.set('to_date', params.to_date);
      const q = qs.toString();
      return request<EmployeeAbsence[]>(`/absences.php${q ? `?${q}` : ''}`);
    },
    create(data: Partial<EmployeeAbsence>) {
      return request<EmployeeAbsence>('/absences.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    update(id: string, data: Partial<EmployeeAbsence>) {
      return request<EmployeeAbsence>(`/absences.php?id=${id}`, {
        method: 'PUT',
        body: JSON.stringify(data),
      });
    },
  },

  employeeDocuments: {
    getAll(employeeId?: string) {
      const q = employeeId ? `?employee_id=${employeeId}` : '';
      return request<EmployeeDocument[]>(`/employee-documents.php${q}`);
    },
    downloadUrl(id: string) {
      return `${API_BASE}/download.php?id=${encodeURIComponent(id)}`;
    },
    create(data: Partial<EmployeeDocument>) {
      return request<EmployeeDocument>('/employee-documents.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    delete(id: string) {
      return request<{ success: boolean }>(`/employee-documents.php?id=${id}`, { method: 'DELETE' });
    },
  },

  upload: {
    file: uploadFile,
  },

  payroll: {
    getAll(limit?: number) {
      const params = limit ? `?limit=${limit}` : '';
      return request<PayrollTransaction[]>(`/payroll.php${params}`);
    },
    create(data: Partial<PayrollTransaction>) {
      return request<PayrollTransaction>('/payroll.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    calculate(employeeId: string, payPeriodStart?: string, payPeriodEnd?: string) {
      const qs = new URLSearchParams({ employee_id: employeeId });
      if (payPeriodStart) qs.set('pay_period_start', payPeriodStart);
      if (payPeriodEnd) qs.set('pay_period_end', payPeriodEnd);
      return request<PayrollCalculation>(`/payroll-calculate.php?${qs}`);
    },
  },

  hrRecords: {
    getAll(limit?: number) {
      const params = limit ? `?limit=${limit}` : '';
      return request<HRRecord[]>(`/hr-records.php${params}`);
    },
    create(data: Partial<HRRecord>) {
      return request<HRRecord>('/hr-records.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
  },

  auditLogs: {
    getAll() {
      return request<AuditLog[]>('/audit-logs.php');
    },
    create(data: Partial<AuditLog>) {
      return request<AuditLog>('/audit-logs.php', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
  },

  smartContracts: {
    getAll() {
      return request<SmartContract[]>('/smart-contracts.php');
    },
  },

  analytics: {
    getData() {
      return request<{ employees: Employee[]; transactions: PayrollTransaction[] }>('/analytics.php');
    },
  },
};

export type PayGrade = {
  id: string;
  code: string;
  name: string;
  level: number;
  min_salary: number;
  max_salary: number;
  monthly_salary: number;
  description: string | null;
  created_at: string;
  employee_count?: number;
};

export type Employee = {
  id: string;
  employee_id: string;
  full_name: string;
  email: string;
  department: string;
  position: string;
  grade_id: string | null;
  salary: number;
  wallet_address: string | null;
  blockchain_id: string | null;
  status: string;
  hire_date: string;
  created_at: string;
  pay_grade?: PayGrade | null;
  document_count?: number;
};

export type EmployeeAbsence = {
  id: string;
  employee_id: string;
  absence_date: string;
  end_date: string | null;
  days_count: number;
  absence_type: string;
  reason: string | null;
  deduction_amount: number;
  daily_rate: number;
  status: string;
  marked_by: string;
  notes: string | null;
  payroll_transaction_id: string | null;
  created_at: string;
  employees?: { full_name: string; employee_id?: string; department?: string; salary?: number };
};

export type EmployeeDocument = {
  id: string;
  employee_id: string;
  document_type: string;
  title: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string | null;
  file_hash: string | null;
  uploaded_by: string;
  created_at: string;
  employees?: { full_name: string; employee_id?: string };
};

export type UploadResult = {
  file_name: string;
  stored_name: string;
  file_path: string;
  url: string;
  file_size: number;
  mime_type: string;
  file_hash: string;
};

export type PayrollCalculation = {
  employee_id: string;
  employee_name: string;
  grade_code: string | null;
  grade_name: string | null;
  grade_level: number | null;
  annual_salary: number;
  base_monthly: number;
  total_deductions: number;
  net_amount: number;
  absence_count: number;
  deductions: Array<{
    id: string;
    absence_date: string;
    end_date: string | null;
    days_count: number;
    absence_type: string;
    reason: string | null;
    deduction_amount: number;
  }>;
  pay_period_start: string | null;
  pay_period_end: string | null;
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
  employees?: { full_name: string; wallet_address?: string; department?: string };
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
  employees?: { full_name: string; department?: string };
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

export const ABSENCE_TYPES = [
  { value: 'unexcused', label: 'Unexcused Absence', deducts: true },
  { value: 'sick_unverified', label: 'Sick (Unverified)', deducts: true },
  { value: 'late', label: 'Late Arrival', deducts: true },
  { value: 'half_day', label: 'Half Day', deducts: true },
  { value: 'excused', label: 'Excused Absence', deducts: false },
  { value: 'sick_verified', label: 'Sick (Verified)', deducts: false },
  { value: 'maternity', label: 'Maternity Leave', deducts: false },
  { value: 'paternity', label: 'Paternity Leave', deducts: false },
] as const;

export const DOCUMENT_TYPES = [
  'contract', 'id_card', 'certificate', 'resume', 'offer_letter',
  'performance_review', 'training', 'other',
] as const;

const WORKING_DAYS_PER_YEAR = 260;

export function getDeductionMultiplier(absenceType: string): number {
  const multipliers: Record<string, number> = {
    unexcused: 1.0,
    sick_unverified: 1.0,
    late: 0.5,
    half_day: 0.5,
    excused: 0,
    sick_verified: 0,
    maternity: 0,
    paternity: 0,
  };
  return multipliers[absenceType] ?? 1.0;
}

export function previewAbsenceDeduction(
  employee: Pick<Employee, 'salary' | 'pay_grade'>,
  daysCount: number,
  absenceType: string,
) {
  const baseMonthly = employee.pay_grade?.monthly_salary ?? employee.salary / 12;
  const dailyRate = Math.round((baseMonthly * 12 / WORKING_DAYS_PER_YEAR) * 100) / 100;
  const multiplier = getDeductionMultiplier(absenceType);
  const deductionAmount = Math.round(dailyRate * daysCount * multiplier * 100) / 100;
  return { baseMonthly, dailyRate, deductionAmount };
}
