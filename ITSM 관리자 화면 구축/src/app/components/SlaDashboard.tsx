import React from 'react';
import { TrendingUp, AlertTriangle, Layers } from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';

const monthlyAchievement = [
  { month: '12월', rate: 88 }, { month: '01월', rate: 90 }, { month: '02월', rate: 87 },
  { month: '03월', rate: 91 }, { month: '04월', rate: 93 }, { month: '05월', rate: 92 },
];

const indicatorTrend = [
  { month: '12월', 응답: 95, 해결: 88, 종료: 92 },
  { month: '01월', 응답: 96, 해결: 90, 종료: 93 },
  { month: '02월', 응답: 94, 해결: 87, 종료: 91 },
  { month: '03월', 응답: 97, 해결: 91, 종료: 94 },
  { month: '04월', 응답: 98, 해결: 93, 종료: 95 },
  { month: '05월', 응답: 97, 해결: 92, 종료: 94 },
];

const projectComparison = [
  { name: 'IT 인프라',     rate: 94 },
  { name: 'ERP',           rate: 88 },
  { name: '네트워크',      rate: 91 },
  { name: '보안',          rate: 96 },
  { name: '데이터',        rate: 90 },
  { name: '메일',          rate: 85 },
];

const breachList = [
  { id: 'SR-2026-0387', title: '서버 응답 지연', project: 'IT 인프라', breachBy: '32분', kpi: '응답', severity: '높음' },
  { id: 'SR-2026-0341', title: 'ERP 로그인 오류', project: 'ERP',     breachBy: '1시간', kpi: '해결', severity: '중간' },
  { id: 'SR-2026-0312', title: '메일 첨부 오류', project: '메일',     breachBy: '2시간', kpi: '해결', severity: '중간' },
  { id: 'SR-2026-0288', title: 'VPN 접속 불가',  project: '네트워크', breachBy: '4시간', kpi: '종료', severity: '낮음' },
];

const sevTone: Record<string, { bg: string; text: string }> = {
  '높음': { bg: '#fee2e2', text: '#b91c1c' },
  '중간': { bg: '#eef1f6', text: '#1e3a5f' },
  '낮음': { bg: '#f1f5f9', text: '#475569' },
};

function PanelShell({ title, icon, right, children }: { title: string; icon: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">{title}</span>
          <span className="text-[#6b7280] ml-0.5">{icon}</span>
        </div>
        {right}
      </div>
      <div className="p-3 flex-1">{children}</div>
    </div>
  );
}

export function SlaDashboard() {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* Row 1: monthly achievement big number + chart */}
      <div className="grid grid-cols-3 gap-3 shrink-0">
        <div className="bg-white rounded border border-[#e5e7eb] p-4 flex flex-col justify-between">
          <span className="text-[12px] text-[#6b7280] font-semibold">당월 SLA 달성률</span>
          <div className="mt-3">
            <div className="flex items-baseline gap-2">
              <span className="text-[42px] font-bold text-[#1e3a5f] leading-none tabular-nums">92</span>
              <span className="text-[18px] text-[#6b7280] font-semibold">%</span>
              <span className="ml-2 text-[12px] text-[#15803d] font-semibold flex items-center gap-0.5">
                <TrendingUp size={12} /> +1.2%p
              </span>
            </div>
            <div className="mt-2 h-2 bg-[#e5e7eb] rounded-full overflow-hidden">
              <div className="h-full bg-[#1e3a5f] rounded-full" style={{ width: '92%' }} />
            </div>
            <div className="text-[11px] text-[#6b7280] mt-1.5">목표 90% · 11개월 연속 달성</div>
          </div>
        </div>

        <div className="col-span-2">
          <PanelShell title="월별 SLA 달성률 추이" icon={<TrendingUp size={12} />}>
            <ResponsiveContainer width="100%" height={140}>
              <LineChart data={monthlyAchievement} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
                <CartesianGrid stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis domain={[80, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
                <Line type="monotone" dataKey="rate" stroke="#1e3a5f" strokeWidth={2} dot={{ r: 3, fill: '#1e3a5f' }} />
              </LineChart>
            </ResponsiveContainer>
          </PanelShell>
        </div>
      </div>

      {/* Row 2: indicator trend + project compare */}
      <div className="grid grid-cols-2 gap-3" style={{ flex: '0 0 38%' }}>
        <PanelShell title="지표별 추이 (응답 · 해결 · 종료)" icon={<Layers size={12} />}>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={indicatorTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[80, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="응답" stroke="#1e3a5f" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="해결" stroke="#475569" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="종료" stroke="#94a3b8" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </PanelShell>

        <PanelShell title="프로젝트별 SLA 달성률 비교" icon={<Layers size={12} />}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={projectComparison} layout="vertical" margin={{ top: 0, right: 24, left: 60, bottom: 0 }}>
              <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#4b5563' }} axisLine={false} tickLine={false} width={60} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="rate" fill="#1e3a5f" radius={[0, 3, 3, 0]} barSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </PanelShell>
      </div>

      {/* Row 3: breach list */}
      <PanelShell title="SLA 위반 건 상세" icon={<AlertTriangle size={12} />} right={<span className="text-[11.5px] text-[#b91c1c] font-semibold">{breachList.length}건</span>}>
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
              <th className="text-left px-2 py-1.5 font-semibold w-32">SR 번호</th>
              <th className="text-left px-2 py-1.5 font-semibold">제목</th>
              <th className="text-left px-2 py-1.5 font-semibold w-24">프로젝트</th>
              <th className="text-left px-2 py-1.5 font-semibold w-16">위반 지표</th>
              <th className="text-left px-2 py-1.5 font-semibold w-20 tabular-nums">초과</th>
              <th className="text-left px-2 py-1.5 font-semibold w-16">심각도</th>
            </tr>
          </thead>
          <tbody>
            {breachList.map(b => (
              <tr key={b.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                <td className="px-2 py-1.5 font-semibold text-[#1e3a5f] tabular-nums">{b.id}</td>
                <td className="px-2 py-1.5 text-[#1a1f36]">{b.title}</td>
                <td className="px-2 py-1.5 text-[#4b5563]">{b.project}</td>
                <td className="px-2 py-1.5 text-[#4b5563]">{b.kpi}</td>
                <td className="px-2 py-1.5 text-[#b91c1c] tabular-nums font-semibold">{b.breachBy}</td>
                <td className="px-2 py-1.5">
                  <span
                    className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                    style={{ background: sevTone[b.severity].bg, color: sevTone[b.severity].text }}
                  >
                    {b.severity}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </PanelShell>
    </div>
  );
}
