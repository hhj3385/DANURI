import React from 'react';
import { BarChart3, ListOrdered, Users, Gauge, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

const statusDist = [
  { name: '신규',   value: 18, color: '#1e3a5f' },
  { name: '처리중', value: 42, color: '#475569' },
  { name: '완료',   value: 67, color: '#94a3b8' },
];

const topCategories = [
  { name: '계정 관리',       value: 32 },
  { name: '접근 권한',       value: 28 },
  { name: '네트워크 장애',   value: 21 },
  { name: '이메일 오류',     value: 17 },
  { name: '소프트웨어 설치', value: 14 },
  { name: 'DB 쿼리 실패',    value: 12 },
  { name: '보안 사고',       value: 9 },
  { name: '백업 복구',       value: 7 },
  { name: 'ERP 오류',        value: 6 },
  { name: '기타',            value: 5 },
];

const assigneeStats = [
  { name: '김철수', assigned: 24, resolved: 21, rate: 88 },
  { name: '이영희', assigned: 19, resolved: 17, rate: 89 },
  { name: '박민수', assigned: 16, resolved: 14, rate: 88 },
  { name: '정수진', assigned: 12, resolved: 11, rate: 92 },
  { name: '최지현', assigned: 10, resolved: 9,  rate: 90 },
];

const accuracyTrend = [
  { week: 'W-5', accuracy: 78 },
  { week: 'W-4', accuracy: 81 },
  { week: 'W-3', accuracy: 83 },
  { week: 'W-2', accuracy: 86 },
  { week: 'W-1', accuracy: 89 },
  { week: '현재', accuracy: 91 },
];

const meanTimeStats = [
  { label: '평균 응답 시간', value: '12분', sub: '목표 15분' },
  { label: '평균 처리 시간', value: '3.4h',  sub: '목표 4h'  },
  { label: '재처리율',        value: '4.2%', sub: '목표 5% 이내' },
  { label: '1차 해결률',      value: '78%',  sub: '목표 75%' },
];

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

export function SrDashboard() {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* Row 1: status distribution + mean times */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        <PanelShell title="상태별 분포" icon={<Gauge size={12} />}>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={statusDist} margin={{ top: 5, right: 8, left: -20, bottom: 0 }}>
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                {statusDist.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </PanelShell>

        {meanTimeStats.map(s => (
          <div key={s.label} className="bg-white rounded border border-[#e5e7eb] p-3 flex flex-col justify-between">
            <span className="text-[12px] text-[#6b7280] font-semibold">{s.label}</span>
            <div className="mt-2">
              <div className="text-[26px] font-bold text-[#1e3a5f] leading-none tabular-nums">{s.value}</div>
              <div className="text-[11px] text-[#6b7280] mt-1">{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: top categories + accuracy trend */}
      <div className="grid grid-cols-2 gap-3" style={{ flex: '0 0 38%' }}>
        <PanelShell title="카테고리별 건수 TOP 10" icon={<ListOrdered size={12} />}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topCategories} layout="vertical" margin={{ top: 0, right: 12, left: 70, bottom: 0 }}>
              <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#4b5563' }} axisLine={false} tickLine={false} width={70} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="value" fill="#1e3a5f" radius={[0, 3, 3, 0]} barSize={12} />
            </BarChart>
          </ResponsiveContainer>
        </PanelShell>

        <PanelShell title="2-Layer 분류 정확도 추이" icon={<Gauge size={12} />} right={<span className="text-[11.5px] text-[#15803d] font-semibold">+13%p</span>}>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={accuracyTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[60, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Line type="monotone" dataKey="accuracy" stroke="#1e3a5f" strokeWidth={2} dot={{ r: 3, fill: '#1e3a5f' }} />
            </LineChart>
          </ResponsiveContainer>
        </PanelShell>
      </div>

      {/* Row 3: assignee table */}
      <PanelShell title="담당자별 처리율" icon={<Users size={12} />}>
        <table className="w-full text-[12px]">
          <thead>
            <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
              <th className="text-left px-2 py-1.5 font-semibold">담당자</th>
              <th className="text-right px-2 py-1.5 font-semibold tabular-nums">배정</th>
              <th className="text-right px-2 py-1.5 font-semibold tabular-nums">처리</th>
              <th className="text-left px-2 py-1.5 font-semibold w-1/2">처리율</th>
              <th className="text-right px-2 py-1.5 font-semibold tabular-nums w-12">%</th>
            </tr>
          </thead>
          <tbody>
            {assigneeStats.map(a => (
              <tr key={a.name} className="border-b border-[#f1f5f9]">
                <td className="px-2 py-1.5 text-[#1a1f36] font-medium">{a.name}</td>
                <td className="px-2 py-1.5 text-right text-[#4b5563] tabular-nums">{a.assigned}</td>
                <td className="px-2 py-1.5 text-right text-[#4b5563] tabular-nums">{a.resolved}</td>
                <td className="px-2 py-1.5">
                  <div className="h-1.5 bg-[#e5e7eb] rounded-full overflow-hidden">
                    <div className="h-full bg-[#1e3a5f] rounded-full" style={{ width: `${a.rate}%` }} />
                  </div>
                </td>
                <td className="px-2 py-1.5 text-right font-bold text-[#1e3a5f] tabular-nums">{a.rate}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </PanelShell>
    </div>
  );
}
