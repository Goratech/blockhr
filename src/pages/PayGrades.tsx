import { useEffect, useState } from 'react';
import { Plus, Award, Edit2, X, Users } from 'lucide-react';
import { api, type PayGrade } from '../lib/api';

const emptyForm = {
  code: '', name: '', level: '1', min_salary: '', max_salary: '', monthly_salary: '', description: '',
};

export default function PayGrades() {
  const [grades, setGrades] = useState<PayGrade[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editGrade, setEditGrade] = useState<PayGrade | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { fetchGrades(); }, []);

  async function fetchGrades() {
    setGrades(await api.payGrades.getAll());
    setLoading(false);
  }

  function openAdd() {
    setEditGrade(null);
    setForm(emptyForm);
    setShowModal(true);
  }

  function openEdit(grade: PayGrade) {
    setEditGrade(grade);
    setForm({
      code: grade.code,
      name: grade.name,
      level: String(grade.level),
      min_salary: String(grade.min_salary),
      max_salary: String(grade.max_salary),
      monthly_salary: String(grade.monthly_salary),
      description: grade.description ?? '',
    });
    setShowModal(true);
  }

  function handleBandChange(min: string, max: string) {
    const minVal = parseFloat(min) || 0;
    const maxVal = parseFloat(max) || 0;
    const monthly = minVal && maxVal ? String(Math.round((minVal + maxVal) / 24)) : form.monthly_salary;
    setForm(f => ({ ...f, min_salary: min, max_salary: max, monthly_salary: monthly }));
  }

  async function handleSave() {
    setSaving(true);
    const payload = {
      code: form.code,
      name: form.name,
      level: parseInt(form.level, 10) || 1,
      min_salary: parseFloat(form.min_salary) || 0,
      max_salary: parseFloat(form.max_salary) || 0,
      monthly_salary: parseFloat(form.monthly_salary) || 0,
      description: form.description || null,
    };
    if (editGrade) {
      await api.payGrades.update(editGrade.id, payload);
    } else {
      await api.payGrades.create(payload);
    }
    await fetchGrades();
    setSaving(false);
    setShowModal(false);
  }

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Pay Grades & Levels</h2>
          <p className="text-sm text-slate-500">Define salary bands and monthly pay linked to employee grades</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Add Grade
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {grades.map(grade => (
          <div key={grade.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <Award size={18} className="text-amber-600" />
                </div>
                <div>
                  <div className="font-bold text-slate-900">{grade.code}</div>
                  <div className="text-xs text-slate-500">Level {grade.level}</div>
                </div>
              </div>
              <button onClick={() => openEdit(grade)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700">
                <Edit2 size={14} />
              </button>
            </div>
            <div className="text-sm font-medium text-slate-800 mb-2">{grade.name}</div>
            {grade.description && <div className="text-xs text-slate-500 mb-3">{grade.description}</div>}
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">Annual band</span>
                <span className="font-medium text-slate-800">₦{Number(grade.min_salary).toLocaleString()} – ₦{Number(grade.max_salary).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Monthly pay</span>
                <span className="font-bold text-cyan-600">₦{Number(grade.monthly_salary).toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center pt-1">
                <span className="text-slate-500 flex items-center gap-1"><Users size={12} /> Employees</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">{grade.employee_count ?? 0}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Code</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Level</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Name</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Annual Range</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Monthly</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Staff</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {grades.map(grade => (
                <tr key={grade.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4 font-bold text-slate-900">{grade.code}</td>
                  <td className="px-5 py-4 text-slate-600">L{grade.level}</td>
                  <td className="px-5 py-4 text-slate-800">{grade.name}</td>
                  <td className="px-5 py-4 text-slate-600">₦{Number(grade.min_salary).toLocaleString()} – ₦{Number(grade.max_salary).toLocaleString()}</td>
                  <td className="px-5 py-4 font-medium text-cyan-600">₦{Number(grade.monthly_salary).toLocaleString()}</td>
                  <td className="px-5 py-4 text-slate-600">{grade.employee_count ?? 0}</td>
                  <td className="px-5 py-4">
                    <button onClick={() => openEdit(grade)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700">
                      <Edit2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">{editGrade ? 'Edit Pay Grade' : 'Add Pay Grade'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X size={18} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Code</label>
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 uppercase" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))} placeholder="G8" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Level</label>
                  <input type="number" min="1" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.level} onChange={e => setForm(f => ({ ...f, level: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Grade Name</label>
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Senior Manager" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Min Annual Salary (₦)</label>
                  <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.min_salary} onChange={e => handleBandChange(e.target.value, form.max_salary)} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Max Annual Salary (₦)</label>
                  <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.max_salary} onChange={e => handleBandChange(form.min_salary, e.target.value)} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Monthly Salary (₦)</label>
                  <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.monthly_salary} onChange={e => setForm(f => ({ ...f, monthly_salary: e.target.value }))} />
                  <p className="text-xs text-slate-400 mt-1">Used for payroll calculations and absence deductions</p>
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
                  <textarea rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg">Cancel</button>
              <button onClick={handleSave} disabled={saving || !form.code || !form.name} className="px-4 py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg disabled:opacity-40 flex items-center gap-2">
                {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {saving ? 'Saving...' : 'Save Grade'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
