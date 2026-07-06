type StatCardProps = {
  title: string;
  value: string | number;
  change?: string;
  changeType?: 'positive' | 'negative' | 'neutral';
  icon: React.ReactNode;
  iconBg: string;
  suffix?: string;
};

export default function StatCard({ title, value, change, changeType = 'neutral', icon, iconBg, suffix }: StatCardProps) {
  const changeColors = {
    positive: 'text-emerald-600 bg-emerald-50',
    negative: 'text-red-600 bg-red-50',
    neutral: 'text-slate-600 bg-slate-100',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${iconBg}`}>
          {icon}
        </div>
        {change && (
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${changeColors[changeType]}`}>
            {change}
          </span>
        )}
      </div>
      <div className="text-2xl font-bold text-slate-900 mb-1">
        {value}{suffix && <span className="text-sm font-medium text-slate-500 ml-1">{suffix}</span>}
      </div>
      <div className="text-sm text-slate-500">{title}</div>
    </div>
  );
}
