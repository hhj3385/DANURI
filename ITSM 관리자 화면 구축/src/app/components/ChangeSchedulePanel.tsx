import React from 'react';
import { Calendar } from 'lucide-react';
import { ChangeScheduleItem } from '../data/mockData';

interface ChangeSchedulePanelProps {
  items: ChangeScheduleItem[];
}

const riskTone: Record<ChangeScheduleItem['risk'], { bg: string; text: string }> = {
  '높음': { bg: '#fee2e2', text: '#b91c1c' },
  '중간': { bg: '#eef1f6', text: '#1e3a5f' },
  '낮음': { bg: '#f1f5f9', text: '#475569' },
};

const statusTone: Record<ChangeScheduleItem['status'], { bg: string; text: string }> = {
  '예정': { bg: '#eef1f6', text: '#1e3a5f' },
  '진행': { bg: '#eef1f6', text: '#1e3a5f' },
  '완료': { bg: '#f1f5f9', text: '#475569' },
};

export function ChangeSchedulePanel({ items }: ChangeSchedulePanelProps) {
  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">금주 변경 작업 일정</span>
          <Calendar size={12} className="text-[#6b7280] ml-0.5" />
        </div>
        <span className="text-[11.5px] text-[#6b7280]">{items.length}건</span>
      </div>

      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-[11.5px]">
          <thead className="bg-[#fafbfc] sticky top-0">
            <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
              <th className="text-left px-3 py-1.5 font-semibold w-8">요일</th>
              <th className="text-left px-2 py-1.5 font-semibold">변경 번호 / 제목</th>
              <th className="text-left px-2 py-1.5 font-semibold tabular-nums">시간대</th>
              <th className="text-left px-2 py-1.5 font-semibold">담당</th>
              <th className="text-left px-2 py-1.5 font-semibold w-12">위험</th>
              <th className="text-left px-2 py-1.5 font-semibold w-12">상태</th>
            </tr>
          </thead>
          <tbody>
            {items.map(it => (
              <tr key={it.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                <td className="px-3 py-1.5 text-[#1e3a5f] font-bold text-center">{it.weekday}</td>
                <td className="px-2 py-1.5">
                  <div className="text-[11px] text-[#6b7280] tabular-nums">{it.changeId}</div>
                  <div className="text-[12px] text-[#1a1f36] truncate">{it.title}</div>
                </td>
                <td className="px-2 py-1.5 text-[#4b5563] tabular-nums whitespace-nowrap">{it.window}</td>
                <td className="px-2 py-1.5 text-[#1a1f36]">{it.owner}</td>
                <td className="px-2 py-1.5">
                  <span
                    className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                    style={{ background: riskTone[it.risk].bg, color: riskTone[it.risk].text }}
                  >
                    {it.risk}
                  </span>
                </td>
                <td className="px-2 py-1.5">
                  <span
                    className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                    style={{ background: statusTone[it.status].bg, color: statusTone[it.status].text }}
                  >
                    {it.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
