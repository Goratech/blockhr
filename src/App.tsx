import { useState } from 'react';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Employees from './pages/Employees';
import Absences from './pages/Absences';
import Payroll from './pages/Payroll';
import HRRecords from './pages/HRRecords';
import SmartContracts from './pages/SmartContracts';
import AuditTrail from './pages/AuditTrail';
import PayGrades from './pages/PayGrades';
import Analytics from './pages/Analytics';

const pageInfo: Record<string, { title: string; subtitle: string }> = {
  dashboard: { title: 'Overview', subtitle: 'Blockchain-powered HR system at a glance' },
  employees: { title: 'Employee Registry', subtitle: 'Manage verified employee profiles with grades and documents' },
  absences: { title: 'Absence Management', subtitle: 'HR-marked absences with automatic salary deductions' },
  payroll: { title: 'Payroll Payments', subtitle: 'Smart contract-automated salary disbursement with deductions' },
  paygrades: { title: 'Pay Grades', subtitle: 'Salary bands and levels linked to employee compensation' },
  records: { title: 'HR Records', subtitle: 'Immutable document management on-chain' },
  contracts: { title: 'Smart Contracts', subtitle: 'Self-executing contracts for automated HR workflows' },
  audit: { title: 'Audit Trail', subtitle: 'Tamper-proof log of every HR system action' },
  analytics: { title: 'Analytics', subtitle: 'HR metrics and blockchain performance insights' },
};

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const page = pageInfo[activeTab];

  const renderPage = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard onNavigate={setActiveTab} />;
      case 'employees': return <Employees />;
      case 'absences': return <Absences />;
      case 'payroll': return <Payroll />;
      case 'paygrades': return <PayGrades />;
      case 'records': return <HRRecords />;
      case 'contracts': return <SmartContracts />;
      case 'audit': return <AuditTrail />;
      case 'analytics': return <Analytics />;
      default: return <Dashboard onNavigate={setActiveTab} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      <Sidebar activeTab={activeTab} onTabChange={setActiveTab} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header title={page.title} subtitle={page.subtitle} />
        {renderPage()}
      </div>
    </div>
  );
}

export default App;
