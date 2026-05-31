import React from 'react';
import { TrendingUp, AlertTriangle, BarChart2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface StatsPanelProps {
  stats: {
    registered: number;
    newRegistrations: number;
    pending: number;
    inProgress: number;
    completed: number;
  };
}

export function StatsPanel({ stats }: StatsPanelProps) {
  // DANURI 시멘틱 팔레트 — 시그널 컬러는 의미 있는 곳에만 제한적으로 사용
  const items = [
    { label: '전체 요청', value: stats.registered,       color: '#1e3a5f', bg: '#eef1f6' },
    { label: '신규 등록', value: stats.newRegistrations, color: '#1e3a5f', bg: '#eef1f6' },
    { label: '해야할 일', value: stats.pending,           color: '#475569', bg: '#eef1f6' },
    { label: '처리 중',   value: stats.inProgress,        color: '#1e3a5f', bg: '#eef1f6' },
    { label: '완료',      value: stats.completed,          color: '#475569', bg: '#f1f5f9' },
  ];

  const chartData = [
    { name: '월', value: 18 },
    { name: '화', value: 25 },
    { name: '수', value: 15 },
    { name: '목', value: 30 },
    { name: '금', value: 22 },
    { name: '토', value: 8 },
    { name: '일', value: 5 },
  ];

  const slaData = [
    { label: '정시 처리율', value: 85, color: '#1e3a5f' },
    { label: 'SLA 준수율',  value: 92, color: '#1e3a5f' },
  ];

  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
        <span className="text-[13px] font-semibold text-[#1a1f36]">통계 / SLA</span>
        <BarChart2 size={12} className="text-[#6b7280] ml-0.5" />
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2.5 space-y-2.5">

        {/* Stat pills */}
        <div className="grid grid-cols-5 gap-1.5">
          {items.map(item => (
            <div
              key={item.label}
              className="flex flex-col items-center gap-0.5 py-2 px-1 rounded-lg border"
              style={{ background: item.bg + '55', borderColor: item.bg }}
            >
              <span className="text-[14px] font-bold" style={{ color: item.color }}>{item.value}</span>
              <span className="text-[11px] text-[#6b7280] text-center leading-tight">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Chart */}
        <div className="bg-[#fafbfc] rounded p-3 border border-[#e5e7eb]">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11.5px] font-semibold text-[#4b5563]">주간 요청 현황</span>
            <div className="flex items-center gap-1 text-[11.5px] text-[#1e3a5f]">
              <TrendingUp size={10} />
              <span className="font-semibold">+12%</span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={72}>
            <BarChart data={chartData} margin={{ top: 0, right: 0, left: -24, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 8, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 8, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{ fontSize: 10, borderRadius: 8, border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.08)' }}
                cursor={{ fill: 'rgba(61,144,253,0.06)' }}
              />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {chartData.map((_, i) => (
                  <Cell key={i} fill={i === 3 ? '#1e3a5f' : '#cbd5e1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* SLA */}
        <div className="bg-[#fafbfc] rounded p-3 border border-[#e5e7eb] space-y-2.5">
          <span className="text-[11.5px] font-semibold text-[#4b5563]">SLA 현황</span>
          {slaData.map(sla => (
            <div key={sla.label}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11.5px] text-[#1a1f36]">{sla.label}</span>
                <span className="text-[11.5px] font-bold" style={{ color: sla.color }}>{sla.value}%</span>
              </div>
              <div className="h-1.5 bg-[#e5e7eb] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${sla.value}%`, background: sla.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Warning */}
        <div className="bg-[#fafbfc] border border-[#cbd5e1] rounded p-2.5 flex items-start gap-2">
          <AlertTriangle size={13} className="text-[#6b7280] shrink-0 mt-0.5" />
          <div>
            <p className="text-[11.5px] font-semibold text-[#475569]">SLA 위반 위험</p>
            <p className="text-[11.5px] text-[#6b7280] mt-0.5">EVT-001 처리 기한 초과 (1일)</p>
          </div>
        </div>
      </div>
    </div>
  );
}
