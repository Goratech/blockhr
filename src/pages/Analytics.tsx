import { useEffect, useState } from 'react';
import { TrendingUp, Banknote, Users, BarChart2 } from 'lucide-react';
import { api, type Employee, type PayrollTransaction } from '../lib/api';

export default function Analytics() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [transactions, setTransactions] = useState<PayrollTransaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.analytics.getData().then(({ employees: emps, transactions: txs }) => {
      setEmployees(emps);
      setTransactions(txs);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  // Department distribution
  const deptMap: Record<string, number> = {};
  employees.forEach(e => { deptMap[e.department] = (deptMap[e.department] ?? 0) + 1; });
  const deptData = Object.entries(deptMap).sort((a, b) => b[1] - a[1]);
  const maxDept = Math.max(...deptData.map(d => d[1]));

  // Salary distribution
  const salaryBuckets: Record<string, number> = { '<₦80k': 0, '₦80-100k': 0, '₦100-120k': 0, '>₦120k': 0 };
  employees.forEach(e => {
    const sal = Number(e.salary);
    if (sal < 80000) salaryBuckets['<₦80k']++;
    else if (sal < 100000) salaryBuckets['₦80-100k']++;
    else if (sal < 120000) salaryBuckets['₦100-120k']++;
    else salaryBuckets['>₦120k']++;
  });

  // Payment types
  const typeMap: Record<string, number> = {};
  transactions.forEach(t => { typeMap[t.payment_type] = (typeMap[t.payment_type] ?? 0) + Number(t.amount); });

  // Blockchain stats
  const confirmedTx = transactions.filter(t => t.status === 'confirmed');
  const totalGas = transactions.reduce((s, t) => s + Number(t.gas_fee), 0);
  const avgTxValue = confirmedTx.length > 0 ? confirmedTx.reduce((s, t) => s + Number(t.amount), 0) / confirmedTx.length : 0;

  const colors = ['bg-cyan-500', 'bg-blue-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500', 'bg-teal-500'];

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-900">Analytics</h2>
        <p className="text-sm text-slate-500">HR performance metrics and blockchain transaction insights</p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Headcount', value: employees.length, icon: <Users size={18} className="text-blue-600" />, bg: 'bg-blue-100' },
          { label: 'Annual Payroll', value: `₦${employees.reduce((s, e) => s + Number(e.salary), 0).toLocaleString()}`, icon: <Banknote size={18} className="text-emerald-600" />, bg: 'bg-emerald-100' },
          { label: 'Avg Transaction', value: `₦${avgTxValue.toLocaleString('en-US', { maximumFractionDigits: 0 })}`, icon: <TrendingUp size={18} className="text-cyan-600" />, bg: 'bg-cyan-100' },
          { label: 'Total Gas Paid', value: `${totalGas.toFixed(4)} ETH`, icon: <BarChart2 size={18} className="text-amber-600" />, bg: 'bg-amber-100' },
        ].map(k => (
          <div key={k.label} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className={`w-9 h-9 rounded-lg ${k.bg} flex items-center justify-center mb-3`}>{k.icon}</div>
            <div className="text-xl font-bold text-slate-900 mb-0.5">{k.value}</div>
            <div className="text-xs text-slate-500">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Employees by Department */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4">Employees by Department</h3>
          <div className="space-y-3">
            {deptData.map(([dept, count], i) => (
              <div key={dept}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-700">{dept}</span>
                  <span className="text-sm font-semibold text-slate-900">{count}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${colors[i % colors.length]}`}
                    style={{ width: `${(count / maxDept) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Salary Distribution */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4">Salary Distribution</h3>
          <div className="grid grid-cols-2 gap-3">
            {Object.entries(salaryBuckets).map(([range, count], i) => (
              <div key={range} className={`rounded-lg p-4 border ${['border-cyan-200 bg-cyan-50', 'border-blue-200 bg-blue-50', 'border-emerald-200 bg-emerald-50', 'border-amber-200 bg-amber-50'][i]}`}>
                <div className={`text-2xl font-bold mb-1 ${['text-cyan-700', 'text-blue-700', 'text-emerald-700', 'text-amber-700'][i]}`}>{count}</div>
                <div className="text-xs text-slate-600">{range}/yr</div>
              </div>
            ))}
          </div>
        </div>

        {/* Payment Type Breakdown */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4">Payments by Type (Total Value)</h3>
          {Object.keys(typeMap).length === 0 ? (
            <div className="py-8 text-center text-slate-400 text-sm">No payment data yet</div>
          ) : (
            <div className="space-y-3">
              {Object.entries(typeMap).sort((a, b) => b[1] - a[1]).map(([type, amount], i) => {
                const maxAmt = Math.max(...Object.values(typeMap));
                return (
                  <div key={type}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm text-slate-700 capitalize">{type}</span>
                      <span className="text-sm font-semibold text-slate-900">₦{amount.toLocaleString()}</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${colors[i % colors.length]}`}
                        style={{ width: `${(amount / maxAmt) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Blockchain Health */}
        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900 mb-4">Blockchain Health Metrics</h3>
          <div className="space-y-4">
            {[
              { label: 'Transaction Success Rate', value: transactions.length > 0 ? `${Math.round((confirmedTx.length / transactions.length) * 100)}%` : 'N/A', bar: transactions.length > 0 ? (confirmedTx.length / transactions.length) : 0, color: 'bg-emerald-500' },
              { label: 'Avg Confirmation Time', value: '~14 sec', bar: 0.85, color: 'bg-cyan-500' },
              { label: 'Network Uptime (30d)', value: '99.97%', bar: 0.9997, color: 'bg-blue-500' },
              { label: 'Data Integrity Score', value: '100%', bar: 1, color: 'bg-teal-500' },
            ].map(m => (
              <div key={m.label}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm text-slate-600">{m.label}</span>
                  <span className="text-sm font-bold text-slate-900">{m.value}</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${m.color}`} style={{ width: `${m.bar * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Employee Status Summary */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-900 mb-4">Employee Status Overview</h3>
        <div className="flex flex-wrap gap-4">
          {(['active', 'on_leave', 'inactive'] as const).map(status => {
            const count = employees.filter(e => e.status === status).length;
            const pct = employees.length > 0 ? Math.round((count / employees.length) * 100) : 0;
            const styles: Record<string, string> = {
              active: 'border-emerald-200 bg-emerald-50 text-emerald-700',
              on_leave: 'border-amber-200 bg-amber-50 text-amber-700',
              inactive: 'border-slate-200 bg-slate-50 text-slate-600',
            };
            return (
              <div key={status} className={`flex-1 min-w-32 rounded-xl border p-4 ${styles[status]}`}>
                <div className="text-3xl font-bold mb-1">{count}</div>
                <div className="text-sm font-medium capitalize mb-0.5">{status.replace('_', ' ')}</div>
                <div className="text-xs opacity-70">{pct}% of workforce</div>
              </div>
            );
          })}
          <div className="flex-1 min-w-32 rounded-xl border border-cyan-200 bg-cyan-50 p-4">
            <div className="text-3xl font-bold text-cyan-700 mb-1">{employees.filter(e => e.wallet_address).length}</div>
            <div className="text-sm font-medium text-cyan-700 mb-0.5">Wallet Linked</div>
            <div className="text-xs text-cyan-600 opacity-70">Ready for on-chain pay</div>
          </div>
        </div>
      </div>
    </div>
  );
}
