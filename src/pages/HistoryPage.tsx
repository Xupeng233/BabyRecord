import { Entry } from '../types';
import { Scale, Ruler } from 'lucide-react';
import { GrowthChart } from '../components/GrowthChart';
import { growthPercentiles } from '../lib/growthStandards';
import { ageInDays, percentileLabel, trend } from '../lib/growthInsights';
import { Memories } from '../components/Memories';

interface HistoryPageProps {
  entries: Entry[];
  onMark: (id: string, title: string | null) => Promise<boolean>;
  gender: string;
  birthDate: string | null;
}

export const HistoryPage = ({ entries, gender, birthDate, onMark }: HistoryPageProps) => {
  const referenceLegend = gender === 'male' || gender === 'female' ? (
    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
      <span>WHO {gender === 'male' ? '男童' : '女童'}参考（0–5 岁）</span>
      {growthPercentiles.map(({ label, color, dash }) => (
        <span key={label} className="inline-flex items-center gap-1" style={{ color }}>
          <svg width="18" height="8" aria-hidden="true">
            <line x1="0" y1="4" x2="18" y2="4" stroke="currentColor" strokeWidth="2" strokeDasharray={dash} />
          </svg>
          {label}
        </span>
      ))}
    </div>
  ) : <p className="text-xs text-slate-600 mt-1">在「我的」设置宝宝性别后可查看 WHO 参考线</p>;
  const sortedEntries = [...entries].sort((a, b) =>
    new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <div className="min-h-screen bg-gray-50 p-4 space-y-5">
      {(['height', 'weight'] as const).map(metric => {
        const height = metric === 'height';
        const title = height ? '身高' : '体重';
        const color = height ? '#ec4899' : '#8b5cf6';
        const Icon = height ? Ruler : Scale;
        const records = sortedEntries.filter(entry => entry[metric] > 0);
        const latest = records[records.length - 1];
        const unit = height ? 'cm' : 'kg';
        const values = records.map(entry => entry[metric]);
        return (
          <section key={metric} className="bg-white rounded-2xl shadow-sm p-4 space-y-3">
            <h2 className="flex items-center gap-2 font-bold"><Icon size={19} color={color} />{title}曲线</h2>
            {latest && <>
              <div className="flex flex-wrap items-baseline gap-2">
                <strong className="text-2xl" style={{ color }}>{latest[metric]} {unit}</strong>
                <span>{percentileLabel(gender, metric, ageInDays(latest, birthDate), latest[metric])}</span>
                <small className="text-gray-500">{latest.date.slice(0, 10)}</small>
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                {trend(records, metric).map(line => <span key={line}>{line}</span>)}
              </div>
            </>}
            {records.length > 1 ? <>
              <svg className="w-full max-h-64" viewBox="0 0 300 130">
                <GrowthChart data={records} gender={gender} birthDate={birthDate}
                  keyType={metric} color={color} gradientId={metric + 'Gradient'} />
              </svg>
              {referenceLegend}
              <p className="text-xs text-gray-500">{Math.min(...values)}–{Math.max(...values)} {unit} · 共 {records.length} 条 · 点击实测点查看详情</p>
            </> : <p className="text-sm text-gray-500">记录至少两次{title}后显示曲线</p>}
          </section>
        );
      })}
      <Memories entries={sortedEntries} onMark={onMark} />
    </div>
  );
};
