import { useEffect, useState, useCallback } from 'react';
import { Plus, Hash, Clock, CheckCircle, XCircle, Loader, X, ArrowRight, TrendingUp, Shield, AlertTriangle, Wallet, Users, DollarSign, Cpu, FileText, MinusCircle } from 'lucide-react';
import { api, type PayrollTransaction, type Employee, type PayrollCalculation } from '../lib/api';
import { generateTxHash, generateBlockNumber, shortenHash, simulateBlockchainDelay, fetchExchangeRate, checkEmployeeEligibility, checkTreasuryBalance } from '../lib/blockchain';

const PAYMENT_TYPES = ['salary', 'bonus', 'reimbursement', 'overtime', 'commission'];

type ProcessStep = {
  id: string;
  label: string;
  icon: React.ReactNode;
  status: 'pending' | 'active' | 'done' | 'failed' | 'warning';
  detail?: string;
};

export default function Payroll() {
  const [transactions, setTransactions] = useState<PayrollTransaction[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filter, setFilter] = useState('all');

  const [phase, setPhase] = useState<'form' | 'processing' | 'result'>('form');
  const [steps, setSteps] = useState<ProcessStep[]>([]);
  const [result, setResult] = useState<{ success: boolean; hash?: string; blockNumber?: number; payslip?: object; error?: string; haltReason?: string }>({} as never);

  const [form, setForm] = useState({
    employee_id: '', amount: '', payment_type: 'salary',
    pay_period_start: '', pay_period_end: '',
  });
  const [calculation, setCalculation] = useState<PayrollCalculation | null>(null);
  const [calcLoading, setCalcLoading] = useState(false);

  useEffect(() => { fetchAll(); }, []);

  const fetchCalculation = useCallback(async (employeeId: string, start?: string, end?: string) => {
    if (!employeeId) { setCalculation(null); return; }
    setCalcLoading(true);
    try {
      const calc = await api.payroll.calculate(employeeId, start || undefined, end || undefined);
      setCalculation(calc);
      if (form.payment_type === 'salary') {
        setForm(f => ({ ...f, amount: String(calc.net_amount) }));
      }
    } catch {
      setCalculation(null);
    }
    setCalcLoading(false);
  }, [form.payment_type]);

  useEffect(() => {
    if (form.employee_id && form.payment_type === 'salary') {
      fetchCalculation(form.employee_id, form.pay_period_start, form.pay_period_end);
    } else {
      setCalculation(null);
    }
  }, [form.employee_id, form.pay_period_start, form.pay_period_end, form.payment_type, fetchCalculation]);

  async function fetchAll() {
    const [txs, emps] = await Promise.all([
      api.payroll.getAll(),
      api.employees.getActive(),
    ]);
    setTransactions(txs);
    setEmployees(emps);
    setLoading(false);
  }

  function updateStep(id: string, status: ProcessStep['status'], detail?: string) {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status, detail: detail ?? s.detail } : s));
  }

  async function handleProcess() {
    const emp = employees.find(e => e.id === form.employee_id);
    if (!emp) return;
    const amount = parseFloat(form.amount);

    const initialSteps: ProcessStep[] = [
      { id: 'trigger', label: 'Smart Contract Triggered', icon: <Cpu size={16} />, status: 'pending' },
      { id: 'exchange', label: 'Oracle Fetches Exchange Rate', icon: <TrendingUp size={16} />, status: 'pending' },
      { id: 'employee', label: 'Employee Active & Performance Check', icon: <Users size={16} />, status: 'pending' },
      { id: 'treasury', label: 'Treasury Wallet Balance Check', icon: <Wallet size={16} />, status: 'pending' },
      { id: 'transfer', label: 'Execute Stablecoin Transfer', icon: <DollarSign size={16} />, status: 'pending' },
      { id: 'mine', label: 'Transaction Mined on Blockchain', icon: <Shield size={16} />, status: 'pending' },
      { id: 'payslip', label: 'Generate Immutable Digital Payslip', icon: <FileText size={16} />, status: 'pending' },
    ];
    setSteps(initialSteps);
    setPhase('processing');

    // Step 1: Smart Contract Triggered by Date
    updateStep('trigger', 'active', 'Invoking AutoPayroll v2.1 smart contract...');
    await simulateBlockchainDelay(1000, 1800);
    updateStep('trigger', 'done', `Contract triggered for ${emp.full_name} — ${form.payment_type}`);

    // Step 2: Oracle Fetches Live Exchange Rate
    updateStep('exchange', 'active', 'Querying Chainlink price oracle...');
    await simulateBlockchainDelay(1200, 2000);
    const rateInfo = fetchExchangeRate();
    updateStep('exchange', 'done', `${rateInfo.pair}: ₦${rateInfo.rate.toLocaleString()} per USDT`);

    // Step 3: Check Employee Active & Performance OK
    updateStep('employee', 'active', 'Validating employee eligibility...');
    await simulateBlockchainDelay(800, 1500);
    const eligibility = checkEmployeeEligibility(emp);
    if (!eligibility.eligible) {
      updateStep('employee', 'failed', eligibility.reason);
      setResult({ success: false, haltReason: 'stop', error: `Payment stopped — ${eligibility.reason}. Flagged for manual review.` });
      setPhase('result');
      return;
    }
    updateStep('employee', 'done', `${emp.full_name}: Active, wallet linked, eligible`);

    // Step 4: Check Treasury Wallet Balance Sufficient
    updateStep('treasury', 'active', 'Checking treasury wallet on-chain...');
    await simulateBlockchainDelay(1000, 1800);
    const treasury = checkTreasuryBalance(amount);
    if (!treasury.sufficient) {
      updateStep('treasury', 'failed', `Insufficient balance: ₦${treasury.balance.toLocaleString()} < ₦${amount.toLocaleString()}`);
      setResult({ success: false, haltReason: 'treasury', error: 'Treasury wallet balance insufficient. Finance team has been alerted. Process halted.' });
      setPhase('result');
      return;
    }
    updateStep('treasury', 'done', `Balance: ₦${treasury.balance.toLocaleString()} — sufficient for ₦${amount.toLocaleString()}`);

    // Step 5: Execute Transfer of Stablecoin to Employee Wallet
    updateStep('transfer', 'active', `Transferring ₦${amount.toLocaleString()} to ${shortenHash(emp.wallet_address ?? '', 4)}...`);
    await simulateBlockchainDelay(2000, 3000);
    const txHash = generateTxHash();
    updateStep('transfer', 'done', `Transfer executed — TX: ${shortenHash(txHash, 6)}`);

    // Step 6: Transaction Mined on Blockchain
    updateStep('mine', 'active', 'Waiting for block confirmation...');
    await simulateBlockchainDelay(1500, 2500);
    const blockNum = generateBlockNumber();
    updateStep('mine', 'done', `Mined in block #${blockNum.toLocaleString()} — 12 confirmations`);

    // Step 7: Generate Immutable Digital Payslip
    updateStep('payslip', 'active', 'Generating payslip hash and anchoring on-chain...');
    await simulateBlockchainDelay(800, 1500);
    updateStep('payslip', 'done', 'Immutable payslip generated and stored');

    await api.payroll.create({
      transaction_hash: txHash,
      employee_id: form.employee_id,
      amount,
      currency: 'NGN',
      payment_type: form.payment_type,
      status: 'confirmed',
      block_number: blockNum,
      blockchain_timestamp: new Date().toISOString(),
      from_address: '0xCompanyTreasury0000000000000000000000000',
      to_address: emp.wallet_address ?? null,
      gas_fee: 0.0021 + Math.random() * 0.002,
      pay_period_start: form.pay_period_start || null,
      pay_period_end: form.pay_period_end || null,
      metadata: calculation && form.payment_type === 'salary' ? {
        base_monthly: calculation.base_monthly,
        total_deductions: calculation.total_deductions,
        net_amount: calculation.net_amount,
        grade_code: calculation.grade_code,
        grade_name: calculation.grade_name,
        deductions: calculation.deductions,
      } : {},
    });

    setResult({
      success: true,
      hash: txHash,
      blockNumber: blockNum,
      payslip: {
        employee: emp.full_name,
        amount: `₦${amount.toLocaleString()}`,
        exchangeRate: `${rateInfo.pair}: ₦${rateInfo.rate}`,
        type: form.payment_type,
        wallet: emp.wallet_address,
        ...(calculation && form.payment_type === 'salary' ? {
          baseSalary: `₦${calculation.base_monthly.toLocaleString()}`,
          deductions: `-₦${calculation.total_deductions.toLocaleString()}`,
          absences: `${calculation.absence_count} day(s)`,
        } : {}),
      },
    });
    setPhase('result');
    await fetchAll();
  }

  function closeModal() {
    setShowModal(false);
    setPhase('form');
    setSteps([]);
    setResult({} as never);
    setForm({ employee_id: '', amount: '', payment_type: 'salary', pay_period_start: '', pay_period_end: '' });
    setCalculation(null);
  }

  const statusIcon: Record<string, React.ReactNode> = {
    confirmed: <CheckCircle size={14} className="text-emerald-500" />,
    pending: <Clock size={14} className="text-amber-500" />,
    processing: <Loader size={14} className="text-blue-500 animate-spin" />,
    failed: <XCircle size={14} className="text-red-500" />,
  };

  const statusBadge: Record<string, string> = {
    confirmed: 'bg-emerald-100 text-emerald-700',
    pending: 'bg-amber-100 text-amber-700',
    processing: 'bg-blue-100 text-blue-700',
    failed: 'bg-red-100 text-red-700',
  };

  const filtered = filter === 'all' ? transactions : transactions.filter(t => t.status === filter);
  const totalConfirmed = transactions.filter(t => t.status === 'confirmed').reduce((s, t) => s + Number(t.amount), 0);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Payroll Payments</h2>
          <p className="text-sm text-slate-500">Smart contract-powered salary disbursement on-chain</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
          <Plus size={16} />
          Process Payment
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Disbursed', value: `₦${totalConfirmed.toLocaleString()}`, color: 'text-emerald-600' },
          { label: 'Transactions', value: transactions.length, color: 'text-cyan-600' },
          { label: 'Confirmed', value: transactions.filter(t => t.status === 'confirmed').length, color: 'text-emerald-600' },
          { label: 'Pending', value: transactions.filter(t => t.status === 'pending').length, color: 'text-amber-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={`text-2xl font-bold ${s.color} mb-1`}>{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {['all', 'confirmed', 'pending', 'processing', 'failed'].map(f => (
          <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${filter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-slate-300'}`}>{f}</button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Transaction</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Employee</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Amount</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Block</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Gas Fee</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(tx => (
                <tr key={tx.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      <Hash size={12} className="text-slate-400" />
                      <span className="font-mono text-xs text-slate-600">{shortenHash(tx.transaction_hash, 8)}</span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">{new Date(tx.created_at).toLocaleDateString()}</div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="font-medium text-slate-800">{tx.employees?.full_name ?? '—'}</div>
                    {tx.to_address && <div className="font-mono text-xs text-slate-400">{shortenHash(tx.to_address, 4)}</div>}
                  </td>
                  <td className="px-5 py-4 font-bold text-slate-900">
                    ₦{Number(tx.amount).toLocaleString()}
                    <span className="text-xs text-slate-400 font-normal ml-1">{tx.currency}</span>
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-xs bg-slate-100 text-slate-600 px-2 py-1 rounded capitalize">{tx.payment_type}</span>
                  </td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-500">{tx.block_number ? `#${Number(tx.block_number).toLocaleString()}` : '—'}</td>
                  <td className="px-5 py-4 font-mono text-xs text-slate-500">{Number(tx.gas_fee) > 0 ? `${Number(tx.gas_fee).toFixed(4)} ETH` : '—'}</td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1.5">
                      {statusIcon[tx.status]}
                      <span className={`text-xs font-medium px-2 py-0.5 rounded-full capitalize ${statusBadge[tx.status] ?? 'bg-slate-100 text-slate-600'}`}>{tx.status}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="py-12 text-center text-slate-400 text-sm">No transactions found</div>}
        </div>
      </div>

      {/* Modal — Step-by-step Payroll Flow */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            {phase === 'form' && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                  <div>
                    <h3 className="font-bold text-slate-900">Process Payroll Payment</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Smart contract-automated disbursement</p>
                  </div>
                  <button onClick={closeModal} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X size={18} /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Employee</label>
                    <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                      <option value="">Select employee...</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.full_name} — {e.department}</option>)}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Amount (NGN)</label>
                      <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="0.00" />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Payment Type</label>
                      <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.payment_type} onChange={e => setForm(f => ({ ...f, payment_type: e.target.value }))}>
                        {PAYMENT_TYPES.map(t => <option key={t} className="capitalize">{t}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Period Start</label>
                      <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.pay_period_start} onChange={e => setForm(f => ({ ...f, pay_period_start: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Period End</label>
                      <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.pay_period_end} onChange={e => setForm(f => ({ ...f, pay_period_end: e.target.value }))} />
                    </div>
                  </div>

                  {calcLoading && form.employee_id && form.payment_type === 'salary' && (
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <div className="w-3 h-3 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                      Calculating salary with absence deductions...
                    </div>
                  )}

                  {calculation && form.payment_type === 'salary' && !calcLoading && (
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-200 space-y-2">
                      <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Salary Breakdown</div>
                      {calculation.grade_code && (
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-500">Grade</span>
                          <span className="text-slate-700">{calculation.grade_code} — {calculation.grade_name} (L{calculation.grade_level})</span>
                        </div>
                      )}
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-500">Base Monthly</span>
                        <span className="font-medium text-slate-800">₦{calculation.base_monthly.toLocaleString()}</span>
                      </div>
                      {calculation.deductions.length > 0 && (
                        <>
                          <div className="border-t border-slate-200 pt-2 space-y-1">
                            {calculation.deductions.map(d => (
                              <div key={d.id} className="flex justify-between text-xs">
                                <span className="text-red-500 flex items-center gap-1">
                                  <MinusCircle size={11} />
                                  {new Date(d.absence_date).toLocaleDateString()} ({d.days_count}d, {d.absence_type.replace('_', ' ')})
                                </span>
                                <span className="text-red-600 font-medium">-₦{d.deduction_amount.toLocaleString()}</span>
                              </div>
                            ))}
                          </div>
                          <div className="flex justify-between text-xs border-t border-slate-200 pt-2">
                            <span className="text-slate-500">Total Deductions</span>
                            <span className="font-medium text-red-600">-₦{calculation.total_deductions.toLocaleString()}</span>
                          </div>
                        </>
                      )}
                      <div className="flex justify-between text-sm border-t border-slate-200 pt-2">
                        <span className="font-medium text-slate-700">Net Pay</span>
                        <span className="font-bold text-emerald-600">₦{calculation.net_amount.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                  <div className="bg-slate-50 rounded-lg p-3 text-xs text-slate-500 border border-slate-200">
                    This will trigger the AutoPayroll smart contract: validate employee, check treasury balance, fetch exchange rate, and execute on-chain transfer.
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
                  <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
                  <button onClick={handleProcess} disabled={!form.employee_id || !form.amount} className="px-4 py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-40 flex items-center gap-2">
                    Trigger Smart Contract
                    <ArrowRight size={14} />
                  </button>
                </div>
              </>
            )}

            {phase === 'processing' && (
              <div className="p-6">
                <h3 className="font-bold text-slate-900 mb-1 text-center">Processing Payroll</h3>
                <p className="text-xs text-slate-500 text-center mb-6">Executing smart contract pipeline</p>
                <div className="space-y-3">
                  {steps.map(step => (
                    <div key={step.id} className={`flex items-start gap-3 rounded-lg p-3 transition-all ${step.status === 'active' ? 'bg-cyan-50 border border-cyan-200' : step.status === 'done' ? 'bg-emerald-50 border border-emerald-200' : step.status === 'failed' ? 'bg-red-50 border border-red-200' : step.status === 'warning' ? 'bg-amber-50 border border-amber-200' : 'bg-slate-50 border border-slate-100'}`}>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${step.status === 'active' ? 'bg-cyan-100 text-cyan-600' : step.status === 'done' ? 'bg-emerald-100 text-emerald-600' : step.status === 'failed' ? 'bg-red-100 text-red-600' : step.status === 'warning' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'}`}>
                        {step.status === 'done' ? <CheckCircle size={14} /> : step.status === 'failed' ? <XCircle size={14} /> : step.status === 'active' ? <div className="w-3 h-3 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" /> : step.icon}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className={`text-sm font-medium ${step.status === 'active' ? 'text-cyan-900' : step.status === 'done' ? 'text-emerald-900' : step.status === 'failed' ? 'text-red-900' : 'text-slate-400'}`}>{step.label}</div>
                        {step.detail && <div className={`text-xs mt-0.5 font-mono ${step.status === 'failed' ? 'text-red-600' : 'text-slate-500'}`}>{step.detail}</div>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {phase === 'result' && (
              <div className="p-8 text-center">
                {result.success ? (
                  <>
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle size={28} className="text-emerald-600" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">Payment Complete</h3>
                    <p className="text-sm text-slate-500 mb-4">Stablecoin transferred & immutable payslip generated</p>
                    <div className="bg-slate-50 rounded-lg p-4 text-left space-y-2 mb-6">
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Transaction Hash</span>
                        <span className="font-mono text-xs text-slate-700">{shortenHash(result.hash ?? '', 8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Block Number</span>
                        <span className="font-mono text-xs text-slate-700">#{result.blockNumber?.toLocaleString()}</span>
                      </div>
                      {result.payslip && Object.entries(result.payslip).map(([k, v]) => (
                        <div key={k} className="flex justify-between">
                          <span className="text-xs text-slate-500 capitalize">{k.replace(/([A-Z])/g, ' $1')}</span>
                          <span className="text-xs text-slate-700 font-mono">{typeof v === 'string' ? (v.startsWith('0x') ? shortenHash(v, 4) : v) : String(v)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Status</span>
                        <span className="text-xs font-medium text-emerald-600">Confirmed & Payslip Minted</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      {result.haltReason === 'treasury' ? <AlertTriangle size={28} className="text-amber-600" /> : <XCircle size={28} className="text-red-600" />}
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">
                      {result.haltReason === 'treasury' ? 'Process Halted' : 'Payment Stopped'}
                    </h3>
                    <p className="text-sm text-red-600 mb-4">{result.error}</p>
                    <div className={`${result.haltReason === 'treasury' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'} rounded-lg p-3 text-xs mb-6`}>
                      {result.haltReason === 'treasury'
                        ? 'Finance team has been notified. Retry after treasury replenishment.'
                        : 'This payment has been flagged for manual review by HR management.'}
                    </div>
                  </>
                )}
                <button onClick={closeModal} className="px-6 py-2.5 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors">
                  Done
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
