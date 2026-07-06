import { useEffect, useState } from 'react';
import { Plus, Search, ExternalLink, CheckCircle, XCircle, CreditCard as Edit2, X, Upload, FileText, Trash2, Download, Award } from 'lucide-react';
import { api, type Employee, type PayGrade, type EmployeeDocument, DOCUMENT_TYPES } from '../lib/api';
import { formatWalletAddress, generateRecordHash } from '../lib/blockchain';

const DEPARTMENTS = ['Engineering', 'Finance', 'Human Resources', 'Marketing', 'Product', 'Operations', 'Sales'];

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [grades, setGrades] = useState<PayGrade[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDocsModal, setShowDocsModal] = useState(false);
  const [editEmployee, setEditEmployee] = useState<Employee | null>(null);
  const [docEmployee, setDocEmployee] = useState<Employee | null>(null);
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [docForm, setDocForm] = useState({ title: '', document_type: 'other' as string });
  const [docFile, setDocFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    full_name: '', email: '', department: DEPARTMENTS[0], position: '',
    grade_id: '', salary: '', hire_date: '', status: 'active',
  });

  useEffect(() => { fetchEmployees(); }, []);

  async function fetchEmployees() {
    const [data, gradeData] = await Promise.all([
      api.employees.getAll(),
      api.payGrades.getAll(),
    ]);
    setEmployees(data);
    setGrades(gradeData);
    setLoading(false);
  }

  function handleGradeChange(gradeId: string) {
    const grade = grades.find(g => g.id === gradeId);
    setForm(f => ({
      ...f,
      grade_id: gradeId,
      salary: grade ? String(grade.min_salary + Math.round((grade.max_salary - grade.min_salary) / 2)) : f.salary,
    }));
  }

  function openAdd() {
    setEditEmployee(null);
    setSaveError('');
    setForm({ full_name: '', email: '', department: DEPARTMENTS[0], position: '', grade_id: '', salary: '', hire_date: '', status: 'active' });
    setShowModal(true);
  }

  function openEdit(emp: Employee) {
    setEditEmployee(emp);
    setSaveError('');
    setForm({
      full_name: emp.full_name, email: emp.email, department: emp.department,
      position: emp.position, grade_id: emp.grade_id ?? '',
      salary: String(emp.salary), hire_date: emp.hire_date, status: emp.status,
    });
    setShowModal(true);
  }

  async function openDocs(emp: Employee) {
    setDocEmployee(emp);
    setDocForm({ title: '', document_type: 'other' });
    setDocFile(null);
    const docs = await api.employeeDocuments.getAll(emp.id);
    setDocuments(docs);
    setShowDocsModal(true);
  }

  async function handleSave() {
    setSaving(true);
    setSaveError('');
    const payload = {
      full_name: form.full_name, email: form.email, department: form.department,
      position: form.position, grade_id: form.grade_id || null,
      salary: parseFloat(form.salary) || 0,
      hire_date: form.hire_date, status: form.status,
    };
    try {
      if (editEmployee) {
        await api.employees.update(editEmployee.id, payload);
      } else {
        const count = employees.length + 1;
        await api.employees.create({
          ...payload,
          employee_id: `EMP-${String(count).padStart(3, '0')}`,
          blockchain_id: `CHAIN-${generateRecordHash().slice(0, 8)}`,
          wallet_address: null,
        });
      }
      await fetchEmployees();
      setShowModal(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save employee');
    }
    setSaving(false);
  }

  async function handleUploadDoc() {
    if (!docEmployee || !docFile || !docForm.title) return;
    setUploading(true);
    const uploaded = await api.upload.file(docFile, docEmployee.id);
    await api.employeeDocuments.create({
      employee_id: docEmployee.id,
      document_type: docForm.document_type,
      title: docForm.title,
      file_name: uploaded.file_name,
      file_path: uploaded.file_path,
      file_size: uploaded.file_size,
      mime_type: uploaded.mime_type,
      file_hash: uploaded.file_hash,
    });
    const docs = await api.employeeDocuments.getAll(docEmployee.id);
    setDocuments(docs);
    setDocForm({ title: '', document_type: 'other' });
    setDocFile(null);
    setUploading(false);
  }

  async function handleDeleteDoc(id: string) {
    await api.employeeDocuments.delete(id);
    if (docEmployee) {
      setDocuments(await api.employeeDocuments.getAll(docEmployee.id));
    }
  }

  const filtered = employees.filter(e =>
    e.full_name.toLowerCase().includes(search.toLowerCase()) ||
    e.department.toLowerCase().includes(search.toLowerCase()) ||
    e.employee_id.toLowerCase().includes(search.toLowerCase())
  );

  const statusBadge: Record<string, string> = {
    active: 'bg-emerald-100 text-emerald-700',
    on_leave: 'bg-amber-100 text-amber-700',
    inactive: 'bg-red-100 text-red-700',
  };

  const selectedGrade = grades.find(g => g.id === form.grade_id);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Employee Registry</h2>
          <p className="text-sm text-slate-500">Blockchain-verified employee profiles — {employees.length} records</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors shadow-sm"
        >
          <Plus size={16} />
          Add Employee
        </button>
      </div>

      <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2.5 mb-4 max-w-md">
        <Search size={16} className="text-slate-400" />
        <input
          type="text"
          placeholder="Search employees..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="outline-none text-sm text-slate-700 placeholder-slate-400 flex-1"
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Employee</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Grade / Level</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Department</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Salary</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Wallet</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Docs</th>
                <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(emp => (
                <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {emp.full_name.split(' ').map(n => n[0]).join('').slice(0, 2)}
                      </div>
                      <div>
                        <div className="font-medium text-slate-900">{emp.full_name}</div>
                        <div className="text-xs text-slate-400">{emp.employee_id} · {emp.position}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    {emp.pay_grade ? (
                      <div>
                        <div className="flex items-center gap-1.5">
                          <Award size={13} className="text-amber-500" />
                          <span className="font-medium text-slate-800">{emp.pay_grade.code}</span>
                          <span className="text-xs text-slate-400">L{emp.pay_grade.level}</span>
                        </div>
                        <div className="text-xs text-slate-500">{emp.pay_grade.name}</div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Not assigned</span>
                    )}
                  </td>
                  <td className="px-5 py-4 text-slate-600">{emp.department}</td>
                  <td className="px-5 py-4 font-medium text-slate-800">
                    ₦{Number(emp.salary).toLocaleString()}<span className="text-xs text-slate-400">/yr</span>
                    {emp.pay_grade && (
                      <div className="text-xs text-slate-400">₦{Number(emp.pay_grade.monthly_salary).toLocaleString()}/mo</div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    {emp.wallet_address ? (
                      <div className="flex items-center gap-1.5">
                        <CheckCircle size={13} className="text-emerald-500" />
                        <span className="font-mono text-xs text-slate-500">{formatWalletAddress(emp.wallet_address)}</span>
                        <ExternalLink size={11} className="text-slate-400" />
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        <XCircle size={13} className="text-slate-300" />
                        <span className="text-xs text-slate-400">Not linked</span>
                      </div>
                    )}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${statusBadge[emp.status] ?? 'bg-slate-100 text-slate-600'}`}>
                      {emp.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-5 py-4">
                    <button
                      onClick={() => openDocs(emp)}
                      className={`text-xs font-medium px-2 py-1 rounded-full transition-colors ${
                        (emp.document_count ?? 0) > 0
                          ? 'bg-cyan-100 text-cyan-700 hover:bg-cyan-200'
                          : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                      }`}
                      title="View documents"
                    >
                      {(emp.document_count ?? 0) > 0 ? `${emp.document_count} file${emp.document_count === 1 ? '' : 's'}` : 'Upload'}
                    </button>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-1">
                      <button onClick={() => openEdit(emp)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors" title="Edit">
                        <Edit2 size={14} />
                      </button>
                      <button onClick={() => openDocs(emp)} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-cyan-600 transition-colors" title="Documents">
                        <FileText size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-12 text-center text-slate-400 text-sm">No employees found</div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-bold text-slate-900">{editEmployee ? 'Edit Employee' : 'Add Employee'}</h3>
              <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                  <input type="email" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Department</label>
                  <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}>
                    {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Position</label>
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">Pay Grade / Level</label>
                  <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.grade_id} onChange={e => handleGradeChange(e.target.value)}>
                    <option value="">Select grade...</option>
                    {grades.map(g => (
                      <option key={g.id} value={g.id}>{g.code} — {g.name} (Level {g.level}) · ₦{Number(g.monthly_salary).toLocaleString()}/mo</option>
                    ))}
                  </select>
                  {selectedGrade && (
                    <div className="mt-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                      Salary band: ₦{Number(selectedGrade.min_salary).toLocaleString()} – ₦{Number(selectedGrade.max_salary).toLocaleString()}/yr
                      · Monthly: ₦{Number(selectedGrade.monthly_salary).toLocaleString()}
                    </div>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Annual Salary (₦)</label>
                  <input type="number" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={form.salary} onChange={e => setForm(f => ({ ...f, salary: e.target.value }))} />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Hire Date</label>
                  <input type="date" className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100" value={form.hire_date} onChange={e => setForm(f => ({ ...f, hire_date: e.target.value }))} />
                </div>
                {editEmployee && (
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">Status</label>
                    <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      <option value="active">Active</option>
                      <option value="on_leave">On Leave</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                )}
              </div>
              {saveError && (
                <div className="text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">{saveError}</div>
              )}
            </div>
            <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
              <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
              <button onClick={handleSave} disabled={saving} className="px-4 py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-50 flex items-center gap-2">
                {saving && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Documents Modal */}
      {showDocsModal && docEmployee && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[90vh] overflow-auto">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-bold text-slate-900">Employee Documents</h3>
                <p className="text-xs text-slate-500">{docEmployee.full_name} · {docEmployee.employee_id}</p>
              </div>
              <button onClick={() => setShowDocsModal(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="border border-slate-200 rounded-lg p-4 space-y-3 bg-slate-50">
                <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Upload New Document</div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                  <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 bg-white" value={docForm.title} onChange={e => setDocForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Employment Contract" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Document Type</label>
                  <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 bg-white" value={docForm.document_type} onChange={e => setDocForm(f => ({ ...f, document_type: e.target.value }))}>
                    {DOCUMENT_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.replace('_', ' ')}</option>)}
                  </select>
                </div>
                <div
                  className="border-2 border-dashed border-slate-300 rounded-lg p-4 text-center hover:border-cyan-400 transition-colors cursor-pointer bg-white"
                  onClick={() => document.getElementById('emp-doc-input')?.click()}
                >
                  <input id="emp-doc-input" type="file" className="hidden" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.gif,.webp" onChange={e => setDocFile(e.target.files?.[0] ?? null)} />
                  {docFile ? (
                    <div className="flex items-center justify-center gap-2">
                      <FileText size={16} className="text-emerald-500" />
                      <span className="text-sm text-slate-700">{docFile.name}</span>
                      <span className="text-xs text-slate-400">({(docFile.size / 1024).toFixed(1)} KB)</span>
                    </div>
                  ) : (
                    <>
                      <Upload size={20} className="text-slate-400 mx-auto mb-1" />
                      <div className="text-xs text-slate-500">Click to select file (PDF, DOC, image)</div>
                    </>
                  )}
                </div>
                <button
                  onClick={handleUploadDoc}
                  disabled={uploading || !docFile || !docForm.title}
                  className="w-full py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {uploading && <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />}
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </button>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Uploaded Documents ({documents.length})</div>
                {documents.length === 0 ? (
                  <div className="text-center py-6 text-slate-400 text-sm">No documents uploaded yet</div>
                ) : (
                  documents.map(doc => (
                    <div key={doc.id} className="flex items-center gap-3 p-3 border border-slate-200 rounded-lg hover:bg-slate-50">
                      <FileText size={16} className="text-cyan-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium text-slate-800 truncate">{doc.title}</div>
                        <div className="text-xs text-slate-400 capitalize">{doc.document_type.replace('_', ' ')} · {doc.file_name} · {(doc.file_size / 1024).toFixed(1)} KB</div>
                      </div>
                      <a href={api.employeeDocuments.downloadUrl(doc.id)} download={doc.file_name} className="p-1.5 rounded hover:bg-slate-100 text-slate-400 hover:text-cyan-600" title="Download">
                        <Download size={14} />
                      </a>
                      <button onClick={() => handleDeleteDoc(doc.id)} className="p-1.5 rounded hover:bg-red-50 text-slate-400 hover:text-red-600" title="Delete">
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
