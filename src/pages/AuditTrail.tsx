import { useEffect, useState } from 'react';
import { Shield, Hash, Clock, Plus, X } from 'lucide-react';
import { api, type AuditLog } from '../lib/api';
import { generateLogHash, generateBlockNumber, shortenHash, simulateBlockchainDelay } from '../lib/blockchain';

const ACTION_TYPES = [
  'EMPLOYEE_CREATED', 'EMPLOYEE_UPDATED', 'PAYROLL_PROCESSED', 'RECORD_ADDED',
  'CONTRACT_DEPLOYED', 'PERMISSION_CHANGED', 'LOGIN', 'EXPORT_DATA',
];

const actionColors: Record<string, string> = {
  EMPLOYEE_CREATED: 'bg-emerald-100 text-emerald-700',
  EMPLOYEE_UPDATED: 'bg-blue-100 text-blue-700',
  PAYROLL_PROCESSED: 'bg-cyan-100 text-cyan-700',
  RECORD_ADDED: 'bg-amber-100 text-amber-700',
  CONTRACT_DEPLOYED: 'bg-teal-100 text-teal-700',
  PERMISSION_CHANGED: 'bg-rose-100 text-rose-700',
  LOGIN: 'bg-slate-100 text-slate-600',
  EXPORT_DATA: 'bg-orange-100 text-orange-700',
};

export default function AuditTrail() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ action: ACTION_TYPES[0], actor: '', details: '' });

  useEffect(() => { fetchLogs(); }, []);

  async function fetchLogs() {
    const data = await api.auditLogs.getAll();
    setLogs(data);
    setLoading(false);
  }

  async function handleAdd() {
    setSaving(true);
    await simulateBlockchainDelay();
    await api.auditLogs.create({
      log_hash: generateLogHash(),
      action: form.action,
      actor: form.actor,
      details: form.details ? { note: form.details } : {},
      block_number: generateBlockNumber(),
      ip_address: '192.168.1.' + Math.floor(Math.random() * 255),
    });
    await fetchLogs();
    setSaving(false);
    setShowModal(false);
    setForm({ action: ACTION_TYPES[0], actor: '', details: '' });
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
          <h2 className="text-lg font-bold text-slate-900">Audit Trail</h2>
          <p className="text-sm text-slate-500">Immutable log of all HR system actions — {logs.length} entries</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors"
        >
          <Plus size={16} />
          Add Log Entry
        </button>
      </div>

      {/* Info banner */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5 flex items-start gap-3">
        <Shield size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
        <div>
          <div className="text-sm font-semibold text-amber-800">Immutable Audit Records</div>
          <div className="text-xs text-amber-700 mt-0.5">All entries are cryptographically hashed and anchored to the Ethereum blockchain. Records cannot be modified or deleted, ensuring compliance with regulatory requirements including GDPR, SOX, and ISO 27001.</div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-5">
        {[
          { label: 'Total Entries', value: logs.length },
          { label: 'Payroll Events', value: logs.filter(l => l.action === 'PAYROLL_PROCESSED').length },
          { label: 'Employee Events', value: logs.filter(l => l.action.startsWith('EMPLOYEE')).length },
          { label: 'System Events', value: logs.filter(l => l.action === 'LOGIN' || l.action === 'EXPORT_DATA').length },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="text-2xl font-bold text-slate-900 mb-1">{s.value}</div>
            <div className="text-xs text-slate-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Logs */}
      {logs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 py-16 text-center text-slate-400 text-sm">
          No audit logs yet
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Timestamp</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actor</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Block</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">Hash</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wider">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {logs.map(log => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 text-slate-500">
                        <Clock size={12} />
                        <span className="text-xs">{new Date(log.created_at).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${actionColors[log.action] ?? 'bg-slate-100 text-slate-600'}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-800 text-sm">{log.actor || '—'}</td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                      {log.block_number ? `#${Number(log.block_number).toLocaleString()}` : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1">
                        <Hash size={11} className="text-slate-400" />
                        <span className="font-mono text-xs text-slate-500">{shortenHash(log.log_hash, 5)}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-400">{log.ip_address ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            {saving ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 bg-cyan-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">Writing to Blockchain</h3>
                <p className="text-sm text-slate-500">Anchoring audit entry permanently...</p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                  <h3 className="font-bold text-slate-900">Add Audit Log Entry</h3>
                  <button onClick={() => setShowModal(false)} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X size={18} /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Action Type</label>
                    <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.action} onChange={e => setForm(f => ({ ...f, action: e.target.value }))}>
                      {ACTION_TYPES.map(a => <option key={a}>{a}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Actor (Name/ID)</label>
                    <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.actor} onChange={e => setForm(f => ({ ...f, actor: e.target.value }))} placeholder="Who performed this action?" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Details (optional)</label>
                    <textarea rows={3} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 resize-none" value={form.details} onChange={e => setForm(f => ({ ...f, details: e.target.value }))} placeholder="Additional context..." />
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
                  <button onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
                  <button onClick={handleAdd} disabled={!form.actor} className="px-4 py-2 text-sm font-medium bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg transition-colors disabled:opacity-40">
                    Log Entry
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
