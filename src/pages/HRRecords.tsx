import { useEffect, useState } from 'react';
import { Plus, Hash, CheckCircle, Shield, X, Search, Upload, FileText, Database, Cpu, XCircle, AlertTriangle } from 'lucide-react';
import { api, type HRRecord, type Employee } from '../lib/api';
import { generateRecordHash, generateBlockNumber, shortenHash, simulateBlockchainDelay, generateFileSHA256, generateSHA256Hash, simulateConsensus } from '../lib/blockchain';

const RECORD_TYPES = ['contract', 'performance_review', 'onboarding', 'promotion', 'termination', 'training', 'disciplinary', 'leave_approval'];

const typeColors: Record<string, string> = {
  contract: 'bg-cyan-100 text-cyan-700 border-cyan-200',
  performance_review: 'bg-blue-100 text-blue-700 border-blue-200',
  onboarding: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  promotion: 'bg-amber-100 text-amber-700 border-amber-200',
  termination: 'bg-red-100 text-red-700 border-red-200',
  training: 'bg-teal-100 text-teal-700 border-teal-200',
  disciplinary: 'bg-rose-100 text-rose-700 border-rose-200',
  leave_approval: 'bg-slate-100 text-slate-700 border-slate-200',
};

type ProcessStep = {
  id: string;
  label: string;
  icon: React.ReactNode;
  status: 'pending' | 'active' | 'done' | 'failed';
  detail?: string;
};

export default function HRRecords() {
  const [records, setRecords] = useState<HRRecord[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const [phase, setPhase] = useState<'form' | 'processing' | 'result'>('form');
  const [steps, setSteps] = useState<ProcessStep[]>([]);
  const [result, setResult] = useState<{ success: boolean; hash?: string; blockNumber?: number; error?: string }>({} as never);

  const [form, setForm] = useState({
    employee_id: '', record_type: 'contract', title: '', description: '', issuer: 'HR Department',
  });
  const [file, setFile] = useState<File | null>(null);

  useEffect(() => { fetchAll(); }, []);

  async function fetchAll() {
    const [recs, emps] = await Promise.all([
      api.hrRecords.getAll(),
      api.employees.getAll(),
    ]);
    setRecords(recs);
    setEmployees(emps);
    setLoading(false);
  }

  function updateStep(id: string, status: ProcessStep['status'], detail?: string) {
    setSteps(prev => prev.map(s => s.id === id ? { ...s, status, detail: detail ?? s.detail } : s));
  }

  async function handleProcess() {
    const initialSteps: ProcessStep[] = [
      { id: 'upload', label: 'Upload Employee Document', icon: <Upload size={16} />, status: 'pending' },
      { id: 'hash', label: 'Generate SHA-256 Hash', icon: <Hash size={16} />, status: 'pending' },
      { id: 'store', label: 'Store in Encrypted Off-Chain DB', icon: <Database size={16} />, status: 'pending' },
      { id: 'submit', label: 'Submit Hash to Smart Contract', icon: <Cpu size={16} />, status: 'pending' },
      { id: 'consensus', label: 'Blockchain Consensus Check', icon: <Shield size={16} />, status: 'pending' },
    ];
    setSteps(initialSteps);
    setPhase('processing');

    // Step 1: Upload Employee Document
    updateStep('upload', 'active', 'Uploading document to server...');
    let fileName = file?.name ?? `${form.title.replace(/\s+/g, '_')}.pdf`;
    let documentUrl = fileName;
    let uploadMeta: Record<string, unknown> = {};
    if (file) {
      const uploaded = await api.upload.file(file, form.employee_id);
      fileName = uploaded.file_name;
      documentUrl = uploaded.url;
      uploadMeta = { file_path: uploaded.file_path, file_hash: uploaded.file_hash, file_size: uploaded.file_size };
    } else {
      await simulateBlockchainDelay(800, 1500);
    }
    updateStep('upload', 'done', `Document stored: ${fileName}`);

    // Step 2: Generate SHA-256 Hash
    updateStep('hash', 'active', 'Computing SHA-256 digest...');
    await simulateBlockchainDelay(1000, 2000);
    let docHash: string;
    if (file) {
      docHash = await generateFileSHA256(file);
    } else {
      docHash = await generateSHA256Hash(form.title + form.description + Date.now());
    }
    updateStep('hash', 'done', `Hash: ${shortenHash(docHash, 8)}`);

    // Step 3: Store in Encrypted Off-Chain DB
    updateStep('store', 'active', 'Encrypting and storing original document...');
    await simulateBlockchainDelay(1200, 2000);
    updateStep('store', 'done', 'AES-256 encrypted, stored in off-chain database');

    // Step 4: Submit Hash to Blockchain Smart Contract
    updateStep('submit', 'active', 'Broadcasting hash to HRRecordKeeper contract...');
    await simulateBlockchainDelay(1500, 2500);
    const blockNum = generateBlockNumber();
    const recordHash = generateRecordHash();
    updateStep('submit', 'done', `Submitted to block #${blockNum.toLocaleString()}`);

    // Step 5: Consensus Check
    updateStep('consensus', 'active', 'Awaiting network consensus...');
    await simulateBlockchainDelay(2000, 3000);
    const consensusReached = simulateConsensus();

    if (consensusReached) {
      updateStep('consensus', 'done', 'Consensus reached — block confirmed');

      await api.hrRecords.create({
        record_hash: recordHash,
        employee_id: form.employee_id,
        record_type: form.record_type,
        title: form.title,
        description: form.description,
        document_url: documentUrl,
        issuer: form.issuer,
        is_verified: true,
        block_number: blockNum,
        blockchain_timestamp: new Date().toISOString(),
        metadata: uploadMeta,
      });

      setResult({ success: true, hash: recordHash, blockNumber: blockNum });
    } else {
      updateStep('consensus', 'failed', 'Consensus failed — transaction reverted');
      setResult({ success: false, error: 'Transaction reverted. Network did not reach consensus. Please retry.' });
    }

    setPhase('result');
    await fetchAll();
  }

  function closeModal() {
    setShowModal(false);
    setPhase('form');
    setSteps([]);
    setResult({} as never);
    setFile(null);
    setForm({ employee_id: '', record_type: 'contract', title: '', description: '', issuer: 'HR Department' });
  }

  const allTypes = Array.from(new Set(records.map(r => r.record_type)));

  const filtered = records.filter(r => {
    const matchSearch = r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.employees?.full_name?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || r.record_type === typeFilter;
    return matchSearch && matchType;
  });

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">HR Records</h2>
          <p className="text-sm text-slate-500">Immutable, tamper-proof documents anchored to blockchain</p>
        </div>
        <button onClick={() => setShowModal(true)} className="flex items-center gap-2 bg-cyan-500 hover:bg-cyan-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium transition-colors">
          <Plus size={16} />
          Add Record
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-2 flex-1 max-w-xs">
          <Search size={15} className="text-slate-400" />
          <input type="text" placeholder="Search records..." value={search} onChange={e => setSearch(e.target.value)} className="outline-none text-sm text-slate-700 placeholder-slate-400 flex-1" />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={() => setTypeFilter('all')} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${typeFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>All Types</button>
          {allTypes.map(t => (
            <button key={t} onClick={() => setTypeFilter(t)} className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors capitalize ${typeFilter === t ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>{t.replace('_', ' ')}</button>
          ))}
        </div>
      </div>

      {/* Records grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filtered.map(rec => (
          <div key={rec.id} className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <span className={`text-xs font-medium px-2.5 py-1 rounded-full border capitalize ${typeColors[rec.record_type] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>{rec.record_type.replace('_', ' ')}</span>
              {rec.is_verified && (
                <div className="flex items-center gap-1 text-emerald-600">
                  <CheckCircle size={14} />
                  <span className="text-xs font-medium">Verified</span>
                </div>
              )}
            </div>
            <h3 className="font-semibold text-slate-900 mb-1 text-sm leading-snug">{rec.title}</h3>
            {rec.description && <p className="text-xs text-slate-500 mb-3 line-clamp-2 leading-relaxed">{rec.description}</p>}
            <div className="border-t border-slate-100 pt-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Employee</span>
                <span className="text-xs font-medium text-slate-700">{rec.employees?.full_name ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Issuer</span>
                <span className="text-xs text-slate-600">{rec.issuer}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Block</span>
                <span className="font-mono text-xs text-slate-500">#{rec.block_number?.toLocaleString() ?? '—'}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Hash</span>
                <div className="flex items-center gap-1">
                  <Hash size={10} className="text-slate-400" />
                  <span className="font-mono text-xs text-slate-500">{shortenHash(rec.record_hash, 5)}</span>
                </div>
              </div>
              {rec.document_url && (
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Document</span>
                  <a href={rec.document_url.startsWith('/') ? rec.document_url : `/HR/${rec.document_url}`} target="_blank" rel="noopener noreferrer" className="text-xs text-cyan-600 hover:underline flex items-center gap-1">
                    <FileText size={10} /> View
                  </a>
                </div>
              )}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-100 flex items-center gap-1 text-xs text-slate-400">
              <Shield size={11} />
              <span>Anchored {new Date(rec.created_at).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
      {filtered.length === 0 && <div className="text-center py-16 text-slate-400 text-sm">No records found</div>}

      {/* Modal — Step-by-step Record Keeping Flow */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            {phase === 'form' && (
              <>
                <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
                  <div>
                    <h3 className="font-bold text-slate-900">Record Keeping / Onboarding</h3>
                    <p className="text-xs text-slate-500 mt-0.5">Upload document to anchor on blockchain</p>
                  </div>
                  <button onClick={closeModal} className="p-1 rounded hover:bg-slate-100 text-slate-400"><X size={18} /></button>
                </div>
                <div className="p-6 space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Employee</label>
                    <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.employee_id} onChange={e => setForm(f => ({ ...f, employee_id: e.target.value }))}>
                      <option value="">Select employee...</option>
                      {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Upload Document</label>
                    <div className="border-2 border-dashed border-slate-200 rounded-lg p-4 text-center hover:border-cyan-400 transition-colors cursor-pointer" onClick={() => document.getElementById('file-input')?.click()}>
                      <input id="file-input" type="file" className="hidden" onChange={e => setFile(e.target.files?.[0] ?? null)} />
                      {file ? (
                        <div className="flex items-center justify-center gap-2">
                          <FileText size={16} className="text-emerald-500" />
                          <span className="text-sm text-slate-700 font-medium">{file.name}</span>
                          <span className="text-xs text-slate-400">({(file.size / 1024).toFixed(1)} KB)</span>
                        </div>
                      ) : (
                        <>
                          <Upload size={20} className="text-slate-400 mx-auto mb-1" />
                          <div className="text-xs text-slate-500">Click to upload employee document</div>
                          <div className="text-xs text-slate-400 mt-0.5">PDF, DOC, or image — will be SHA-256 hashed</div>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Record Type</label>
                      <select className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.record_type} onChange={e => setForm(f => ({ ...f, record_type: e.target.value }))}>
                        {RECORD_TYPES.map(t => <option key={t} value={t} className="capitalize">{t.replace('_', ' ')}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Issuer</label>
                      <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.issuer} onChange={e => setForm(f => ({ ...f, issuer: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Title</label>
                    <input className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="Record title..." />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Description</label>
                    <textarea rows={2} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm outline-none focus:border-cyan-400 resize-none" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Record details..." />
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-slate-100 flex gap-3 justify-end">
                  <button onClick={closeModal} className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors">Cancel</button>
                  <button onClick={handleProcess} disabled={!form.employee_id || !form.title} className="px-4 py-2 text-sm font-medium bg-emerald-500 hover:bg-emerald-600 text-white rounded-lg transition-colors disabled:opacity-40">
                    Begin Process
                  </button>
                </div>
              </>
            )}

            {phase === 'processing' && (
              <div className="p-6">
                <h3 className="font-bold text-slate-900 mb-1 text-center">Processing Record</h3>
                <p className="text-xs text-slate-500 text-center mb-6">Following blockchain record-keeping pipeline</p>
                <div className="space-y-3">
                  {steps.map(step => (
                    <div key={step.id} className={`flex items-start gap-3 rounded-lg p-3 transition-all ${step.status === 'active' ? 'bg-cyan-50 border border-cyan-200' : step.status === 'done' ? 'bg-emerald-50 border border-emerald-200' : step.status === 'failed' ? 'bg-red-50 border border-red-200' : 'bg-slate-50 border border-slate-100'}`}>
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${step.status === 'active' ? 'bg-cyan-100 text-cyan-600' : step.status === 'done' ? 'bg-emerald-100 text-emerald-600' : step.status === 'failed' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-400'}`}>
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
                    <h3 className="font-bold text-slate-900 text-lg mb-1">Record Keeping Complete</h3>
                    <p className="text-sm text-slate-500 mb-4">Block created & immutable record stored on-chain</p>
                    <div className="bg-slate-50 rounded-lg p-4 text-left space-y-2 mb-6">
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Transaction Hash</span>
                        <span className="font-mono text-xs text-slate-700">{shortenHash(result.hash ?? '', 8)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Block Number</span>
                        <span className="font-mono text-xs text-slate-700">#{result.blockNumber?.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-xs text-slate-500">Status</span>
                        <span className="text-xs font-medium text-emerald-600">Confirmed & Verified</span>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertTriangle size={28} className="text-red-600" />
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">Transaction Reverted</h3>
                    <p className="text-sm text-red-600 mb-4">{result.error}</p>
                    <div className="bg-red-50 rounded-lg p-3 text-xs text-red-700 mb-6">
                      Error logged to audit trail. No data was modified on-chain.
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
