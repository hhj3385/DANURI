import React from 'react';
import { Settings } from 'lucide-react';
import svgPaths from '../../imports/svg-o1f8xpbr6s';

interface ProjectSettingsPanelProps {
  onOpenSettings: (section: 'audit' | 'notification' | 'template' | 'folder' | 'members') => void;
}

// DANURI: 단일 네이비 톤. 차이는 아이콘 형태와 레이블로만 구분.
const STROKE = '#1e3a5f';

const settingsItems = [
  {
    key: 'audit' as const,
    label: '감사 로그',
    desc: '변경 이력 및 활동 기록',
    icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-5 h-5">
        <path d={svgPaths.p894dd00} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p4a4c500} stroke={STROKE} strokeLinecap="round" strokeWidth="1.5" />
        <path d={svgPaths.p327ad600} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    key: 'notification' as const,
    label: '알림 설정',
    desc: '알림 수신 항목 관리',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" className="w-5 h-5">
        <path d={svgPaths.p970bc80} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p3782d680} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    key: 'template' as const,
    label: '템플릿 관리',
    desc: '요청 양식 및 템플릿',
    icon: (
      <svg viewBox="0 0 27 27" fill="none" className="w-5 h-5">
        <path d={svgPaths.p3f6a9180} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p2c4f4000} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.pb88d780}  stroke={STROKE} strokeLinecap="round" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    key: 'folder' as const,
    label: '카테고리',
    desc: '요청 분류 체계 설정',
    icon: (
      <svg viewBox="0 0 27 27" fill="none" className="w-5 h-5">
        <path d={svgPaths.p2970a580} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p4013500}  stroke={STROKE} strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    key: 'members' as const,
    label: '멤버 관리',
    desc: '프로젝트 구성원 관리',
    icon: (
      <svg viewBox="0 0 28 28" fill="none" className="w-5 h-5">
        <path d={svgPaths.p3fb13a00} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p301aae80} stroke={STROKE} strokeWidth="1.5" />
        <path d={svgPaths.p293f6e00} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p1fd98280} stroke={STROKE} strokeWidth="1.5" />
        <path d={svgPaths.p29e90800} stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p3973db80} stroke={STROKE} strokeWidth="1.5" />
        <path d={svgPaths.p323ee00}  stroke={STROKE} strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    ),
  },
];

const quickStats = [
  { label: '활성 멤버', value: '5', unit: '명' },
  { label: '등록 양식', value: '3', unit: '개' },
  { label: '카테고리', value: '5', unit: '개' },
  { label: '알림 규칙', value: '6', unit: '개' },
];

export function ProjectSettingsPanel({ onOpenSettings }: ProjectSettingsPanelProps) {
  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <Settings size={12} className="text-[#1e3a5f]" />
        <span className="text-[13px] font-bold text-[#1e3a5f]">프로젝트 설정</span>
      </div>

      <div className="flex-1 flex flex-col px-3 py-3 gap-3 overflow-hidden">

        {/* Settings icon grid — uniform navy tone */}
        <div className="grid grid-cols-5 gap-2">
          {settingsItems.map(item => (
            <button
              key={item.key}
              onClick={() => onOpenSettings(item.key)}
              className="group flex flex-col items-center gap-1 py-2 rounded border border-[#e5e7eb] bg-white hover:bg-[#f5f7fa] hover:border-[#1e3a5f] transition-colors"
              title={item.desc}
            >
              <div className="w-9 h-9 rounded bg-[#eef1f6] flex items-center justify-center border border-[#e5e7eb] group-hover:bg-white">
                {item.icon}
              </div>
              <span className="text-[11px] font-semibold text-[#1a1f36]">{item.label}</span>
            </button>
          ))}
        </div>

        {/* Divider */}
        <div className="flex items-center gap-2">
          <div className="flex-1 h-px bg-[#e5e7eb]" />
          <span className="text-[11px] text-[#6b7280] font-semibold">프로젝트 현황</span>
          <div className="flex-1 h-px bg-[#e5e7eb]" />
        </div>

        {/* Quick stats — uniform navy tone */}
        <div className="grid grid-cols-4 gap-2 flex-1">
          {quickStats.map(s => (
            <div
              key={s.label}
              className="rounded border border-[#e5e7eb] bg-[#fafbfc] p-2.5 flex flex-col justify-between"
            >
              <span className="text-[11px] text-[#6b7280]">{s.label}</span>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-[20px] font-bold text-[#1e3a5f] tabular-nums leading-none">{s.value}</span>
                <span className="text-[11px] text-[#6b7280]">{s.unit}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
