import { useEffect, useState } from 'react';
import { Plus, Search, X, CalendarOff, AlertTriangle, CheckCircle, Ban } from 'lucide-react';
import { api, type EmployeeAbsence, type Employee, ABSENCE_TYPES, previewAbsenceDeduction } from '../lib/api';

export default function Absences() {
  const [absences, setAbsences] = useState<EmployeeAbsence[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [form, setForm] = useState({
    employee_id: '', absence_date: '', end_date: '', days_count: '1',
    absence_type: 'unexcused', reason: '', notes: '',
  });

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [abs, emps] = await Promise.all([
      api.absences.getAll(),
      api.employees.getAll(),
    ]);
    setAbsences(abs);
    setEmployees(emps);
    setLoading(false);
  }

  function openAdd() {
    setForm({ employee_id: '', absence_date: '', end_date: '', days_count: '1', absence_type: 'unexcused', reason: '', notes: '' });
    setShowModal(true);
  }

  function handleDaysChange(start: string, end: string) {
    if (start && end) {
      const diff = Math.ceil((new Date(end).getTime() - new Date(start).getTime()) / (1000 * 60 * 60 * 24)) + 1;
      if (diff > 0) setForm(f => ({ ...f, days_count: String(diff) }));
    }
  }

  async function handleSave() {
    setSaving(true);
    await api.absences.create({
      employee_id: form.employee_id,
      absence_date: form.absence_date,
      end_date: form.end_date || null,
      days_count: parseFloat(form.days_count) || 1,
      absence_type: form.absence_type,
      reason: form.reason || null,
      notes: form.notes || null,
      marked_by: 'HR Department',
    });
    await fetchAll();
    setSaving(false);
    setShowModal(false);
  }

  async function handleWaive(id: string) {
    await api.absences.update(id, { status: 'waived' });
    await fetchAll();
  }

  const filtered = absences.filter(a => {
    const matchFilter = filter === 'all' || a.status === filter;
    const matchSearch = !search ||
      a.employees?.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      a.reason?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const totalPendingDeductions = absences
    .filter(a => a.status === 'pending')
    .reduce((s, a) => s + a.deduction_amount, 0);

  const statusBadge: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    applied: 'bg-emerald-100 text-emerald-700',
    waived: 'bg-slate-100 text-slate-600',
  };

  const typeInfo = ABSENCE_TYPES.find(t => t.value === form.absence_type);
  const selectedEmployee = employees.find(e => e.id === form.employee_id);
  const deductionPreview = selectedEmployee && form.days_count
    ? previewAbsenceDeduction(selectedEmployee, parseFloat(form.days_count) || 1, form.absence_type)
    : null;

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Absence Management</h2>
          <p className="text-sm text-slate-500">HR-marked absences with automatic salary deductions</p>
        </div>
        <button onClick={openAdd} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
          <Plus size={16} />
          Mark Absence
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Records', value: absences.length, color: 'text-slate-700' },
          { label: 'Pending Deductions', value: absences.filter(a => a.status === 'pending').length, color: 'text-amber-600' },
          { label: 'Applied', value: absences.filter(a => a.status === 'applied').length, color: 'text-emerald-600' },
          { label: 'Pending Amount', value: `₦${totalPendingDeductions.toLocaleString()}`, color: 'text-red-600' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className={`text-2xl font-bold ${s.color} mb-1`}>{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 max-w-xs">
          <Search size={15} className="text-slate-400" />
          <input type="text" placeholder="Search absences..." value={search} onChange={e => setSearch(e.target.value)} className="outline-none text-sm text-slate-700 flex-1" />
        </div>
        <div className="flex gap-2">
          {['all', 'pending', 'applied', 'waived'].map(f => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${filter === f ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{f}</button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Employee</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date(s)</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Type</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Days</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Deduction</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Reason</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(abs => (
                <tr key={abs.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="font-medium text-slate-900">{abs.employees?.full_name ?? '—'}</div>
                    <div className="text-xs text-slate-400">{abs.employees?.employee_id}</div>
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <CalendarOff size={13} className="text-slate-400" />
                      {new Date(abs.absence_date).toLocaleDateString()}
                    </div>
                    {abs.end_date && abs.end_date !== abs.absence_date && (
                      <div className="text-xs text-slate-400">to {new Date(abs.end_date).toLocaleDateString()}</div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className="text-xs capitalize text-slate-600">{abs.absence_type.replace('_', ' ')}</span>
                  </td>
                  <td className="px-5 py-4 font-medium text-slate-800">{abs.days_count}</td>
                  <td className="px-5 py-4">
                    {abs.deduction_amount > 0 ? (
                      <span className="font-medium text-red-600">-₦{Number(abs.deduction_amount).toLocaleString()}</span>
                    ) : (
                      <span className="text-xs text-slate-400">No deduction</span>
                    )}
                    <div className="text-xs text-slate-400">@ ₦{Number(abs.daily_rate).toLocaleString()}/day</div>
                  </td>
                  <td className="px-5 py-4 text-slate-600 max-w-[180px] truncate">{abs.reason ?? '—'}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full capitalize ${statusBadge[abs.status] ?? 'bg-slate-100 text-slate-600'}`}>
                      {abs.status}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    {abs.status === 'pending' && (
                      <button onClick={() => handleWaive(abs.id)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700" title="Waive deduction">
                        <Ban size={14} />
                      </button>
                    )}
                    {abs.status === 'applied' && <CheckCircle size={14} className="text-emerald-500" />}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && <div className="py-12 text-center text-slate-400 text-sm">No absence records found</div>}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900">Mark Employee Absence</h3>
                <p className="text-xs text-slate-500 mt-0.5">Deduction calculated automatically from salary</p>
              </div>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X size={18} /></button>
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
                  <label className="block text-xs font-medium text-slate-600 mb-1">Start Date</label>
                  <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.absence_date} onChange={e => { setForm(f => ({ ...f, absence_date: e.target.value })); handleDaysChange(e.target.value, form.end_date); }} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">End Date (optional)</label>
                  <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.end_date} onChange={e => { setForm(f => ({ ...f, end_date: e.target.value })); handleDaysChange(form.absence_date, e.target.value); }} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Days Count</label>
                  <input type="number" step="0.5" min="0.5" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.days_count} onChange={e => setForm(f => ({ ...f, days_count: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Absence Type</label>
                  <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.absence_type} onChange={e => setForm(f => ({ ...f, absence_type: e.target.value }))}>
                    {ABSENCE_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
              </div>
              {typeInfo && (
                <div className={`p-2.5 rounded-lg text-xs flex items-start gap-2 ${typeInfo.deducts ? 'bg-red-50 border border-red-200 text-red-700' : 'bg-emerald-50 border border-emerald-200 text-emerald-700'}`}>
                  {typeInfo.deducts ? <AlertTriangle size={14} className="flex-shrink-0 mt-0.5" /> : <CheckCircle size={14} className="flex-shrink-0 mt-0.5" />}
                  {typeInfo.deducts
                    ? 'This absence type will trigger an automatic salary deduction at next payroll.'
                    : 'This absence type is excused — no salary deduction will apply.'}
                </div>
              )}
              {deductionPreview && typeInfo?.deducts && (
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <div className="font-semibold text-slate-700">Estimated Deduction</div>
                  <div className="flex justify-between text-slate-600">
                    <span>Base monthly (grade)</span>
                    <span>₦{deductionPreview.baseMonthly.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>Daily rate</span>
                    <span>₦{deductionPreview.dailyRate.toLocaleString()}/day</span>
                  </div>
                  <div className="flex justify-between font-bold text-red-600 pt-1 border-t border-slate-200">
                    <span>Total deduction</span>
                    <span>-₦{deductionPreview.deductionAmount.toLocaleString()}</span>
                  </div>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Reason</label>
                <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.reason} onChange={e => setForm(f => ({ ...f, reason: e.target.value }))} placeholder="Reason for absence..." />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Notes (optional)</label>
                <textarea rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 resize-none" value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.employee_id || !form.absence_date} className="px-4 py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-40 flex items-center gap-2">
                {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {saving ? 'Saving...' : 'Mark Absence'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
