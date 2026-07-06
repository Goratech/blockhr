import { useState } from 'react';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  FileText,
  Shield,
  Code2,
  Activity,
  ChevronLeft,
  ChevronRight,
  Blocks,
  Award,
  CalendarOff,
} from 'lucide-react';

type NavItem = {
  id: string;
  label: string;
  icon: React.ReactNode;
};

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'employees', label: 'Employees', icon: <Users size={20} /> },
  { id: 'paygrades', label: 'Pay Grades', icon: <Award size={20} /> },
  { id: 'absences', label: 'Absences', icon: <CalendarOff size={20} /> },
  { id: 'payroll', label: 'Payroll Payments', icon: <CreditCard size={20} /> },
  { id: 'records', label: 'HR Records', icon: <FileText size={20} /> },
  { id: 'contracts', label: 'Smart Contracts', icon: <Code2 size={20} /> },
  { id: 'audit', label: 'Audit Trail', icon: <Shield size={20} /> },
  { id: 'analytics', label: 'Analytics', icon: <Activity size={20} /> },
];

type SidebarProps = {
  activeTab: string;
  onTabChange: (tab: string) => void;
};

export default function Sidebar({ activeTab, onTabChange }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`relative flex flex-col bg-slate-900 text-white transition-all duration-300 ease-in-out ${
        collapsed ? 'w-16' : 'w-64'
      } min-h-screen`}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 py-5 border-b border-slate-700">
        <div className="flex-shrink-0 w-8 h-8 bg-cyan-500 rounded-lg flex items-center justify-center">
          <Blocks size={18} className="text-white" />
        </div>
        {!collapsed && (
          <div>
            <div className="text-sm font-bold text-white leading-tight">BlockHR</div>
            <div className="text-xs text-slate-400 leading-tight">Chain Management</div>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4">
        <ul className="space-y-1 px-2">
          {navItems.map(item => (
            <li key={item.id}>
              <button
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                  activeTab === item.id
                    ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
                title={collapsed ? item.label : undefined}
              >
                <span className="flex-shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      {/* Network Status */}
      {!collapsed && (
        <div className="mx-3 mb-4 p-3 bg-slate-800 rounded-lg border border-slate-700">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-xs font-medium text-emerald-400">Network Active</span>
          </div>
          <div className="text-xs text-slate-500">Ethereum Mainnet</div>
          <div className="text-xs text-slate-500">Block #18,472,341</div>
        </div>
      )}

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed(c => !c)}
        className="absolute -right-3 top-6 w-6 h-6 bg-slate-700 border border-slate-600 rounded-full flex items-center justify-center text-slate-400 hover:text-white hover:bg-slate-600 transition-colors z-10"
      >
        {collapsed ? <ChevronRight size={12} /> : <ChevronLeft size={12} />}
      </button>
    </aside>
  );
}
