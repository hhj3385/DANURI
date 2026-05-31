import React, { useEffect, useState } from 'react';
import { ChevronDown, CheckCircle, User, Zap } from 'lucide-react';
import { Task, TaskStatus } from '../data/mockData';
import { userApi, UserSummary } from '../../lib/api';
import svgPaths from '../../imports/svg-o1f8xpbr6s';

interface QuickActionPanelProps {
  selectedCount: number;
  selectedTasks: Task[];
  onApply: (updates: { status?: TaskStatus; assignee?: string; estimatedTime?: string }) => void;
}

const ALL_STATUSES: TaskStatus[] = ['자동 추천', '신규 접수', '작업중', '처리중', '완료', '오류'];
// DANURI 시멘틱 상태 — 시그널 컬러는 처리중·오류에만 제한 사용
const statusColors: Record<TaskStatus, { bg: string; text: string }> = {
  '자동 추천': { bg: '#eef1f6', text: '#1e3a5f' },
  '신규 접수': { bg: '#eef1f6', text: '#1e3a5f' },
  '작업중':   { bg: '#eef1f6', text: '#1e3a5f' },
  '처리중':   { bg: '#eef1f6', text: '#475569' },
  '완료':     { bg: '#f1f5f9', text: '#475569' },
  '오류':     { bg: '#fee2e2', text: '#b91c1c' },
};

export function QuickActionPanel({ selectedCount, selectedTasks, onApply }: QuickActionPanelProps) {
  const [assignee, setAssignee]         = useState('');
  const [status, setStatus]             = useState<TaskStatus | ''>('');
  const [estimatedTime, setEstimatedTime] = useState('');
  const [showStatusDrop, setShowStatusDrop]     = useState(false);
  const [showAssigneeDrop, setShowAssigneeDrop] = useState(false);
  const [applied, setApplied]           = useState(false);
  const [members, setMembers]           = useState<UserSummary[]>([]);

  useEffect(() => {
    userApi.list().then(r => {
      if (r.data) setMembers(r.data);
    }).catch(() => {});
  }, []);

  const handleApply = () => {
    if (selectedCount === 0) return;
    const updates: { status?: TaskStatus; assignee?: string; estimatedTime?: string } = {};
    if (status)        updates.status        = status;
    if (assignee)      updates.assignee      = assignee;
    if (estimatedTime) updates.estimatedTime = estimatedTime;
    onApply(updates);
    setApplied(true);
    setTimeout(() => { setApplied(false); setAssignee(''); setStatus(''); setEstimatedTime(''); }, 1500);
  };

  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
        <span className="text-[13px] font-semibold text-[#1a1f36]">빠른 작업</span>
        <Zap size={11} className="text-[#6b7280] ml-0.5" />
      </div>

      <div className="flex-1 overflow-hidden px-3 pb-3 pt-3 flex flex-col">

        {/* Selected count indicator */}
        <div className={`text-center mb-4 py-3 rounded-xl border transition-all ${
          selectedCount > 0 ? 'bg-[#e8eef5] border-[#d1d5db]' : 'bg-[#f8fafc] border-[#e5e7eb]'
        }`}>
          <div className={`text-3xl font-bold leading-none mb-0.5 ${selectedCount > 0 ? 'text-[#1e3a5f]' : 'text-[#9ca3af]'}`}>
            {selectedCount}
          </div>
          <div className="text-[11.5px] text-[#6b7280]">건 선택됨</div>
        </div>

        {selectedCount === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center px-4 gap-2">
            <div className="w-11 h-11 rounded-full bg-[#f5f7fa] flex items-center justify-center border border-[#e5e7eb]">
              <svg viewBox="0 0 10.5 10.4795" fill="none" className="w-5 h-5">
                <path d={svgPaths.p12e72c70} stroke="#cbd5e1" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
              </svg>
            </div>
            <p className="text-[11.5px] text-[#9ca3af] leading-relaxed">
              작업 목록에서 요청을<br />선택하면 일괄 처리할 수 있습니다.
            </p>
          </div>
        ) : (
          <div className="flex-1 flex flex-col gap-3">
            {/* Selected tasks preview */}
            <div className="bg-[#f5f7fa] rounded-lg p-2.5 max-h-20 overflow-y-auto border border-[#e5e7eb]">
              {selectedTasks.map(t => (
                <div key={t.id} className="text-[11.5px] text-[#1a1f36] py-0.5 truncate">
                  <span className="text-[#1e3a5f] font-semibold">{t.eventName}</span>
                  <span className="text-[#4b5563] ml-1">{t.title}</span>
                </div>
              ))}
            </div>

            {/* Assignee */}
            <div>
              <label className="block text-[11.5px] font-semibold text-[#4b5563] mb-1">담당자</label>
              <div className="relative">
                <button
                  onClick={() => { setShowAssigneeDrop(!showAssigneeDrop); setShowStatusDrop(false); }}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-[#d1d5db] rounded-lg text-[12.5px] text-[#1a1f36] hover:border-[#1e3a5f] hover:bg-[#f5f7fa] transition-all"
                >
                  <span className="flex items-center gap-1.5">
                    <User size={11} className="text-[#1e3a5f]" />
                    <span className="text-[11.5px]">{assignee || '담당자 선택'}</span>
                  </span>
                  <ChevronDown size={11} className="text-[#6b7280]" />
                </button>
                {showAssigneeDrop && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-[#e5e7eb] z-10">
                    <button className="w-full text-left px-3 py-2 hover:bg-[#f5f7fa] text-[11.5px] text-[#6b7280] border-b border-[#e5e7eb]"
                      onClick={() => { setAssignee(''); setShowAssigneeDrop(false); }}>
                      미배정
                    </button>
                    {members.map(m => (
                      <button key={m.id}
                        className="w-full text-left px-3 py-2 hover:bg-[#f5f7fa] text-[11.5px] text-[#1a1f36] flex items-center justify-between"
                        onClick={() => { setAssignee(m.displayName); setShowAssigneeDrop(false); }}>
                        <span className="font-medium">{m.displayName}</span>
                        <span className="text-[#6b7280]">{m.email}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-[11.5px] font-semibold text-[#4b5563] mb-1">상태</label>
              <div className="relative">
                <button
                  onClick={() => { setShowStatusDrop(!showStatusDrop); setShowAssigneeDrop(false); }}
                  className="w-full flex items-center justify-between px-3 py-2 bg-white border border-[#d1d5db] rounded-lg text-[12.5px] hover:border-[#1e3a5f] hover:bg-[#f5f7fa] transition-all"
                >
                  {status ? (
                    <span className="text-[11.5px] px-2 py-0.5 rounded-full font-semibold" style={{ background: statusColors[status].bg, color: statusColors[status].text }}>
                      {status}
                    </span>
                  ) : (
                    <span className="text-[11.5px] text-[#6b7280]">상태 선택</span>
                  )}
                  <ChevronDown size={11} className="text-[#6b7280]" />
                </button>
                {showStatusDrop && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-lg shadow-lg border border-[#e5e7eb] z-10">
                    {ALL_STATUSES.map(s => (
                      <button key={s}
                        className="w-full text-left px-3 py-2 hover:bg-[#f5f7fa] flex items-center"
                        onClick={() => { setStatus(s); setShowStatusDrop(false); }}>
                        <span className="text-[11.5px] px-2 py-0.5 rounded-full font-semibold" style={{ background: statusColors[s].bg, color: statusColors[s].text }}>
                          {s}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Estimated time */}
            <div>
              <label className="block text-[11.5px] font-semibold text-[#4b5563] mb-1">예상 해결 일시</label>
              <input
                type="datetime-local"
                className="w-full px-3 py-2 bg-white border border-[#d1d5db] rounded-lg text-[11.5px] text-[#1a1f36] focus:outline-none focus:border-[#1e3a5f] hover:border-[#1e3a5f] transition-all"
                value={estimatedTime ? estimatedTime.replace(' ', 'T').substring(0, 16) : ''}
                onChange={e => {
                  const v = e.target.value;
                  setEstimatedTime(v ? v.replace('T', ' ') + ':00' : '');
                }}
              />
              {estimatedTime && (
                <p className="mt-0.5 text-[11px] text-[#6b7280] pl-0.5">{estimatedTime}</p>
              )}
            </div>
          </div>
        )}

        {/* Apply button */}
        <button
          onClick={handleApply}
          disabled={selectedCount === 0}
          className={`mt-3 w-full py-2 rounded-lg text-[12.5px] font-bold text-white transition-all ${
            selectedCount > 0
              ? 'bg-[#1e3a5f] hover:bg-[#2b7de0] shadow-sm hover:shadow-md'
              : 'bg-[#e5e7eb] text-[#9ca3af] cursor-not-allowed'
          }`}
        >
          {applied ? (
            <span className="flex items-center justify-center gap-1.5">
              <CheckCircle size={12} /> 적용 완료
            </span>
          ) : '적용'}
        </button>
      </div>
    </div>
  );
}