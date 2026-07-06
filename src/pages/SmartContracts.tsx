import { useEffect, useState } from 'react';
import { Code2, CheckCircle, Clock, ExternalLink, Cpu, Lock, Zap } from 'lucide-react';
import { api, type SmartContract } from '../lib/api';
import { shortenHash } from '../lib/blockchain';

const contractTypeInfo: Record<string, { label: string; desc: string; color: string; icon: React.ReactNode }> = {
  payroll_automation: {
    label: 'Payroll Automation',
    desc: 'Automatically distributes salaries based on predefined schedules and employee wallet addresses',
    color: 'bg-cyan-50 border-cyan-200',
    icon: <Zap size={16} className="text-cyan-600" />,
  },
  record_management: {
    label: 'Record Management',
    desc: 'Stores and verifies HR documents with IPFS hashing for tamper-proof archival',
    color: 'bg-emerald-50 border-emerald-200',
    icon: <Lock size={16} className="text-emerald-600" />,
  },
  audit_compliance: {
    label: 'Audit & Compliance',
    desc: 'Creates immutable audit trails for all HR actions ensuring regulatory compliance',
    color: 'bg-amber-50 border-amber-200',
    icon: <Cpu size={16} className="text-amber-600" />,
  },
};

export default function SmartContracts() {
  const [contracts, setContracts] = useState<SmartContract[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.smartContracts.getAll().then(data => {
      setContracts(data);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="flex-1 flex items-center justify-center bg-slate-50">
      <div className="w-10 h-10 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  return (
    <div className="flex-1 overflow-auto p-6 bg-slate-50">
      <div className="mb-6">
        <h2 className="text-lg font-bold text-slate-900">Smart Contracts</h2>
        <p className="text-sm text-slate-500">Self-executing contracts governing automated HR and payroll workflows</p>
      </div>

      {/* How it works */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-2xl p-6 mb-6 text-white">
        <h3 className="font-bold text-white mb-1">How Smart Contracts Power Your HR</h3>
        <p className="text-sm text-slate-400 mb-5">Automated execution removes manual errors and eliminates middlemen</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { step: '01', title: 'Define Rules', desc: 'Set payroll schedule, salary amounts, and employee wallet addresses into the contract' },
            { step: '02', title: 'Deploy On-Chain', desc: 'Contract is published to Ethereum, becoming immutable and self-enforcing' },
            { step: '03', title: 'Auto Execute', desc: 'Contract triggers payments automatically on schedule — no manual intervention needed' },
          ].map(s => (
            <div key={s.step} className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400 text-xs font-bold flex-shrink-0">
                {s.step}
              </div>
              <div>
                <div className="text-sm font-semibold text-white mb-0.5">{s.title}</div>
                <div className="text-xs text-slate-400 leading-relaxed">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Contract cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 mb-6">
        {contracts.map(contract => {
          const info = contractTypeInfo[contract.contract_type];
          return (
            <div key={contract.id} className={`rounded-xl border p-5 ${info?.color ?? 'bg-white border-slate-200'}`}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  {info?.icon}
                  <span className="text-xs font-semibold text-slate-600">{info?.label ?? contract.contract_type}</span>
                </div>
                <div className="flex items-center gap-1">
                  {contract.status === 'active' ? (
                    <CheckCircle size={14} className="text-emerald-500" />
                  ) : (
                    <Clock size={14} className="text-slate-400" />
                  )}
                  <span className={`text-xs font-medium capitalize ${contract.status === 'active' ? 'text-emerald-600' : 'text-slate-500'}`}>
                    {contract.status}
                  </span>
                </div>
              </div>

              <h3 className="font-bold text-slate-900 mb-1">{contract.contract_name}</h3>
              <p className="text-xs text-slate-600 mb-4 leading-relaxed">{info?.desc}</p>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-500">Contract Address</span>
                  <div className="flex items-center gap-1">
                    <span className="font-mono text-xs text-slate-700">{shortenHash(contract.contract_address, 5)}</span>
                    <ExternalLink size={11} className="text-slate-400" />
                  </div>
                </div>
                {contract.deployed_at && (
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">Deployed</span>
                    <span className="text-xs text-slate-700">{new Date(contract.deployed_at).toLocaleDateString()}</span>
                  </div>
                )}
                {Object.keys(contract.parameters).length > 0 && (
                  <div className="mt-3 pt-3 border-t border-slate-200/60">
                    <div className="text-xs font-medium text-slate-500 mb-2">Parameters</div>
                    <div className="space-y-1">
                      {Object.entries(contract.parameters).map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between">
                          <span className="text-xs text-slate-400 capitalize">{k.replace('_', ' ')}</span>
                          <span className="font-mono text-xs text-slate-600">{String(v)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ABI / Technical Info */}
      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center gap-2 mb-4">
          <Code2 size={16} className="text-slate-500" />
          <h3 className="font-semibold text-slate-900">Smart Contract Architecture</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900 rounded-lg p-4 font-mono text-xs">
            <div className="text-slate-400 mb-2">// AutoPayroll.sol (simplified)</div>
            <div className="text-cyan-400">pragma solidity</div>
            <div className="text-white"> ^0.8.0;</div>
            <div className="mt-1 text-emerald-400">contract AutoPayroll {'{'}</div>
            <div className="text-slate-300 ml-4">mapping(address =&gt; uint256)</div>
            <div className="text-slate-300 ml-6">salaries;</div>
            <div className="text-amber-400 ml-4 mt-1">function processPayroll(</div>
            <div className="text-slate-300 ml-6">address employee</div>
            <div className="text-slate-300 ml-4">) external payable {'{'}</div>
            <div className="text-slate-300 ml-8">employee.transfer(</div>
            <div className="text-slate-300 ml-10">salaries[employee]</div>
            <div className="text-slate-300 ml-8">);</div>
            <div className="text-slate-300 ml-4">{'}'}</div>
            <div className="text-emerald-400">{'}'}</div>
          </div>
          <div className="space-y-3">
            {[
              { title: 'Gas Optimization', desc: 'Batch payment processing reduces per-transaction gas costs by up to 60%' },
              { title: 'Multi-sig Security', desc: 'Requires 2-of-3 signatures from authorized HR admins to deploy or modify contracts' },
              { title: 'Audit Events', desc: 'Every payment emits a blockchain event logged permanently for compliance' },
              { title: 'Emergency Pause', desc: 'Circuit breaker mechanism can halt payments in case of security incidents' },
            ].map(f => (
              <div key={f.title} className="flex gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-500 mt-1.5 flex-shrink-0" />
                <div>
                  <div className="text-sm font-semibold text-slate-800">{f.title}</div>
                  <div className="text-xs text-slate-500">{f.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
