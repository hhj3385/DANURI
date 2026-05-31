import React from 'react';
import { GitBranch, ShieldCheck, Clock, RotateCcw, AlertTriangle } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
  LineChart, Line, CartesianGrid, Legend,
} from 'recharts';

const pipeline = [
  { stage: '계획',     count: 12, color: '#cbd5e1' },
  { stage: '위험평가', count: 9,  color: '#94a3b8' },
  { stage: 'CAB 대기', count: 5,  color: '#475569' },
  { stage: '승인',     count: 7,  color: '#1e3a5f' },
  { stage: '실행',     count: 3,  color: '#1e3a5f' },
  { stage: '종료',     count: 21, color: '#94a3b8' },
];

const leadTimeTrend = [
  { week: 'W-5', CAB: 38, ECAB: 6 },
  { week: 'W-4', CAB: 36, ECAB: 4 },
  { week: 'W-3', CAB: 33, ECAB: 5 },
  { week: 'W-2', CAB: 30, ECAB: 3 },
  { week: 'W-1', CAB: 28, ECAB: 4 },
  { week: '현재', CAB: 26, ECAB: 3 },
];

const successStats = [
  { label: '성공률',       value: '96.8%', sub: '최근 30일' },
  { label: '롤백률',       value: '2.4%',  sub: '목표 5% 이내' },
  { label: '평균 리드타임', value: '26h',   sub: 'CAB 기준' },
  { label: '긴급(ECAB) 비율', value: '12%', sub: '월 평균' },
];

const upcoming = [
  { id: 'CHG-2026-0065', title: '주민 포털 인증 모듈 교체', when: '월 02:00', risk: '높음', board: 'CAB',  owner: '정수진' },
  { id: 'CHG-2026-0061', title: 'ERP 시스템 v3.4 업그레이드', when: '월 02:00', risk: '중간', board: 'CAB',  owner: '이영희' },
  { id: 'CHG-2026-0068', title: 'WAF 차단 정책 긴급 적용',   when: '오늘 즉시', risk: '높음', board: 'ECAB', owner: '최지현' },
  { id: 'CHG-2026-0062', title: 'DNS 라우팅 정책 변경',     when: '화 23:00', risk: '낮음', board: 'CAB',  owner: '김철수' },
  { id: 'CHG-2026-0063', title: '백업 스토리지 증설',         when: '목 00:00', risk: '중간', board: 'CAB',  owner: '박민수' },
];

const recentClosed = [
  { id: 'CHG-2026-0058', title: '결제 API 인증서 갱신', closedAt: '02-22 04:30', result: '성공', leadTime: '22h' },
  { id: 'CHG-2026-0057', title: '로그 수집기 버전업',   closedAt: '02-21 23:10', result: '성공', leadTime: '18h' },
  { id: 'CHG-2026-0056', title: '메일 SPF 정책 정비',   closedAt: '02-20 21:45', result: '롤백', leadTime: '30h' },
  { id: 'CHG-2026-0055', title: '내부망 DNS 캐시 조정', closedAt: '02-19 02:15', result: '성공', leadTime: '14h' },
];

const riskTone: Record<string, { bg: string; text: string }> = {
  '높음': { bg: '#fee2e2', text: '#b91c1c' },
  '중간': { bg: '#eef1f6', text: '#1e3a5f' },
  '낮음': { bg: '#f1f5f9', text: '#475569' },
};

const boardTone: Record<string, { bg: string; text: string }> = {
  'CAB':  { bg: '#eef1f6', text: '#1e3a5f' },
  'ECAB': { bg: '#fee2e2', text: '#b91c1c' },
};

const resultTone: Record<string, { bg: string; text: string }> = {
  '성공': { bg: '#eef1f6', text: '#1e3a5f' },
  '롤백': { bg: '#fee2e2', text: '#b91c1c' },
};

function PanelShell({ title, icon, right, children, className }: {
  title: string; icon: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden ${className ?? ''}`}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">{title}</span>
          <span className="text-[#6b7280] ml-0.5">{icon}</span>
        </div>
        {right}
      </div>
      <div className="p-3 flex-1 overflow-hidden">{children}</div>
    </div>
  );
}

export function ChangeDashboard() {
  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* Row 1: 4 KPI tiles */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {successStats.map(s => (
          <div key={s.label} className="bg-white rounded border border-[#e5e7eb] p-3 flex flex-col justify-between">
            <span className="text-[12px] text-[#6b7280] font-semibold">{s.label}</span>
            <div className="mt-2">
              <div className="text-[26px] font-bold text-[#1e3a5f] leading-none tabular-nums">{s.value}</div>
              <div className="text-[11px] text-[#6b7280] mt-1">{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Row 2: pipeline + lead-time trend */}
      <div className="grid grid-cols-2 gap-3" style={{ flex: '0 0 36%' }}>
        <PanelShell title="변경 파이프라인" icon={<GitBranch size={12} />}>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={pipeline} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="stage" tick={{ fontSize: 11, fill: '#4b5563' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Bar dataKey="count" radius={[3, 3, 0, 0]}>
                {pipeline.map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </PanelShell>

        <PanelShell title="승인 리드타임 추이 (시간)" icon={<Clock size={12} />} right={<span className="text-[11.5px] text-[#15803d] font-semibold">-12h</span>}>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={leadTimeTrend} margin={{ top: 8, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#f1f5f9" />
              <XAxis dataKey="week" tick={{ fontSize: 11, fill: '#6b7280' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ fontSize: 11, borderRadius: 4, border: '1px solid #e5e7eb' }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Line type="monotone" dataKey="CAB"  stroke="#1e3a5f" strokeWidth={2} dot={{ r: 3, fill: '#1e3a5f' }} />
              <Line type="monotone" dataKey="ECAB" stroke="#94a3b8" strokeWidth={2} dot={{ r: 3, fill: '#94a3b8' }} />
            </LineChart>
          </ResponsiveContainer>
        </PanelShell>
      </div>

      {/* Row 3: upcoming + recent closed */}
      <div className="grid grid-cols-2 gap-3 flex-1 min-h-0">
        <PanelShell title="예정 변경 작업" icon={<ShieldCheck size={12} />} right={<span className="text-[11.5px] text-[#6b7280]">{upcoming.length}건</span>}>
          <div className="overflow-y-auto h-full -m-3 p-3 space-y-1.5">
            {upcoming.map(u => (
              <div key={u.id} className="rounded border border-[#e5e7eb] hover:border-[#1e3a5f] hover:bg-[#fafbfc] transition-colors px-2.5 py-2 flex items-center gap-2">
                <span
                  className="text-[10.5px] px-1.5 py-0.5 rounded font-bold shrink-0"
                  style={{ background: boardTone[u.board].bg, color: boardTone[u.board].text }}
                >{u.board}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] text-[#6b7280] tabular-nums">{u.id}</div>
                  <div className="text-[12px] text-[#1a1f36] truncate font-medium">{u.title}</div>
                </div>
                <span
                  className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold shrink-0"
                  style={{ background: riskTone[u.risk].bg, color: riskTone[u.risk].text }}
                >{u.risk}</span>
                <span className="text-[11px] text-[#4b5563] shrink-0 tabular-nums">{u.when}</span>
                <span className="text-[11px] text-[#6b7280] shrink-0 w-14 text-right">{u.owner}</span>
              </div>
            ))}
          </div>
        </PanelShell>

        <PanelShell title="최근 종료 변경" icon={<RotateCcw size={12} />} right={<span className="text-[11.5px] text-[#6b7280]">{recentClosed.length}건</span>}>
          <table className="w-full text-[12px]">
            <thead>
              <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
                <th className="text-left px-2 py-1.5 font-semibold w-32">변경 번호</th>
                <th className="text-left px-2 py-1.5 font-semibold">제목</th>
                <th className="text-left px-2 py-1.5 font-semibold w-28 tabular-nums">종료 시각</th>
                <th className="text-left px-2 py-1.5 font-semibold w-14 tabular-nums">리드</th>
                <th className="text-left px-2 py-1.5 font-semibold w-12">결과</th>
              </tr>
            </thead>
            <tbody>
              {recentClosed.map(c => (
                <tr key={c.id} className="border-b border-[#f1f5f9]">
                  <td className="px-2 py-1.5 font-semibold text-[#1e3a5f] tabular-nums">{c.id}</td>
                  <td className="px-2 py-1.5 text-[#1a1f36] truncate">{c.title}</td>
                  <td className="px-2 py-1.5 text-[#4b5563] tabular-nums">{c.closedAt}</td>
                  <td className="px-2 py-1.5 text-[#4b5563] tabular-nums">{c.leadTime}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                      style={{ background: resultTone[c.result].bg, color: resultTone[c.result].text }}
                    >{c.result}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </PanelShell>
      </div>
    </div>
  );
}
