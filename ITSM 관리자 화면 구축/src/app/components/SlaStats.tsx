import React, { useState } from 'react';
import {
  BarChart3, Plus, Edit3, Calendar, Target, Activity, FileDown, Printer,
} from 'lucide-react';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';

type Severity = '높음' | '중간' | '낮음';
type SlaKpi = '응답' | '해결' | '종료';

interface SlaPolicy {
  id: string;
  name: string;
  scope: string;
  severity: Severity;
  response: string;
  resolve: string;
  close: string;
  active: boolean;
  updatedAt: string;
}

const policies: SlaPolicy[] = [
  { id: 's01', name: '표준 SR (서비스 요청)', scope: '전사 / 서비스 요청',  severity: '중간', response: '30분',  resolve: '4h',  close: '24h', active: true,  updatedAt: '2026-02-20' },
  { id: 's02', name: '긴급 장애 (P1)',         scope: '전사 / 장애 · P1',     severity: '높음', response: '15분',  resolve: '2h',  close: '8h',  active: true,  updatedAt: '2026-02-18' },
  { id: 's03', name: '일반 장애 (P2~P3)',      scope: '전사 / 장애 · P2~P3',  severity: '중간', response: '30분',  resolve: '4h',  close: '24h', active: true,  updatedAt: '2026-02-15' },
  { id: 's04', name: '변경 작업 표준',          scope: '전사 / 변경',          severity: '중간', response: '1h',    resolve: '8h',  close: '48h', active: true,  updatedAt: '2026-02-10' },
  { id: 's05', name: '문의 응대',               scope: '포털 / 문의',          severity: '낮음', response: '1h',    resolve: '24h', close: '72h', active: true,  updatedAt: '2026-02-08' },
  { id: 's06', name: '보안 사고 (Critical)',    scope: '보안 / 사고 · Critical',severity: '높음', response: '5분',   resolve: '1h',  close: '4h',  active: true,  updatedAt: '2026-02-22' },
  { id: 's07', name: '구버전 메일 (보관)',      scope: '메일 / 레거시',        severity: '낮음', response: '4h',    resolve: '48h', close: '7d',  active: false, updatedAt: '2025-11-30' },
];

const monthlyAchievement = [
  { month: '09월', 응답: 95, 해결: 88, 종료: 91 },
  { month: '10월', 응답: 96, 해결: 90, 종료: 92 },
  { month: '11월', 응답: 94, 해결: 87, 종료: 90 },
  { month: '12월', 응답: 97, 해결: 91, 종료: 93 },
  { month: '01월', 응답: 98, 해결: 93, 종료: 94 },
  { month: '02월', 응답: 97, 해결: 92, 종료: 94 },
];

const projectMonthly = [
  { name: 'IT 인프라', 응답: 96, 해결: 94, 종료: 95 },
  { name: 'ERP',       응답: 92, 해결: 88, 종료: 90 },
  { name: '네트워크',  응답: 95, 해결: 91, 종료: 92 },
  { name: '보안',      응답: 99, 해결: 96, 종료: 97 },
  { name: '데이터',    응답: 94, 해결: 90, 종료: 91 },
  { name: '메일',      응답: 88, 해결: 85, 종료: 87 },
];

const reports = [
  { id: 'r1', period: '2026-02', generatedAt: '2026-03-01 09:10', achievement: 92, breaches: 18, author: '정수진' },
  { id: 'r2', period: '2026-01', generatedAt: '2026-02-01 09:08', achievement: 91, breaches: 22, author: '정수진' },
  { id: 'r3', period: '2025-12', generatedAt: '2026-01-01 09:14', achievement: 88, breaches: 31, author: '정수진' },
  { id: 'r4', period: '2025-11', generatedAt: '2025-12-01 09:11', achievement: 90, breaches: 25, author: '정수진' },
];

const severityTone: Record<Severity, { bg: string; text: string }> = {
  '높음': { bg: '#fee2e2', text: '#b91c1c' },
  '중간': { bg: '#eef1f6', text: '#1e3a5f' },
  '낮음': { bg: '#f1f5f9', text: '#475569' },
};

const kpiColor: Record<SlaKpi, string> = {
  '응답': '#1e3a5f',
  '해결': '#475569',
  '종료': '#94a3b8',
};

export function SlaStats() {
  const [kpi, setKpi] = useState<SlaKpi>('해결');

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '활성 SLA 정책', value: policies.filter(p => p.active).length, sub: '전체 ' + policies.length },
          { label: '당월 달성률',    value: '92%', sub: '목표 90%' },
          { label: '위반 건수',      value: 18,    sub: '02월', danger: true },
          { label: '평균 응답',      value: '12분', sub: '목표 15분' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded border border-[#e5e7eb] p-3 flex flex-col justify-between">
            <span className="text-[12px] text-[#6b7280] font-semibold">{s.label}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[26px] font-bold leading-none tabular-nums" style={{ color: s.danger ? '#b91c1c' : '#1e3a5f' }}>{s.value}</span>
              <span className="text-[11px] text-[#6b7280]">{s.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Row: trend + project bar */}
      <div className="grid grid-cols-2 gap-3" style={{ flex: '0 0 36%' }}>
        <PanelShell
          title="월별 SLA 달성률 추이"
          icon={<Activity size={12} />}
          right={
            <div className="flex items-center gap-1">
              {(['응답', '해결', '종료'] as SlaKpi[]).map(k => (
                <button
                  key={k}
                  onClick={() => setKpi(k)}
                  className={`text-[10.5px] px-1.5 py-0.5 rounded font-semibold border ${
                    kpi === k ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]' : 'text-[#4b5563] border-[#cbd5e1] hover:border-[#1e3a5f]'
                  }`}
                >
                  {k}
                </button>
              ))}
            </div>
          }
        >
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={monthlyAchievement} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[80, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Line type="monotone" dataKey={kpi} stroke={kpiColor[kpi]} strokeWidth={2} dot={{ r: 3, fill: kpiColor[kpi] }} />
            </LineChart>
          </ResponsiveContainer>
        </PanelShell>

        <PanelShell title="프로젝트별 당월 지표" icon={<BarChart3 size={12} />}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={projectMonthly} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis domain={[80, 100]} tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="응답" fill="#1e3a5f" radius={[2, 2, 0, 0]} />
              <Bar dataKey="해결" fill="#475569" radius={[2, 2, 0, 0]} />
              <Bar dataKey="종료" fill="#94a3b8" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </PanelShell>
      </div>

      {/* Row: policies + reports */}
      <div className="grid grid-cols-3 gap-3 flex-1 min-h-0">

        {/* Policies (2/3) */}
        <div className="col-span-2 bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
            <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
            <span className="text-[13px] font-semibold text-[#1a1f36]">SLA 지표 정의</span>
            <Target size={12} className="text-[#6b7280]" />
            <span className="ml-auto flex items-center gap-1.5">
              <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
                <Edit3 size={11} /> 일괄 편집
              </button>
              <button className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
                <Plus size={11} /> 정책 추가
              </button>
            </span>
          </div>
          <div className="flex-1 overflow-auto">
            <table className="w-full text-[12px]">
              <thead className="bg-[#fafbfc] sticky top-0">
                <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
                  <th className="text-left px-3 py-1.5 font-semibold">정책명 / 적용 범위</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-16">심각도</th>
                  <th className="text-right px-2 py-1.5 font-semibold w-16 tabular-nums">응답</th>
                  <th className="text-right px-2 py-1.5 font-semibold w-16 tabular-nums">해결</th>
                  <th className="text-right px-2 py-1.5 font-semibold w-16 tabular-nums">종료</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-14">상태</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-28 tabular-nums">최근 수정</th>
                </tr>
              </thead>
              <tbody>
                {policies.map(p => (
                  <tr key={p.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                    <td className="px-3 py-1.5">
                      <div className="text-[12.5px] font-medium text-[#1a1f36]">{p.name}</div>
                      <div className="text-[11px] text-[#6b7280]">{p.scope}</div>
                    </td>
                    <td className="px-2 py-1.5">
                      <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: severityTone[p.severity].bg, color: severityTone[p.severity].text }}>
                        {p.severity}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-right text-[#1a1f36] tabular-nums font-semibold">{p.response}</td>
                    <td className="px-2 py-1.5 text-right text-[#1a1f36] tabular-nums font-semibold">{p.resolve}</td>
                    <td className="px-2 py-1.5 text-right text-[#1a1f36] tabular-nums font-semibold">{p.close}</td>
                    <td className="px-2 py-1.5">
                      <span
                        className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                        style={{
                          background: p.active ? '#eef1f6' : '#f1f5f9',
                          color: p.active ? '#1e3a5f' : '#9ca3af',
                        }}
                      >
                        {p.active ? '활성' : '비활성'}
                      </span>
                    </td>
                    <td className="px-2 py-1.5 text-[#4b5563] tabular-nums">{p.updatedAt}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reports (1/3) */}
        <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
            <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
            <span className="text-[13px] font-semibold text-[#1a1f36]">월별 보고서</span>
            <Calendar size={12} className="text-[#6b7280]" />
            <button className="ml-auto flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
              <Plus size={11} /> 새 보고서
            </button>
          </div>
          <ul className="flex-1 overflow-y-auto p-2 space-y-1.5">
            {reports.map(r => (
              <li key={r.id} className="rounded border border-[#e5e7eb] hover:border-[#1e3a5f] transition-colors px-2.5 py-2">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[12.5px] font-semibold text-[#1e3a5f] tabular-nums">{r.period}</span>
                  <div className="flex items-center gap-1">
                    <button className="text-[#1e3a5f] p-0.5 rounded hover:bg-[#f5f7fa]" title="PDF 다운로드"><FileDown size={11} /></button>
                    <button onClick={() => window.print()} className="text-[#1e3a5f] p-0.5 rounded hover:bg-[#f5f7fa]" title="인쇄"><Printer size={11} /></button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-[#6b7280]">달성률</span>
                  <span className="font-bold text-[#1e3a5f] tabular-nums">{r.achievement}%</span>
                </div>
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="text-[#6b7280]">위반</span>
                  <span className="font-bold text-[#b91c1c] tabular-nums">{r.breaches}건</span>
                </div>
                <div className="mt-1 text-[10.5px] text-[#9ca3af] tabular-nums">{r.generatedAt} · {r.author}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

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
