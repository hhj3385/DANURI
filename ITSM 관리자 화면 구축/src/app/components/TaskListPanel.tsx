import React, { useState } from 'react';
import { Task, TaskStatus } from '../data/mockData';
import img  from 'figma:asset/76bcb382cffa9d8ff1b1223e6299142da5795614.png';
import img1 from 'figma:asset/848eabba55ac5f2cb865f7b1baa0810701dac106.png';
import img2 from 'figma:asset/1a9d6d32d8d46aadee59b8e0c08b6e7a915ff22c.png';
import img3 from 'figma:asset/492157b09d741021ebe4f1237e0035b8596cbf74.png';

type FilterTab = '자동 추천' | '신규 접수' | '작업중' | '즐겨 찾기' | 'all';

// DANURI 시멘틱 상태 — QuickActionPanel과 동일 팔레트
const statusBadge: Record<string, { bg: string; text: string }> = {
  'AI 분류 중': { bg: '#eef1f6', text: '#1e3a5f' },
  '미분류':     { bg: '#fef3c7', text: '#92400e' },
  '신규 접수':  { bg: '#eef1f6', text: '#1e3a5f' },
  '담당 지정':  { bg: '#eef1f6', text: '#1e3a5f' },
  '처리중':     { bg: '#eef1f6', text: '#475569' },
  '재배정':     { bg: '#fef3c7', text: '#92400e' },
  '처리 완료':  { bg: '#f1f5f9', text: '#475569' },
  '종결':       { bg: '#f1f5f9', text: '#475569' },
  '오류':       { bg: '#fee2e2', text: '#b91c1c' },
};
const statusFallback = { bg: '#f5f7fa', text: '#6b7280' };

/** 요청 유형별 심볼 아이콘 */
function TypeIcon({ requestType, typeColor }: { requestType: string; typeColor: string }) {
  const s = 16;
  const icons: Record<string, JSX.Element> = {
    '서비스 요청': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <path d="M4 10a6 6 0 1 1 12 0" stroke="#1e3a5f" strokeWidth="1.6" strokeLinecap="round"/>
        <rect x="3" y="10" width="3" height="5" rx="1.2" fill="#1e3a5f"/>
        <rect x="14" y="10" width="3" height="5" rx="1.2" fill="#1e3a5f"/>
        <path d="M17 14.5c0 1.5-1.2 2.5-2.5 2.5H11" stroke="#1e3a5f" strokeWidth="1.4" strokeLinecap="round"/>
        <circle cx="10.5" cy="17" r="1" fill="#1e3a5f"/>
      </svg>
    ),
    '장애': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <path d="M11.5 3L5 11.5h5.5L8.5 17l7.5-8.5H10.5L11.5 3z" fill="#d1d5db" stroke="#dc2626" strokeWidth="0.8" strokeLinejoin="round"/>
      </svg>
    ),
    '변경': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <path d="M4.5 10A5.5 5.5 0 0 1 10 4.5c2 0 3.8 1.1 4.8 2.7" stroke="#6b7280" strokeWidth="1.6" strokeLinecap="round"/>
        <path d="M15.5 10A5.5 5.5 0 0 1 10 15.5c-2 0-3.8-1.1-4.8-2.7" stroke="#6b7280" strokeWidth="1.6" strokeLinecap="round"/>
        <polyline points="13,4.5 15.5,7.2 16.5,4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points="7,15.5 4.5,12.8 3.5,16" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    '문의': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <path d="M3 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7l-4 3V5z" fill="#cbd5e1" stroke="#1e3a5f" strokeWidth="1.3"/>
        <text x="10" y="12" textAnchor="middle" fontSize="7" fill="#1e3a5f" fontWeight="bold">?</text>
      </svg>
    ),
    '점검': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <rect x="4" y="4" width="12" height="14" rx="2" fill="#eef1f6" stroke="#1e3a5f" strokeWidth="1.3"/>
        <rect x="7" y="2.5" width="6" height="3" rx="1" fill="#cbd5e1" stroke="#1e3a5f" strokeWidth="1"/>
        <path d="M7 10.5l2 2 4-3.5" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    '보안': (
      <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
        <path d="M10 2.5L4 5v5c0 3.5 2.5 6.5 6 7.5 3.5-1 6-4 6-7.5V5L10 2.5z" fill="#eef1f6" stroke="#1e3a5f" strokeWidth="1.3"/>
        <path d="M7.5 10l2 2 3.5-3.5" stroke="#1e3a5f" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  };
  return icons[requestType] ?? (
    <svg width={s} height={s} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="3" fill={typeColor} stroke="#94a3b8" strokeWidth="1"/>
      <path d="M10 4v2M10 14v2M4 10H6M14 10h2M5.8 5.8l1.4 1.4M12.8 12.8l1.4 1.4M5.8 14.2l1.4-1.4M12.8 7.2l1.4-1.4" stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  );
}

interface TaskListPanelProps {
  tasks: Task[];
  selectedTaskIds: string[];
  onSelectTask: (id: string) => void;
  onToggleStar: (id: string) => void;
  onTogglePin: (id: string) => void;
  onOpenTask: (task: Task) => void;
  onViewAll: () => void;
}

export function TaskListPanel({ tasks, selectedTaskIds, onSelectTask, onToggleStar, onTogglePin, onOpenTask, onViewAll }: TaskListPanelProps) {
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [onlyMine, setOnlyMine] = useState(false);

  const filterTabs: { key: FilterTab; label: string }[] = [
    { key: '자동 추천', label: '자동 추천' },
    { key: '신규 접수', label: '신규 접수' },
    { key: '작업중',   label: '작업중' },
    { key: '즐겨 찾기', label: '즐겨 찾기' },
  ];

  const filteredTasks = tasks.filter(task => {
    if (onlyMine && task.assignee !== '관리자') return false;
    if (activeFilter === '즐겨 찾기') return task.starred;
    if (activeFilter !== 'all') return task.status === activeFilter;
    return true;
  });

  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">프로젝트 작업 현황</span>
          <span className="text-[11.5px] text-[#1e3a5f] bg-[#e8eef5] px-1.5 py-0.5 rounded-full font-medium">{filteredTasks.length}건</span>
        </div>
        <button onClick={onViewAll} className="text-[11.5px] text-[#1e3a5f] hover:text-[#0f2440] font-medium transition-colors">모든 요청 →</button>
      </div>

      {/* Filter bar */}
      <div className="px-3 py-2 border-b border-[#e5e7eb] bg-[#fafbfc] shrink-0">
        <div className="flex items-center gap-1.5 flex-wrap">
          {filterTabs.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveFilter(prev => prev === tab.key ? 'all' : tab.key)}
              className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium transition-all border ${
                activeFilter === tab.key
                  ? 'bg-[#1e3a5f] text-white border-[#1e3a5f] shadow-sm'
                  : 'text-[#4b5563] border-[#e5e7eb] hover:border-[#1e3a5f] hover:text-[#1e3a5f] hover:bg-[#f5f7fa]'
              }`}
            >
              {tab.label}
            </button>
          ))}
          <label className="ml-2 flex items-center gap-1 cursor-pointer">
            <input
              type="checkbox"
              checked={onlyMine}
              onChange={e => setOnlyMine(e.target.checked)}
              className="w-3 h-3 rounded accent-[#1e3a5f]"
            />
            <span className="text-[11.5px] text-[#4b5563]">나에게 할당된 요청만</span>
          </label>
        </div>
      </div>

      {/* Task list */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
        {filteredTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-[#9ca3af] gap-2">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <rect x="6" y="4" width="20" height="24" rx="3" stroke="#cbd5e1" strokeWidth="1.5" fill="#e5e7eb"/>
              <path d="M11 12h10M11 17h7" stroke="#cbd5e1" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="text-[12.5px]">해당하는 요청이 없습니다.</span>
          </div>
        ) : (
          filteredTasks.map(task => {
            const isSelected = selectedTaskIds.includes(task.id);
            const badge = statusBadge[task.status] ?? statusFallback;
            const isDimmed = task.status === '완료';

            return (
              <div
                key={task.id}
                className={`rounded-lg border cursor-pointer transition-all group ${
                  isSelected
                    ? 'border-[#1e3a5f] bg-[#f5f7fa] shadow-sm'
                    : isDimmed
                    ? 'border-[#e5e7eb] bg-[#f8fafc]'
                    : 'border-[#e5e7eb] bg-white hover:border-[#1e3a5f] hover:shadow-sm hover:bg-[#fafbfc]'
                }`}
                onClick={() => onOpenTask(task)}
              >
                <div className="flex items-center gap-2 px-2.5 py-2">
                  {/* Checkbox */}
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onSelectTask(task.id)}
                    onClick={e => e.stopPropagation()}
                    className="w-3.5 h-3.5 rounded accent-[#1e3a5f] shrink-0"
                  />

                  {/* Type icon */}
                  <div
                    className="w-8 h-7 rounded-lg flex items-center justify-center shrink-0 border border-white/60 shadow-sm"
                    style={{ background: task.typeColor }}
                  >
                    <TypeIcon requestType={task.requestType} typeColor={task.typeColor} />
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[11.5px] font-semibold text-[#1e3a5f]">{task.eventName}</span>
                      <span className="text-[12.5px] font-semibold text-[#1a1f36] truncate">{task.title}</span>
                    </div>
                    <div className="text-[11.5px] text-[#6b7280] truncate">{task.project} / {task.requestType} / {task.subType}</div>
                  </div>

                  {/* Date */}
                  <div className="flex items-center gap-1 text-[11.5px] text-[#6b7280] shrink-0">
                    <img src={isDimmed ? img3 : img2} alt="" className="w-3 h-3 object-contain opacity-70" />
                    <span>{task.date}</span>
                    <span className="text-[11px] text-[#9ca3af]">{task.daysAgo}일 전</span>
                  </div>

                  {/* Status badge */}
                  <span
                    className="text-[11px] px-2 py-0.5 rounded-full shrink-0 font-semibold"
                    style={{ background: badge.bg, color: badge.text }}
                  >
                    {task.status}
                  </span>

                  {/* Action icons */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={e => { e.stopPropagation(); onTogglePin(task.id); }}
                      className="transition-opacity hover:opacity-100"
                      title="고정"
                    >
                      <img src={img} alt="pin" className="w-3 h-3 object-contain" style={{ opacity: task.pinned ? 1 : 0.3 }} />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); onToggleStar(task.id); }}
                      className="transition-opacity hover:opacity-100"
                      title="즐겨찾기"
                    >
                      <img src={img1} alt="star" className="w-3 h-3 object-contain" style={{ opacity: task.starred ? 1 : 0.3 }} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}