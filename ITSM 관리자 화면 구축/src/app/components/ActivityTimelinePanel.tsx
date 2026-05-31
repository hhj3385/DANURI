import React, { useState } from 'react';
import { Clock, FileText, UserCheck, CheckCircle2, ShieldCheck, AlertTriangle, ClipboardList } from 'lucide-react';
import { ActivityItem, ActivityKind } from '../data/mockData';

interface ActivityTimelinePanelProps {
  activities: ActivityItem[];
}

const kindMeta: Record<ActivityKind, { label: string; icon: React.ReactNode; tone: string; bg: string }> = {
  sr_new:          { label: '신규',  icon: <FileText size={11} />,      tone: '#1e3a5f', bg: '#eef1f6' },
  sr_assign:       { label: '배정',  icon: <UserCheck size={11} />,     tone: '#1e3a5f', bg: '#eef1f6' },
  sr_resolved:     { label: '완료',  icon: <CheckCircle2 size={11} />,  tone: '#475569', bg: '#f1f5f9' },
  change_approved: { label: '변경',  icon: <ShieldCheck size={11} />,   tone: '#1e3a5f', bg: '#eef1f6' },
  sla_breach:      { label: 'SLA',   icon: <AlertTriangle size={11} />, tone: '#b91c1c', bg: '#fee2e2' },
  audit:           { label: '감사',  icon: <ClipboardList size={11} />, tone: '#475569', bg: '#f1f5f9' },
};

const filters: { key: ActivityKind | 'all'; label: string }[] = [
  { key: 'all',             label: '전체' },
  { key: 'sr_new',          label: '신규' },
  { key: 'sr_assign',       label: '배정' },
  { key: 'sr_resolved',     label: '완료' },
  { key: 'change_approved', label: '변경' },
  { key: 'sla_breach',      label: 'SLA' },
];

export function ActivityTimelinePanel({ activities }: ActivityTimelinePanelProps) {
  const [filter, setFilter] = useState<ActivityKind | 'all'>('all');
  const items = filter === 'all' ? activities : activities.filter(a => a.kind === filter);

  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">최근 24시간 활동 타임라인</span>
          <Clock size={12} className="text-[#6b7280] ml-0.5" />
        </div>
        <span className="text-[11.5px] text-[#6b7280]">{items.length}건</span>
      </div>

      <div className="px-3 py-2 border-b border-[#e5e7eb] bg-[#fafbfc] shrink-0 flex items-center gap-1.5 flex-wrap">
        {filters.map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium transition-all border ${
              filter === f.key
                ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                : 'text-[#4b5563] border-[#e5e7eb] hover:border-[#1e3a5f] hover:text-[#1e3a5f]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-2">
        {items.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-[12.5px] text-[#9ca3af]">해당하는 활동이 없습니다.</div>
        ) : (
          <ul className="relative pl-3">
            <span className="absolute left-[10px] top-1 bottom-1 w-px bg-[#e5e7eb]" />
            {items.map(a => {
              const meta = kindMeta[a.kind];
              return (
                <li key={a.id} className="relative flex items-start gap-2.5 py-1.5">
                  <span
                    className="relative z-10 mt-1 w-3.5 h-3.5 rounded-full flex items-center justify-center shrink-0 border border-white"
                    style={{ background: meta.bg, color: meta.tone }}
                  >
                    <span className="w-1.5 h-1.5 rounded-full" style={{ background: meta.tone }} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[11px] text-[#6b7280] tabular-nums">{a.time}</span>
                      <span
                        className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold flex items-center gap-1"
                        style={{ background: meta.bg, color: meta.tone }}
                      >
                        {meta.icon}{meta.label}
                      </span>
                      <span className="text-[11.5px] font-semibold text-[#1e3a5f]">{a.target}</span>
                      <span className="text-[11px] text-[#6b7280]">· {a.actor}</span>
                    </div>
                    <p className="text-[12px] text-[#1a1f36] mt-0.5 truncate">{a.message}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
