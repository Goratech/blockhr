import { useEffect, useState } from 'react';
import { Users, CreditCard, FileText, Shield, TrendingUp, Hash, Clock, CheckCircle, ArrowRight, Upload, Wallet } from 'lucide-react';
import StatCard from '../components/StatCard';
import { api, type Employee, type PayrollTransaction, type HRRecord } from '../lib/api';
import { shortenHash } from '../lib/blockchain';

type Props = { onNavigate?: (tab: string) => void };

export default function Dashboard({ onNavigate }: Props) {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [transactions, setTransactions] = useState<PayrollTransaction[]>([]);
  const [records, setRecords] = useState<HRRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      const [emps, txs, recs] = await Promise.all([
        api.employees.getAll(),
        api.payroll.getAll(5),
        api.hrRecords.getAll(5),
      ]);
      setEmployees(emps);
      setTransactions(txs);
      setRecords(recs);
      setLoading(false);
    }
    fetchData();
  }, []);

  const activeEmployees = employees.filter(e => e.status === 'active').length;
  const totalPayroll = employees.reduce((sum, e) => sum + Number(e.salary), 0);
  const confirmedTx = transactions.filter(t => t.status === 'confirmed').length;

  const statusColor: Record<string, string> = {
    confirmed: 'bg-emerald-100 text-emerald-700',
    pending: 'bg-amber-100 text-amber-700',
    failed: 'bg-red-100 text-red-700',
    processing: 'bg-blue-100 text-blue-700',
  };

  const recordTypeColor: Record<string, string> = {
    contract: 'bg-cyan-100 text-cyan-700',
    performance_review: 'bg-violet-100 text-violet-700',
    onboarding: 'bg-emerald-100 text-emerald-700',
    termination: 'bg-red-100 text-red-700',
    promotion: 'bg-amber-100 text-amber-700',
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-500 text-sm">Syncing with blockchain...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-700 rounded-2xl p-6 mb-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-4 right-20 w-32 h-32 rounded-full border border-white/30" />
          <div className="absolute top-8 right-28 w-20 h-20 rounded-full border border-white/20" />
          <div className="absolute -bottom-4 right-4 w-40 h-40 rounded-full border border-white/10" />
        </div>
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="text-cyan-400 text-xs font-medium uppercase tracking-wider">Blockchain Network Active</span>
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">HR Management Dashboard</h2>
          <p className="text-slate-300 text-sm">Decentralized payroll & immutable record keeping powered by Ethereum</p>
        </div>
        <div className="relative z-10 mt-4 flex flex-wrap gap-4">
          <div className="bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm">
            <div className="text-xs text-slate-400">Last Block</div>
            <div className="text-white font-mono font-bold text-sm">#18,472,341</div>
          </div>
          <div className="bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm">
            <div className="text-xs text-slate-400">Gas Price</div>
            <div className="text-white font-mono font-bold text-sm">12.4 Gwei</div>
          </div>
          <div className="bg-white/10 rounded-lg px-4 py-2 backdrop-blur-sm">
            <div className="text-xs text-slate-400">Network</div>
            <div className="text-white font-bold text-sm">Ethereum Mainnet</div>
          </div>
        </div>
      </div>

      {/* Initiate Process — Task Type Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-6">
        <div className="flex items-center gap-2 mb-1">
          <div className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center">
            <ArrowRight size={12} className="text-white" />
          </div>
          <h3 className="font-bold text-slate-900">Initiate Process</h3>
        </div>
        <p className="text-xs text-slate-500 mb-4 ml-8">Select a task type to begin a blockchain-backed HR workflow</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            onClick={() => onNavigate?.('records')}
            className="group relative overflow-hidden rounded-xl border-2 border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 text-left transition-all hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-100"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0 group-hover:bg-emerald-200 transition-colors">
                <Upload size={22} className="text-emerald-600" />
              </div>
              <div>
                <div className="font-bold text-slate-900 mb-1">Record Keeping / Onboarding</div>
                <p className="text-xs text-slate-500 leading-relaxed">Upload employee documents, generate SHA-256 hash, store off-chain, and anchor to blockchain smart contract</p>
                <div className="mt-3 flex items-center gap-1.5 text-emerald-600 text-xs font-semibold">
                  <span>Start Process</span>
                  <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
            <div className="absolute top-3 right-3">
              <FileText size={14} className="text-emerald-300" />
            </div>
          </button>

          <button
            onClick={() => onNavigate?.('payroll')}
            className="group relative overflow-hidden rounded-xl border-2 border-cyan-200 bg-gradient-to-br from-cyan-50 to-blue-50 p-5 text-left transition-all hover:border-cyan-400 hover:shadow-lg hover:shadow-cyan-100"
          >
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-100 flex items-center justify-center flex-shrink-0 group-hover:bg-cyan-200 transition-colors">
                <Wallet size={22} className="text-cyan-600" />
              </div>
              <div>
                <div className="font-bold text-slate-900 mb-1">Process Payroll</div>
                <p className="text-xs text-slate-500 leading-relaxed">Trigger smart contract, fetch exchange rate, validate employee, check treasury, and execute stablecoin transfer</p>
                <div className="mt-3 flex items-center gap-1.5 text-cyan-600 text-xs font-semibold">
                  <span>Start Process</span>
                  <ArrowRight size={12} className="group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            </div>
            <div className="absolute top-3 right-3">
              <CreditCard size={14} className="text-cyan-300" />
            </div>
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard title="Active Employees" value={activeEmployees} change="+2 this month" changeType="positive" icon={<Users size={20} className="text-blue-600" />} iconBg="bg-blue-100" />
        <StatCard title="Monthly Payroll" value={`₦${(totalPayroll / 12).toLocaleString('en-US', { maximumFractionDigits: 0 })}`} change="On-chain secured" changeType="positive" icon={<CreditCard size={20} className="text-cyan-600" />} iconBg="bg-cyan-100" />
        <StatCard title="HR Records" value={records.length} change="Immutable" changeType="neutral" icon={<FileText size={20} className="text-emerald-600" />} iconBg="bg-emerald-100" />
        <StatCard title="Verified Transactions" value={confirmedTx} change="100% accurate" changeType="positive" icon={<Shield size={20} className="text-amber-600" />} iconBg="bg-amber-100" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Transactions */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <TrendingUp size={16} className="text-cyan-500" />
              <h3 className="font-semibold text-slate-900">Recent Payroll Transactions</h3>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">Blockchain Verified</span>
          </div>
          {transactions.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No transactions yet</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {transactions.map(tx => (
                <div key={tx.id} className="px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-800 text-sm">{tx.employees?.full_name ?? 'Unknown'}</span>
                    <span className="font-bold text-slate-900 text-sm">₦{Number(tx.amount).toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Hash size={11} className="text-slate-400" />
                      <span className="font-mono text-xs text-slate-400">{shortenHash(tx.transaction_hash)}</span>
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${statusColor[tx.status] ?? 'bg-slate-100 text-slate-600'}`}>{tx.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent HR Records */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={16} className="text-emerald-500" />
              <h3 className="font-semibold text-slate-900">Recent HR Records</h3>
            </div>
            <span className="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded-full">Tamper-Proof</span>
          </div>
          {records.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No records yet</div>
          ) : (
            <div className="divide-y divide-slate-50">
              {records.map(rec => (
                <div key={rec.id} className="px-5 py-3.5 hover:bg-slate-50 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-slate-800 text-sm">{rec.title}</span>
                    {rec.is_verified && <CheckCircle size={14} className="text-emerald-500 flex-shrink-0" />}
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{rec.employees?.full_name ?? 'Unknown'}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${recordTypeColor[rec.record_type] ?? 'bg-slate-100 text-slate-600'}`}>{rec.record_type.replace('_', ' ')}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Algorithm Flow */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 xl:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-slate-500" />
            <h3 className="font-semibold text-slate-900">Blockchain HR Process Flow</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <div className="text-xs font-bold text-emerald-700 uppercase tracking-wider mb-3">Record Keeping Path</div>
              <div className="space-y-2">
                {[
                  { step: '1', text: 'Upload Employee Document' },
                  { step: '2', text: 'Generate SHA-256 Hash of File' },
                  { step: '3', text: 'Store Original in Encrypted Off-Chain DB' },
                  { step: '4', text: 'Submit Hash to Smart Contract' },
                  { step: '5', text: 'Consensus Check → Block Created' },
                  { step: '6', text: 'Return Transaction Hash → Complete' },
                ].map(s => (
                  <div key={s.step} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center text-xs font-bold flex-shrink-0">{s.step}</div>
                    <span className="text-sm text-slate-700">{s.text}</span>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold text-cyan-700 uppercase tracking-wider mb-3">Process Payroll Path</div>
              <div className="space-y-2">
                {[
                  { step: '1', text: 'Smart Contract Triggered by Date' },
                  { step: '2', text: 'Oracle Fetches Live Exchange Rate' },
                  { step: '3', text: 'Validate Employee Active & Performance' },
                  { step: '4', text: 'Verify Treasury Wallet Balance' },
                  { step: '5', text: 'Execute Stablecoin Transfer to Wallet' },
                  { step: '6', text: 'Mine Transaction → Generate Payslip' },
                ].map(s => (
                  <div key={s.step} className="flex items-center gap-3">
                    <div className="w-6 h-6 rounded-full bg-cyan-100 text-cyan-700 flex items-center justify-center text-xs font-bold flex-shrink-0">{s.step}</div>
                    <span className="text-sm text-slate-700">{s.text}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
