import React from 'react';
import { ClipboardCheck, ChevronRight } from 'lucide-react';
import { CabRequest } from '../data/mockData';

interface CabApprovalPanelProps {
  requests: CabRequest[];
  onOpen?: (req: CabRequest) => void;
}

const boardTone: Record<CabRequest['board'], { bg: string; text: string }> = {
  CAB:  { bg: '#eef1f6', text: '#1e3a5f' },
  ECAB: { bg: '#fee2e2', text: '#b91c1c' },
};

const riskTone: Record<CabRequest['risk'], { bg: string; text: string }> = {
  '높음': { bg: '#fee2e2', text: '#b91c1c' },
  '중간': { bg: '#eef1f6', text: '#1e3a5f' },
  '낮음': { bg: '#f1f5f9', text: '#475569' },
};

export function CabApprovalPanel({ requests, onOpen }: CabApprovalPanelProps) {
  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">CAB · ECAB 승인 대기</span>
          <ClipboardCheck size={12} className="text-[#6b7280] ml-0.5" />
        </div>
        <span className="text-[11.5px] text-[#1e3a5f] bg-[#e8eef5] px-1.5 py-0.5 rounded-full font-medium">{requests.length}건</span>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
        {requests.map(r => (
          <button
            key={r.id}
            onClick={() => onOpen?.(r)}
            className="w-full text-left rounded border border-[#e5e7eb] hover:border-[#1e3a5f] hover:bg-[#fafbfc] transition-colors px-2.5 py-2 flex items-center gap-2"
          >
            <span
              className="text-[10.5px] px-1.5 py-0.5 rounded font-bold shrink-0"
              style={{ background: boardTone[r.board].bg, color: boardTone[r.board].text }}
            >
              {r.board}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[11px] text-[#6b7280] tabular-nums">{r.changeId}</div>
              <div className="text-[12px] text-[#1a1f36] truncate font-medium">{r.title}</div>
            </div>
            <span
              className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold shrink-0"
              style={{ background: riskTone[r.risk].bg, color: riskTone[r.risk].text }}
            >
              {r.risk}
            </span>
            <span className="text-[11px] text-[#6b7280] shrink-0 tabular-nums">대기 {r.waitDays}일</span>
            <ChevronRight size={12} className="text-[#9ca3af] shrink-0" />
          </button>
        ))}
      </div>
    </div>
  );
}
