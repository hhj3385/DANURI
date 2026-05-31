import React, { useState, useEffect, useRef } from 'react';
import { Task } from '../../data/mockData';
import { userApi, UserSummary } from '../../../lib/api';
import { Plus, X, CheckCircle2, ChevronRight, Pencil, Lock } from 'lucide-react';
import { useRequestTypes, EditableRequestType } from '../../context/RequestTypeContext';

/* ─────────────────── TYPE ICON ─────────────────── */
function TypeIcon({ requestType, typeColor, size = 16 }: { requestType: string; typeColor: string; size?: number }) {
  const icons: Record<string, JSX.Element> = {
    '서비스 요청': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M4 10a6 6 0 1 1 12 0" stroke="#419ef0" strokeWidth="1.6" strokeLinecap="round"/>
        <rect x="3" y="10" width="3" height="5" rx="1.2" fill="#1e3a5f"/>
        <rect x="14" y="10" width="3" height="5" rx="1.2" fill="#1e3a5f"/>
        <path d="M17 14.5c0 1.5-1.2 2.5-2.5 2.5H11" stroke="#419ef0" strokeWidth="1.4" strokeLinecap="round"/>
        <circle cx="10.5" cy="17" r="1" fill="#419ef0"/>
      </svg>
    ),
    '장애': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M11.5 3L5 11.5h5.5L8.5 17l7.5-8.5H10.5L11.5 3z" fill="#ff6b6b" stroke="#c0392b" strokeWidth="0.8" strokeLinejoin="round"/>
      </svg>
    ),
    '변경': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M4.5 10A5.5 5.5 0 0 1 10 4.5c2 0 3.8 1.1 4.8 2.7" stroke="#6b7280" strokeWidth="1.6" strokeLinecap="round"/>
        <path d="M15.5 10A5.5 5.5 0 0 1 10 15.5c-2 0-3.8-1.1-4.8-2.7" stroke="#6b7280" strokeWidth="1.6" strokeLinecap="round"/>
        <polyline points="13,4.5 15.5,7.2 16.5,4" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        <polyline points="7,15.5 4.5,12.8 3.5,16" stroke="#6b7280" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    '문의': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M3 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H7l-4 3V5z" fill="#cbd5e1" stroke="#1e3a5f" strokeWidth="1.3"/>
        <text x="10" y="12" textAnchor="middle" fontSize="8" fill="#1e3a5f" fontWeight="bold">?</text>
      </svg>
    ),
    '점검': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <rect x="4" y="4" width="12" height="14" rx="2" fill="#eef1f6" stroke="#1e3a5f" strokeWidth="1.3"/>
        <rect x="7" y="2.5" width="6" height="3" rx="1" fill="#cbd5e1" stroke="#1e3a5f" strokeWidth="1"/>
        <path d="M7 10.5l2 2 4-3.5" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    '보안': (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        <path d="M10 2.5L4 5v5c0 3.5 2.5 6.5 6 7.5 3.5-1 6-4 6-7.5V5L10 2.5z" fill="#fde8ff" stroke="#1e3a5f" strokeWidth="1.3"/>
        <path d="M7.5 10l2 2 3.5-3.5" stroke="#1e3a5f" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  };
  return icons[requestType] ?? (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="2.5" fill={typeColor} stroke="#888" strokeWidth="1"/>
      <path d="M10 4v2M10 14v2M4 10H6M14 10h2M5.8 5.8l1.4 1.4M12.8 12.8l1.4 1.4M5.8 14.2l1.4-1.4M12.8 7.2l1.4-1.4" stroke="#888" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}

/* ─────────────────── HELPERS ─────────────────── */
const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <div className="flex items-center gap-2 py-1">
    <span className="w-0.5 h-3 rounded-full bg-[#1e3a5f] shrink-0" />
    <span className="text-[12.5px] text-[#444] font-medium">{children}</span>
  </div>
);

/** datetime-local input 값(YYYY-MM-DDTHH:mm)을 표시용 문자열(YYYY-MM-DD HH:MM:SS)로 변환 */
const toDisplayDt = (v: string) => {
  if (!v) return '';
  // "YYYY-MM-DDTHH:mm" → "YYYY-MM-DD HH:MM:00"
  return v.replace('T', ' ') + ':00';
};
/** 표시용 문자열 또는 ISO 날짜를 datetime-local input 값으로 변환 */
const toInputDt = (v: string) => {
  if (!v) return '';
  // "YYYY-MM-DD HH:MM:SS" → "YYYY-MM-DDTHH:MM"
  return v.replace(' ', 'T').substring(0, 16);
};

const InfoBox = ({ children }: { children: React.ReactNode }) => (
  <div className="relative rounded-[5px] w-full border border-[#1e3a5f] mb-1">
    <div className="px-3 py-1.5 flex flex-col gap-0.5">{children}</div>
  </div>
);

const InfoRow = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-center text-[12.5px] min-h-[22px]">
    <span className="text-[#6b7280] w-20 shrink-0 font-medium">{label}</span>
    <span className="text-[#222] flex-1">{children}</span>
  </div>
);

/* ─────────────────── TWO-DEPTH 요청 유형 셀렉터 ─────────────────── */
interface TypeSelectorProps {
  requestType: string;
  subType: string;
  onChange: (type: string, sub: string, color: string) => void;
}

function TypeSelector({ requestType, subType, onChange }: TypeSelectorProps) {
  const { typeTree } = useRequestTypes();
  const [open, setOpen] = useState(false);
  const [hoveredType, setHoveredType] = useState<EditableRequestType>(
    typeTree.find(t => t.label === requestType) ?? typeTree[0]
  );
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  // 드롭다운 열릴 때 현재 유형으로 hover 초기화
  useEffect(() => {
    if (open) {
      const cur = typeTree.find(t => t.label === requestType);
      if (cur) setHoveredType(cur);
    }
  }, [open, requestType, typeTree]);

  const handleSelectSub = (typeDef: EditableRequestType, subLabel: string) => {
    onChange(typeDef.label, subLabel, typeDef.color);
    setOpen(false);
  };

  const currentTypeDef = typeTree.find(t => t.label === requestType);

  return (
    <div ref={ref} className="relative flex-1">
      {/* 현재 선택값 표시 버튼 */}
      <button
        onClick={() => setOpen(v => !v)}
        className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md border transition-all text-[12.5px] ${
          open
            ? 'border-[#1e3a5f] bg-[#e8eef5]'
            : 'border-[#cbd5e1] bg-[#f5f7fa] hover:border-[#1e3a5f] hover:bg-[#e8eef5]'
        }`}
      >
        <span
          className="w-2 h-2 rounded-full shrink-0"
          style={{ background: currentTypeDef?.iconColor ?? '#6b7280' }}
        />
        <span className="font-semibold text-[#1a1f36]">{requestType}</span>
        <ChevronRight size={9} className="text-[#9ca3af]" />
        <span className="text-[#4b5563]">{subType}</span>
        <Pencil size={9} className="text-[#1e3a5f] ml-0.5" />
      </button>

      {/* ── 투뎁스 드롭다운 ── */}
      {open && (
        <div
          className="absolute top-full left-0 mt-1.5 z-[100] bg-white rounded-xl shadow-2xl border border-[#cbd5e1] flex overflow-hidden"
          style={{ minWidth: 380 }}
        >
          {/* 1depth: 유형 목록 */}
          <div className="w-[130px] shrink-0 bg-[#f5f7fa] border-r border-[#eef1f6] py-1.5 flex flex-col">
            <div className="px-3 pb-1 pt-0.5 text-[11px] font-bold text-[#6b7280] uppercase tracking-wider border-b border-[#e5e7eb] mb-1">
              요청 유형
            </div>
            {typeTree.map(typeDef => {
              const isHovered = hoveredType.label === typeDef.label;
              const isCurrent = requestType === typeDef.label;
              return (
                <button
                  key={typeDef.label}
                  onMouseEnter={() => setHoveredType(typeDef)}
                  onClick={() => setHoveredType(typeDef)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 transition-colors text-left ${
                    isHovered ? 'bg-white' : 'hover:bg-white/60'
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0 border border-white"
                      style={{ background: typeDef.iconColor }}
                    />
                    <span className={`text-[12.5px] font-medium truncate ${
                      isHovered ? 'text-[#1e3a5f]' : 'text-[#1a1f36]'
                    }`}>
                      {typeDef.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0 ml-1">
                    {isCurrent && (
                      <span className="text-[7px] bg-[#e8eef5] text-[#1e3a5f] px-1 py-0.5 rounded font-bold leading-none">현재</span>
                    )}
                    {isHovered && <ChevronRight size={9} className="text-[#1e3a5f]" />}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 2depth: 세부 유형 목록 */}
          <div className="flex-1 py-1.5 flex flex-col min-w-0">
            <div className="px-3 pb-1 pt-0.5 flex items-center gap-1.5 border-b border-[#eef1f6] mb-1">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: hoveredType.iconColor }}
              />
              <span className="text-[11px] font-bold text-[#6b7280] uppercase tracking-wider">
                {hoveredType.label} · 세부 유형
              </span>
            </div>
            {hoveredType.subTypes.length === 0 ? (
              <div className="flex-1 flex items-center justify-center text-[11.5px] text-[#9ca3af] px-4 text-center">
                세부 유형이 없습니다.<br/>카테고리 설정에서 추가하세요.
              </div>
            ) : (
              hoveredType.subTypes.map(sub => {
                const isCurrentSub = requestType === hoveredType.label && subType === sub.label;
                return (
                  <button
                    key={sub.label}
                    onClick={() => handleSelectSub(hoveredType, sub.label)}
                    className={`w-full flex flex-col items-start px-3 py-1.5 transition-colors text-left ${
                      isCurrentSub ? 'bg-[#e8eef5]' : 'hover:bg-[#f5f7fa]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 w-full">
                      {isCurrentSub
                        ? <CheckCircle2 size={10} className="text-[#1e3a5f] shrink-0" />
                        : <span className="w-1.5 h-1.5 rounded-full bg-[#e5e7eb] shrink-0 mt-px" />
                      }
                      <span className={`text-[12.5px] font-semibold leading-tight ${
                        isCurrentSub ? 'text-[#1e3a5f]' : 'text-[#1a1f36]'
                      }`}>
                        {sub.label}
                      </span>
                    </div>
                    {sub.description && (
                      <p className="text-[11px] text-[#6b7280] leading-snug mt-0.5 ml-3">
                        {sub.description}
                      </p>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─────────────────── TYPES ─────────────────── */
interface TaskDetailModalProps {
  task: Task;
  onClose: () => void;
  onUpdate: (taskId: string, updates: Partial<Task>) => void;
  onOpenChat: (taskId: string) => void;
}

type StepStatus = '완료' | '검토' | '필요';
type Step = '기본 정보' | '담당자 배정' | '변경 계획' | '테스트' | '변경 결과';
type SidebarView = Step | '변경 이력';
const STEPS: Step[] = ['기본 정보', '담당자 배정', '변경 계획', '테스트', '변경 결과'];

interface ChangePlanState {
  resources: string[];
  completionDate: string;
  planDesc: string;
  rollbackChecks: boolean[];
  impactLevel: string;
  impactChecks: boolean[];
  urgencyLevel: string;
}

/* ─────────────────── BASIC INFO ─────────────────── */
function BasicInfoPanel({
  task,
  onTypeChange,
}: {
  task: Task;
  onTypeChange: (type: string, sub: string, color: string) => void;
}) {
  return (
    <div className="flex gap-3 w-full overflow-y-auto">
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <SectionLabel>요청자 정보</SectionLabel>
        <InfoBox>
          <InfoRow label="이름">홍길동</InfoRow>
          <InfoRow label="소속">데이터 누리</InfoRow>
          <InfoRow label="이메일">hong123@datanuri.net</InfoRow>
          <InfoRow label="전화">+82) 010-1234-5678</InfoRow>
        </InfoBox>

        <SectionLabel>담당자 정보</SectionLabel>
        <InfoBox>
          <InfoRow label="담당자">{task.assignee || '-'}</InfoRow>
          <InfoRow label="소속">{task.assignee ? '인프라팀' : '-'}</InfoRow>
        </InfoBox>

        <SectionLabel>기본 정보</SectionLabel>
        <InfoBox>
          <InfoRow label="요청 번호">{task.eventName}</InfoRow>

          {/* ── TWO-DEPTH 요청 유형 ── */}
          <div className="flex items-start text-[12.5px] min-h-[28px] py-0.5">
            <span className="text-[#6b7280] w-20 shrink-0 font-medium pt-0.5">요청 유형</span>
            <TypeSelector
              requestType={task.requestType}
              subType={task.subType}
              onChange={onTypeChange}
            />
          </div>

          <InfoRow label="상태">{task.status}</InfoRow>
          <InfoRow label="등록일">{task.date}</InfoRow>
          <InfoRow label="시작일">-</InfoRow>
          <InfoRow label="완료일">-</InfoRow>
          <InfoRow label="완료 예정일">-</InfoRow>
        </InfoBox>
      </div>

      <div className="w-[170px] shrink-0 flex flex-col gap-1">
        <SectionLabel>요청 내용</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 text-[12.5px] text-[#444] leading-relaxed min-h-[90px]">
          {task.description}
        </div>
        <SectionLabel>첨부 파일</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] flex flex-col items-center justify-center min-h-[80px] text-[11.5px] text-[#aaa] gap-1">
          <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
            <rect x="4" y="4" width="20" height="20" rx="3" stroke="#1e3a5f" strokeWidth="1.5" fill="#eef1f6"/>
            <path d="M9 14h10M14 9v10" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
          등록된 파일이 없습니다.
        </div>
      </div>
    </div>
  );
}

/* ─────────────────── ASSIGNEE ─────────────────── */
function AssigneePanel({ task, onAssign }: { task: Task; onAssign: (name: string) => void }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [members, setMembers] = useState<UserSummary[]>([]);
  useEffect(() => {
    userApi.list().then(r => { if (r.data) setMembers(r.data); }).catch(() => {});
  }, []);
  const member = members.find(m => m.displayName === task.assignee);

  return (
    <div className="flex gap-3 w-full overflow-y-auto">
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <div className="flex items-center gap-2 py-1">
          <span className="w-0.5 h-3 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[12.5px] text-[#444] font-medium">담당자</span>
          <div className="relative">
            <button
              className="bg-[#92ccff] text-white text-[11px] font-bold px-2 py-0.5 rounded-[3px] hover:bg-[#6db8ff] transition-colors"
              onClick={() => setShowDropdown(!showDropdown)}
            >
              배정
            </button>
            {showDropdown && (
              <div className="absolute top-full left-0 mt-1 bg-white border border-[#1e3a5f] rounded-lg shadow-lg z-20 min-w-[150px]">
                <div className="px-3 py-1.5 text-[11.5px] text-[#727272] border-b border-gray-100 font-medium">담당자 선택</div>
                {members.map(m => (
                  <button
                    key={m.id}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#f5f7fa] text-[12.5px] text-[#444] flex items-center justify-between"
                    onClick={() => { onAssign(m.displayName); setShowDropdown(false); }}
                  >
                    <span>{m.displayName}</span>
                    <span className="text-[11.5px] text-[#999] ml-2">{m.email}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <InfoBox>
          <InfoRow label="이름">{task.assignee || '-'}</InfoRow>
          <InfoRow label="소속">{member ? '데이터 누리' : '-'}</InfoRow>
          <InfoRow label="이메일">{member ? member.email : '-'}</InfoRow>
          <InfoRow label="전화">{member ? '+82) 010-1234-5678' : '-'}</InfoRow>
        </InfoBox>
        <SectionLabel>담당자 업무 현황</SectionLabel>
        <InfoBox>
          <InfoRow label="현재 할당">{task.assignee ? '05건' : '-'}</InfoRow>
          <InfoRow label="주간 현황">
            {task.assignee ? (
              <span className="flex gap-2">
                <span className="text-[#6b7280]">처리중 02건</span>
                <span className="text-[#1e3a5f]">완료 03건</span>
                <span className="text-[#6b7280]">반려 00건</span>
              </span>
            ) : '-'}
          </InfoRow>
          <InfoRow label="부서">{member ? member.globalRole : '-'}</InfoRow>
          <InfoRow label="직급">{member ? '사원' : '-'}</InfoRow>
          <InfoRow label="평균 처리">{task.assignee ? '2.5시간' : '-'}</InfoRow>
        </InfoBox>
      </div>
    </div>
  );
}

/* ─────────────────── CHANGE PLAN ─────────────────── */
const ROLLBACK_ITEMS = [
  '변경 전 데이터 백업 완료',
  '이전 버전 패키지 보관',
  '설정 파일 스냅샷 저장',
  'DB 트랜잭션 로그 확보',
  '긴급 연락망 및 대응팀 확보',
  '서비스 중단 공지 준비',
];
const IMPACT_ITEMS = ['서버 중단', '핵심 코드 수정', 'DB 스키마 변경', '외부 연동 영향'];
const LEVELS = ['하 (Low)', '중 (Medium)', '상 (High)'];

function ChangePlanPanel({ state, onChange }: { state: ChangePlanState; onChange: (s: ChangePlanState) => void }) {
  const [newResource, setNewResource] = useState('');

  const addResource = () => {
    const t = newResource.trim();
    if (!t) return;
    onChange({ ...state, resources: [...state.resources, t] });
    setNewResource('');
  };
  const removeResource = (i: number) => onChange({ ...state, resources: state.resources.filter((_, idx) => idx !== i) });
  const toggleRollback = (i: number) => { const n = [...state.rollbackChecks]; n[i] = !n[i]; onChange({ ...state, rollbackChecks: n }); };
  const toggleImpact   = (i: number) => { const n = [...state.impactChecks];   n[i] = !n[i]; onChange({ ...state, impactChecks: n }); };

  return (
    <div className="flex gap-3 w-full overflow-y-auto">
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <SectionLabel>변경 대상 자원</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1">
          {state.resources.length === 0
            ? <p className="text-[11.5px] text-[#9ca3af] text-center py-2">등록된 자원이 없습니다.</p>
            : state.resources.map((r, i) => (
              <div key={i} className="flex items-center gap-1.5 group">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1e3a5f] shrink-0" />
                <span className="text-[12.5px] text-[#1a1f36] flex-1">{r}</span>
                <button onClick={() => removeResource(i)} className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded hover:bg-[#fee2e2] text-[#dc2626]" title="삭제">
                  <X size={10} />
                </button>
              </div>
            ))
          }
          <div className="flex items-center gap-1.5 mt-1 pt-1.5 border-t border-[#eef1f6]">
            <input
              type="text"
              value={newResource}
              onChange={e => setNewResource(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') addResource(); }}
              placeholder="자원 입력 후 추가 (예: WEB서버-01)"
              className="flex-1 border border-[#cbd5e1] rounded px-2 py-0.5 text-[11.5px] text-[#1a1f36] placeholder-[#9ca3af] focus:outline-none focus:border-[#1e3a5f]"
            />
            <button onClick={addResource} className="flex items-center gap-0.5 bg-[#e8eef5] hover:bg-[#1e3a5f] text-[#1e3a5f] hover:text-white border border-[#b8d8f8] rounded px-2 py-0.5 text-[11.5px] font-semibold transition-all shrink-0">
              <Plus size={10} /> 추가
            </button>
          </div>
        </div>

        <SectionLabel>변경 계획</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1.5">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="text-[#6b7280] w-20 shrink-0">완료 예정일</span>
            <div className="flex flex-col gap-0.5">
              <input
                type="datetime-local"
                className="border border-[#c4cbd3] rounded px-1 py-0.5 text-[11.5px] focus:outline-none focus:border-[#1e3a5f]"
                value={toInputDt(state.completionDate)}
                onChange={e => onChange({ ...state, completionDate: toDisplayDt(e.target.value) })}
              />
              {state.completionDate && (
                <span className="text-[11px] text-[#6b7280] pl-0.5">{state.completionDate}</span>
              )}
            </div>
          </div>
          <textarea className="w-full border border-[#c4cbd3] rounded p-1.5 text-[12.5px] text-[#444] resize-none focus:outline-none focus:border-[#1e3a5f] min-h-[56px]" placeholder="변경 계획을 입력하세요..." value={state.planDesc} onChange={e => onChange({ ...state, planDesc: e.target.value })} />
        </div>
      </div>

      <div className="w-[178px] shrink-0 flex flex-col gap-1">
        <SectionLabel>롤백 계획</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1">
          {ROLLBACK_ITEMS.map((item, i) => (
            <label key={i} className="flex items-start gap-1.5 cursor-pointer group">
              <input type="checkbox" checked={state.rollbackChecks[i] ?? false} onChange={() => toggleRollback(i)} className="accent-[#1e3a5f] w-3 h-3 mt-0.5 shrink-0" />
              <span className={`text-[11.5px] leading-tight transition-colors ${state.rollbackChecks[i] ? 'text-[#1e3a5f] line-through opacity-70' : 'text-[#444] group-hover:text-[#1e3a5f]'}`}>{item}</span>
            </label>
          ))}
          <div className="mt-1.5 pt-1.5 border-t border-[#eef1f6]">
            <div className="flex items-center justify-between mb-0.5">
              <span className="text-[11px] text-[#6b7280]">롤백 준비율</span>
              <span className="text-[11px] font-semibold text-[#1e3a5f]">{state.rollbackChecks.filter(Boolean).length}/{ROLLBACK_ITEMS.length}</span>
            </div>
            <div className="h-1 bg-[#e5e7eb] rounded-full overflow-hidden">
              <div className="h-full bg-[#1e3a5f] rounded-full transition-all duration-300" style={{ width: `${(state.rollbackChecks.filter(Boolean).length / ROLLBACK_ITEMS.length) * 100}%` }} />
            </div>
          </div>
        </div>

        <SectionLabel>변경 영향도</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1">
          <select className="w-full border border-[#c4cbd3] rounded px-1 py-0.5 text-[11.5px] focus:outline-none focus:border-[#1e3a5f] mb-1" value={state.impactLevel} onChange={e => onChange({ ...state, impactLevel: e.target.value })}>
            {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
          {IMPACT_ITEMS.map((item, i) => (
            <label key={i} className="flex items-center gap-1.5 text-[11.5px] text-[#444] cursor-pointer group">
              <input type="checkbox" checked={state.impactChecks[i] ?? false} onChange={() => toggleImpact(i)} className="accent-[#6b7280] w-3 h-3" />
              <span className={`leading-tight ${state.impactChecks[i] ? 'text-[#6b7280]' : 'group-hover:text-[#1a1f36]'}`}>{item}</span>
            </label>
          ))}
        </div>

        <SectionLabel>요청 긴급도</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2">
          <select className="w-full border border-[#c4cbd3] rounded px-1 py-0.5 text-[11.5px] focus:outline-none focus:border-[#1e3a5f]" value={state.urgencyLevel} onChange={e => onChange({ ...state, urgencyLevel: e.target.value })}>
            {LEVELS.map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────── TEST PANEL ─────────────────── */
interface TestItem { id: string; name: string; description: string; result: string; note: string; }

const INITIAL_TEST_ITEMS: TestItem[] = [
  { id: '1', name: '기능 테스트',  description: '주요 기능 정상 동작 여부',    result: '', note: '' },
  { id: '2', name: '성능 테스트',  description: '응답시간 · 처리량 기준 충족', result: '', note: '' },
  { id: '3', name: '보안 테스트',  description: '취약점 · 접근 권한 검증',     result: '', note: '' },
  { id: '4', name: '회귀 테스트',  description: '기존 기능 영향 여부 확인',    result: '', note: '' },
  { id: '5', name: '동료 테스트',  description: '동료 검토 및 교차 확인',      result: '', note: '' },
];

const RESULT_STYLE: Record<string, { bg: string; text: string; border: string }> = {
  '통과': { bg: '#eef1f6', text: '#1e3a5f', border: '#cbd5e1' },
  '실패': { bg: '#fee2e2', text: '#b91c1c', border: '#d1d5db' },
  '보류': { bg: '#eef1f6', text: '#475569', border: '#cbd5e1' },
};

function TestPanel({ onComplete }: { onComplete: () => void }) {
  const [testItems, setTestItems] = useState<TestItem[]>(INITIAL_TEST_ITEMS);
  const [opinion, setOpinion] = useState('');
  const [allDone, setAllDone] = useState(false);
  const [attachedFiles, setAttachedFiles] = useState<{ name: string; size: string }[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const updateItem = (id: string, field: 'result' | 'note', val: string) =>
    setTestItems(prev => prev.map(it => it.id === id ? { ...it, [field]: val } : it));

  useEffect(() => {
    const done = testItems.every(it => it.result !== '');
    if (done && !allDone) { setAllDone(true); onComplete(); }
    else if (!done && allDone) { setAllDone(false); }
  }, [testItems]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newFiles = Array.from(files).map(file => ({ name: file.name, size: `${(file.size / 1024).toFixed(2)} KB` }));
      setAttachedFiles(prev => [...prev, ...newFiles]);
    }
  };

  return (
    <div className="flex flex-col gap-2 w-full overflow-y-auto">
      {allDone && (
        <div className="flex items-center gap-2 px-3 py-2 bg-[#eef1f6] border border-[#cbd5e1] rounded-lg text-[12.5px] text-[#1e3a5f] font-semibold">
          <CheckCircle2 size={14} className="text-[#1e3a5f] shrink-0" />
          모든 테스트 항목의 결과가 입력되어 단계가 완료 처리되었습니다.
        </div>
      )}
      <SectionLabel>테스트 항목</SectionLabel>
      <div className="border border-[#1e3a5f] rounded-[5px] overflow-hidden">
        <table className="w-full text-[12.5px]">
          <thead>
            <tr className="bg-[#eaf5ff] text-[#444]">
              <th className="text-left px-3 py-1.5 font-semibold border-b border-[#cbd5e1] w-[90px]">항목</th>
              <th className="text-left px-3 py-1.5 font-semibold border-b border-[#cbd5e1]">설명</th>
              <th className="text-left px-2 py-1.5 font-semibold border-b border-[#cbd5e1] w-[72px]">결과</th>
              <th className="text-left px-2 py-1.5 font-semibold border-b border-[#cbd5e1]">비고</th>
            </tr>
          </thead>
          <tbody>
            {testItems.map((item, i) => {
              const style = item.result ? RESULT_STYLE[item.result] : null;
              return (
                <tr key={item.id} className={i % 2 === 0 ? 'bg-white' : 'bg-[#fafbfc]'}>
                  <td className="px-3 py-1.5">
                    <div className="flex items-center gap-1.5">
                      {item.result
                        ? <CheckCircle2 size={10} className="text-[#1e3a5f] shrink-0" />
                        : <span className="w-2 h-2 rounded-full border-2 border-[#cbd5e1] shrink-0" />
                      }
                      <span className="text-[11.5px] text-[#1a1f36] font-medium">{item.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-1.5 text-[11px] text-[#6b7280]">{item.description}</td>
                  <td className="px-2 py-1.5">
                    <select
                      className="w-full border rounded px-1 py-0.5 text-[11.5px] focus:outline-none transition-colors"
                      style={style ? { background: style.bg, color: style.text, borderColor: style.border } : { borderColor: '#c4cbd3' }}
                      value={item.result}
                      onChange={e => updateItem(item.id, 'result', e.target.value)}
                    >
                      <option value="">선택</option>
                      <option value="통과">통과</option>
                      <option value="실패">실패</option>
                      <option value="보류">보류</option>
                    </select>
                  </td>
                  <td className="px-2 py-1.5">
                    <input type="text" className="w-full border border-[#c4cbd3] rounded px-1 py-0.5 text-[11.5px] focus:outline-none focus:border-[#1e3a5f]" placeholder="비고 입력..." value={item.note} onChange={e => updateItem(item.id, 'note', e.target.value)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="px-3 py-2 bg-[#f5f7fa] border-t border-[#cbd5e1] flex items-center gap-3">
          <span className="text-[11.5px] text-[#4b5563]">완료</span>
          <div className="flex-1 h-1.5 bg-[#eef1f6] rounded-full overflow-hidden">
            <div className="h-full bg-[#1e3a5f] rounded-full transition-all duration-500" style={{ width: `${(testItems.filter(it => it.result !== '').length / testItems.length) * 100}%` }} />
          </div>
          <span className="text-[11.5px] font-semibold text-[#1e3a5f]">{testItems.filter(it => it.result !== '').length} / {testItems.length}</span>
        </div>
      </div>
      <SectionLabel>테스트 결과서 첨부</SectionLabel>
      <div className="border border-[#1e3a5f] rounded-[5px] p-3 bg-[#fafbfc]">
        <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileChange} />
        {attachedFiles.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center gap-1.5 py-4 border-2 border-dashed border-[#cbd5e1] rounded-lg cursor-pointer hover:border-[#1e3a5f] hover:bg-[#f5f7fa] transition-all"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
              <rect x="4" y="4" width="20" height="20" rx="3" stroke="#1e3a5f" strokeWidth="1.5" fill="#eef1f6"/>
              <path d="M9 14h10M14 9v10" stroke="#1e3a5f" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            <span className="text-[11.5px] text-[#6b7280]">테스트 결과서 파일을 첨부하세요</span>
            <button className="text-[11.5px] bg-[#1e3a5f] text-white px-3 py-1 rounded-md hover:bg-[#1e3a5f] transition-colors font-semibold">
              파일 선택
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            {attachedFiles.map((file, i) => (
              <div key={i} className="flex items-center gap-2 px-2.5 py-1.5 bg-white border border-[#cbd5e1] rounded-lg">
                <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                  <rect x="2" y="1" width="10" height="13" rx="1.5" fill="#eef1f6" stroke="#1e3a5f" strokeWidth="1.2"/>
                  <path d="M5 5h6M5 8h6M5 11h4" stroke="#1e3a5f" strokeWidth="1" strokeLinecap="round"/>
                </svg>
                <span className="flex-1 text-[11.5px] text-[#1a1f36] font-medium truncate">{file.name}</span>
                <span className="text-[11px] text-[#6b7280] shrink-0">{file.size}</span>
                <button
                  onClick={() => setAttachedFiles(prev => prev.filter((_, idx) => idx !== i))}
                  className="p-0.5 rounded hover:bg-[#fee2e2] text-[#d1d5db] hover:text-[#dc2626] transition-colors shrink-0"
                >
                  <X size={10} />
                </button>
              </div>
            ))}
            <button
              onClick={() => fileInputRef.current?.click()}
              className="mt-1 w-full flex items-center justify-center gap-1 py-1.5 text-[11.5px] text-[#1e3a5f] border border-dashed border-[#1e3a5f] rounded-lg hover:bg-[#e8eef5] transition-all font-semibold"
            >
              <Plus size={11} /> 파일 추가
            </button>
          </div>
        )}
      </div>
      <SectionLabel>비고</SectionLabel>
      <div className="border border-[#1e3a5f] rounded-[5px] p-2">
        <textarea className="w-full text-[12.5px] text-[#444] resize-none focus:outline-none min-h-[56px] placeholder-[#9ca3af]" placeholder="테스트 종합 의견을 입력하세요..." value={opinion} onChange={e => setOpinion(e.target.value)} />
      </div>
    </div>
  );
}

/* ─────────────────── RESULT PANEL ─────────────────── */
function ResultPanel({
  task,
  deployStatus,
  onRequestReview,
  onApprove,
  onRejectDeploy,
}: {
  task: Task;
  deployStatus: StepStatus;
  onRequestReview: () => void;
  onApprove: () => void;
  onRejectDeploy: () => void;
}) {
  const [result, setResult] = useState('');
  const [deployDate, setDeployDate] = useState('');
  const [deployPlan, setDeployPlan] = useState('');
  const [postChecks, setPostChecks] = useState([false, false, false, false]);
  const togglePost = (i: number) => setPostChecks(prev => prev.map((v, idx) => idx === i ? !v : v));
  const postItems = ['모니터링 완료', '문서 업데이트', '관계자 공지', '사후 검토 예정'];

  return (
    <div className="flex gap-3 w-full overflow-y-auto">
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        <SectionLabel>변경 결과</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1.5">
          <div className="flex gap-2 flex-wrap">
            {[
              { label: '성공',     bg: '#eef1f6', text: '#1e3a5f', border: '#cbd5e1' },
              { label: '부분 성공', bg: '#eef1f6', text: '#475569', border: '#cbd5e1' },
              { label: '실패',     bg: '#fee2e2', text: '#b91c1c', border: '#d1d5db' },
              { label: '롤백',     bg: '#eef1f6', text: '#6b21a8', border: '#d8b4fe' },
            ].map(r => (
              <label key={r.label} className="flex items-center gap-1.5 cursor-pointer px-2.5 py-1 rounded-lg border text-[11.5px] font-medium transition-all"
                style={result === r.label ? { background: r.bg, color: r.text, borderColor: r.border } : { background: '#f8fafc', color: '#6b7280', borderColor: '#e5e7eb' }}>
                <input type="radio" name="result" value={r.label} checked={result === r.label} onChange={() => setResult(r.label)} className="hidden" />
                {r.label}
              </label>
            ))}
          </div>
          <textarea
            className="w-full border border-[#c4cbd3] rounded p-1.5 text-[12.5px] text-[#444] resize-none focus:outline-none focus:border-[#1e3a5f] min-h-[80px] placeholder-[#9ca3af]"
            placeholder="처리 결과 내용을 상세히 입력하세요..."
          />
        </div>

        {/* ── 배포 계획 ── */}
        <div className="flex items-center gap-2 py-1">
          <span className="w-0.5 h-3 rounded-full bg-[#1e3a5f] shrink-0" />
          <span className="text-[12.5px] text-[#444] font-medium">배포 계획</span>
          {deployStatus === '완료' && (
            <span className="flex items-center gap-0.5 text-[11px] text-[#1e3a5f] font-semibold bg-[#eef1f6] border border-[#cbd5e1] px-1.5 py-0.5 rounded-full">
              <CheckCircle2 size={9} /> 승인됨
            </span>
          )}
          {deployStatus === '검토' && (
            <span className="text-[11px] text-[#6b7280] font-semibold bg-[#eef1f6] border border-[#cbd5e1] px-1.5 py-0.5 rounded-full">검토 중</span>
          )}
        </div>
        <div className={`border rounded-[5px] p-2 flex flex-col gap-1.5 transition-colors ${deployStatus === '완료' ? 'border-[#cbd5e1] bg-[#f0fdf4]' : deployStatus === '검토' ? 'border-[#cbd5e1] bg-[#fafbfc]' : 'border-[#1e3a5f]'}`}>
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="text-[#6b7280] w-20 shrink-0">배포 예정일</span>
            <div className="flex flex-col gap-0.5">
              <input
                type="datetime-local"
                className="border border-[#c4cbd3] rounded px-1 py-0.5 text-[11.5px] focus:outline-none focus:border-[#1e3a5f] disabled:opacity-60 disabled:cursor-not-allowed"
                value={toInputDt(deployDate)}
                onChange={e => setDeployDate(toDisplayDt(e.target.value))}
                disabled={deployStatus === '완료'}
              />
              {deployDate && <span className="text-[11px] text-[#6b7280] pl-0.5">{deployDate}</span>}
            </div>
          </div>
          <textarea
            className="w-full border border-[#c4cbd3] rounded p-1.5 text-[12.5px] text-[#444] resize-none focus:outline-none focus:border-[#1e3a5f] min-h-[56px] placeholder-[#9ca3af] disabled:opacity-60 disabled:cursor-not-allowed"
            placeholder="배포 절차 및 계획을 입력하세요..."
            value={deployPlan}
            onChange={e => setDeployPlan(e.target.value)}
            disabled={deployStatus === '완료'}
          />
          {deployStatus === '필요' && (
            <div className="flex justify-end pt-1">
              <button
                onClick={onRequestReview}
                disabled={!deployDate || !deployPlan.trim()}
                className="text-[11.5px] bg-[#1e3a5f] text-white px-3 py-1 rounded-lg hover:bg-[#1e3a5f] transition-colors font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
              >
                검토 요청
              </button>
            </div>
          )}
          {deployStatus === '검토' && (
            <div className="flex items-center gap-2 pt-0.5 border-t border-[#e0f0ff]">
              <span className="text-[11.5px] text-[#6b7280] mr-auto font-medium">배포 계획 검토 중...</span>
              <button onClick={onRejectDeploy} className="text-[11.5px] bg-[#4b5563] text-white px-3 py-1 rounded-lg hover:bg-[#4a5e72] transition-colors">반려</button>
              <button onClick={onApprove} className="text-[11.5px] bg-[#1e3a5f] text-white px-3 py-1 rounded-lg hover:bg-[#16a34a] transition-colors font-semibold">승인</button>
            </div>
          )}
        </div>
      </div>
      <div className="w-[150px] shrink-0 flex flex-col gap-1">
        <SectionLabel>사후 조치</SectionLabel>
        <div className="border border-[#1e3a5f] rounded-[5px] p-2 flex flex-col gap-1.5">
          {postItems.map((item, i) => (
            <label key={i} className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={postChecks[i]} onChange={() => togglePost(i)} className="accent-[#1e3a5f] w-3 h-3" />
              <span className={`text-[11.5px] leading-tight ${postChecks[i] ? 'text-[#1e3a5f] line-through opacity-70' : 'text-[#444]'}`}>{item}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─────────────────── HISTORY PANEL ─────────────────── */
interface HistoryEntry {
  id: string;
  category: '기본 기록' | '진행 사항' | '테스트' | '배포';
  label: string;
  detail?: string;
  timestamp: string;
  author: string;
  auto: boolean;
}

function HistoryPanel({ task }: { task: Task }) {
  const entries: HistoryEntry[] = [
    { id: 'h1', category: '기본 기록', label: '신규 접수 등록', detail: `요청 유형: ${task.requestType} / ${task.subType}`, timestamp: task.date + ' 09:12:34', author: '시스템', auto: true },
    { id: 'h2', category: '기본 기록', label: '담당자 지정', detail: `담당자: ${task.assignee || '미배정'}`, timestamp: task.date + ' 09:18:05', author: task.assignee || '시스템', auto: true },
    { id: 'h3', category: '기본 기록', label: '요청 유형 재할당', detail: `${task.requestType} → ${task.subType}`, timestamp: task.date + ' 10:03:22', author: '시스템', auto: true },
    { id: 'h4', category: '진행 사항', label: '작업 착수 시작', detail: '담당자가 조치중 변경 사항 확인 및 분석 착수', timestamp: task.date + ' 10:30:00', author: task.assignee || '담당자', auto: false },
    { id: 'h5', category: '진행 사항', label: '변경 계획 작성 완료', detail: '변경 계획 문서 작성 후 검토 요청 제출', timestamp: task.date + ' 11:45:17', author: task.assignee || '담당자', auto: false },
    { id: 'h6', category: '기본 기록', label: '변경 계획 승인', detail: '계획 검토 완료 및 승인 처리', timestamp: task.date + ' 13:22:44', author: '관리자', auto: true },
    { id: 'h7', category: '테스트', label: '테스트 완료', detail: '변경 결과 및 기능 검증 완료, 이상 없음', timestamp: task.date + ' 14:55:30', author: task.assignee || '담당자', auto: false },
    { id: 'h8', category: '배포', label: '배포 예정일 등록', detail: `배포 일시: ${task.estimatedTime || '미정'}`, timestamp: task.date + ' 15:10:00', author: task.assignee || '담당자', auto: false },
    { id: 'h9', category: '배포', label: '배포 계획 승인', detail: '배포 계획 최종 검토 후 승인', timestamp: task.date + ' 16:00:00', author: '관리자', auto: true },
  ];

  const categoryMeta: Record<HistoryEntry['category'], { label: string; color: string; dot: string; bg: string }> = {
    '기본 기록': { label: '기본 기록 이력', color: '#1e3a5f', dot: '#1e3a5f', bg: '#e8eef5' },
    '진행 사항': { label: '진행 사항 이력', color: '#6b7280', dot: '#cbd5e1', bg: '#eef1f6' },
    '테스트':   { label: '테스트 이력',    color: '#1e3a5f', dot: '#cbd5e1', bg: '#eef1f6' },
    '배포':     { label: '배포 이력',      color: '#1e3a5f', dot: '#d8b4fe', bg: '#eef1f6' },
  };

  const ORDER: HistoryEntry['category'][] = ['기본 기록', '진행 사항', '테스트', '배포'];
  const grouped = ORDER.map(cat => ({
    cat,
    meta: categoryMeta[cat],
    items: entries.filter(e => e.category === cat),
  })).filter(g => g.items.length > 0);

  return (
    <div className="flex flex-col gap-3 pb-2">
      {/* 상단 안내 */}
      <div className="flex items-center gap-2 py-1.5 px-2.5 rounded-lg bg-[#f5f7fa] border border-[#eef1f6]">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="8" r="6.5" stroke="#1e3a5f" strokeWidth="1.3"/>
          <path d="M8 5v4l2.5 1.5" stroke="#1e3a5f" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        <span className="text-[11.5px] text-[#4b5563]">요청 처리 전 과정의 변경 이력이 자동으로 기록됩니다.</span>
      </div>

      {grouped.map(({ cat, meta, items }) => (
        <div key={cat} className="flex flex-col gap-1.5">
          {/* 카테고리 헤더 */}
          <div className="flex items-center gap-1.5 px-0.5">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ background: meta.dot }} />
            <span className="text-[11.5px] font-bold" style={{ color: meta.color }}>{meta.label}</span>
            <span className="ml-auto text-[11px] px-1.5 py-0.5 rounded-full font-semibold border" style={{ color: meta.color, background: meta.bg, borderColor: meta.dot + '88' }}>{items.length}건</span>
          </div>

          {/* 타임라인 */}
          <div className="relative pl-3.5 flex flex-col">
            <div className="absolute left-[5px] top-2 bottom-2 w-px bg-[#e5e7eb]" />
            {items.map((entry) => (
              <div key={entry.id} className="relative flex gap-2 pb-2 last:pb-0">
                <div
                  className="shrink-0 w-2.5 h-2.5 rounded-full border-2 border-white mt-1 z-10 shadow-sm"
                  style={{ background: meta.dot }}
                />
                <div className={`flex-1 rounded-lg px-2 py-1.5 border ${entry.auto ? 'bg-[#f8fafc] border-[#e5e7eb]' : 'bg-white border-[#eef1f6]'}`}>
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-[11.5px] font-semibold text-[#1a1f36]">{entry.label}</span>
                    {entry.auto && (
                      <span className="text-[10px] px-1 py-0.5 rounded font-bold leading-none shrink-0" style={{ background: meta.bg, color: meta.color }}>자동</span>
                    )}
                  </div>
                  {entry.detail && (
                    <p className="text-[11.5px] text-[#4b5563] leading-snug mb-1">{entry.detail}</p>
                  )}
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[#9ca3af]">{entry.timestamp}</span>
                    <span className="text-[10px] text-[#6b7280] border border-[#e5e7eb] rounded px-1 py-0.5 bg-[#f8fafc] leading-none">{entry.author}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────────── MAIN MODAL ─────────────────── */
export function TaskDetailModal({ task, onClose, onUpdate, onOpenChat }: TaskDetailModalProps) {
  const [activeView, setActiveView] = useState<SidebarView>('기본 정보');
  const [stepStatuses, setStepStatuses] = useState<Record<Step, StepStatus>>({
    '기본 정보': '완료',
    '담당자 배정': '필요',
    '변경 계획': '필요',
    '테스트': '필요',
    '변경 결과': '필요',
  });
  const [localTask, setLocalTask] = useState(task);
  const [changePlan, setChangePlan] = useState<ChangePlanState>({
    resources: ['WEB서버-01', 'DB서버-02', '스토리지-NAS-03'],
    completionDate: '',
    planDesc: '2025-00-00 발생한 000 오류로 인해서 서비스 이용에 불편을 겪고 있습니다.\n\n빠른 시일 내로 수정 부탁드립니다.',
    rollbackChecks: Array(ROLLBACK_ITEMS.length).fill(false),
    impactChecks: Array(IMPACT_ITEMS.length).fill(false),
    impactLevel: '하 (Low)',
    urgencyLevel: '하 (Low)',
  });
  const [saved, setSaved] = useState(false);
  const [showRollbackAlert, setShowRollbackAlert] = useState(false);

  const handleAssign = (name: string) => {
    const updated = { ...localTask, assignee: name };
    setLocalTask(updated);
    setStepStatuses(prev => ({ ...prev, '담당자 배정': '완료' }));
    onUpdate(task.id, { assignee: name });
  };

  const handleTypeChange = (type: string, sub: string, color: string) => {
    const updated = { ...localTask, requestType: type, subType: sub, typeColor: color };
    setLocalTask(updated);
    onUpdate(task.id, { requestType: type, subType: sub, typeColor: color });
  };

  const handleTestComplete = () => setStepStatuses(prev => ({ ...prev, '테스트': '완료' }));

  const handleReject = () => { onUpdate(task.id, { status: '신규 접수' }); onClose(); };

  const handleSave = () => {
    onUpdate(task.id, { assignee: localTask.assignee, status: localTask.status });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const showApproveFlow = activeView === '변경 계획' && stepStatuses['변경 계획'] === '검토';

  /** 해당 탭이 잠겨있는지 여부 */
  const isStepLocked = (step: Step): boolean => {
    if (step === '변경 계획') return stepStatuses['담당자 배정'] !== '완료';
    if (step === '테스트')   return stepStatuses['변경 계획'] !== '완료';
    if (step === '변경 결과') return stepStatuses['테스트']   !== '완료';
    return false;
  };

  const getStepBg = (step: Step) => {
    if (isStepLocked(step)) return 'bg-[#f5f7fa] border-[#dce3ec] opacity-60 cursor-not-allowed';
    if (step === activeView) return 'bg-[#e8eef5] border-[#1e3a5f]';
    if (stepStatuses[step] === '완료') return 'bg-[#f0fdf4] border-[#cbd5e1]';
    return 'bg-white border-[#e5e7eb]';
  };
  const getStatusColor = (s: StepStatus) => s === '완료' ? 'text-[#1e3a5f]' : s === '검토' ? 'text-[#6b7280]' : 'text-[#dc2626]';
  const getStatusDot   = (s: StepStatus) => s === '완료' ? 'bg-[#1e3a5f]' : s === '검토' ? 'bg-[#6b7280]' : 'bg-[#e5e7eb]';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-xl shadow-2xl flex flex-col"
        style={{ width: 660, maxHeight: '90vh', border: '2px solid #1e3a5f' }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center px-4 py-2 border-b border-[#cbd5e1] bg-[#f5f7fa] shrink-0 gap-2 rounded-t-xl">
          <div className="shrink-0 w-7 h-6 rounded-md flex items-center justify-center border border-[#eef1f6]" style={{ background: localTask.typeColor }}>
            <TypeIcon requestType={localTask.requestType} typeColor={localTask.typeColor} size={15} />
          </div>
          <span className="flex-1 text-[13.5px] text-[#1e3a5f] font-semibold truncate">{localTask.title}</span>
          <span className="shrink-0 text-[11.5px] text-[#6b7280] border border-[#eef1f6] rounded px-1.5 py-0.5 bg-white">
            {localTask.requestType} · {localTask.subType}
          </span>
          <button onClick={onClose} className="ml-1 shrink-0 w-6 h-6 flex items-center justify-center rounded-md hover:bg-[#fee2e2] transition-colors">
            <X size={13} className="text-[#6b7280] hover:text-[#dc2626]" />
          </button>
        </div>

        {/* Body */}
        <div className="flex flex-1 min-h-0">
          {/* Sidebar */}
          <div className="w-[130px] shrink-0 border-r border-dashed border-[#1e3a5f] flex flex-col px-2 py-3">
            {/* 워크플로우 스텝 */}
            <div className="flex flex-col gap-1 flex-1">
              {STEPS.map(step => {
                const locked = isStepLocked(step);
                const isActive = activeView === step;
                return (
                  <button
                    key={step}
                    onClick={() => { if (!locked) setActiveView(step); }}
                    title={
                      step === '변경 계획' && locked ? '담당자 배정 완료 후 활성화됩니다' :
                      step === '테스트'   && locked ? '변경 계획 승인 후 활성화됩니다' :
                      step === '변경 결과' && locked ? '테스트 완료 후 활성화됩니다' : undefined
                    }
                    className={`w-full text-left rounded-lg px-2 py-1.5 flex items-center justify-between border transition-all ${getStepBg(step)}`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {locked
                        ? <Lock size={9} className="text-[#aab8c6] shrink-0" />
                        : <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getStatusDot(stepStatuses[step])}`} />
                      }
                      <span className={`text-[11.5px] font-medium truncate ${locked ? 'text-[#aab8c6]' : 'text-[#1a1f36]'}`}>{step}</span>
                    </div>
                    {locked
                      ? <span className="text-[10px] font-semibold shrink-0 ml-1 text-[#c5d2dc]">잠금</span>
                      : <span className={`text-[10px] font-semibold shrink-0 ml-1 ${getStatusColor(stepStatuses[step])}`}>{stepStatuses[step]}</span>
                    }
                  </button>
                );
              })}
            </div>

            {/* 구분선 */}
            <div className="my-2 border-t border-dashed border-[#cbd5e1]" />

            {/* 변경 이력 탭 (다른 디자인) */}
            <button
              onClick={() => setActiveView('변경 이력')}
              className={`w-full text-left rounded-lg px-2 py-1.5 flex items-center gap-1.5 border transition-all ${
                activeView === '변경 이력'
                  ? 'bg-[#1e1b4b] border-[#1e3a5f] text-white shadow-sm'
                  : 'bg-[#f5f3ff] border-[#cbd5e1] text-[#1e3a5f] hover:bg-[#eef1f6] hover:border-[#a78bfa]'
              }`}
            >
              <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
                <circle cx="8" cy="8" r="6.5" stroke={activeView === '변경 이력' ? '#a5b4fc' : '#1e3a5f'} strokeWidth="1.3"/>
                <path d="M8 4.5v4l2.5 1.5" stroke={activeView === '변경 이력' ? '#a5b4fc' : '#1e3a5f'} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className={`text-[11.5px] font-semibold flex-1 ${activeView === '변경 이력' ? 'text-white' : 'text-[#1e3a5f]'}`}>변경 이력</span>
              <span className={`text-[10px] font-bold px-1 py-0.5 rounded leading-none ${activeView === '변경 이력' ? 'bg-[#1e3a5f] text-[#cbd5e1]' : 'bg-[#eef1f6] text-[#1e3a5f]'}`}>9</span>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0 flex flex-col px-3 py-2.5 overflow-hidden">
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              {activeView === '변경 이력' && <HistoryPanel task={localTask} />}
              {activeView === '기본 정보'  && <BasicInfoPanel task={localTask} onTypeChange={handleTypeChange} />}
              {activeView === '담당자 배정' && <AssigneePanel task={localTask} onAssign={handleAssign} />}
              {activeView === '변경 계획' && !isStepLocked('변경 계획') && (
                <div className="flex flex-col gap-1">
                  <ChangePlanPanel state={changePlan} onChange={setChangePlan} />
                  {!showApproveFlow && stepStatuses['변경 계획'] !== '완료' && (
                    <div className="flex justify-end pt-1">
                      <button onClick={() => setStepStatuses(prev => ({ ...prev, '변경 계획': '검토' }))}
                        className="text-[11.5px] bg-[#1e3a5f] text-white px-3 py-1 rounded-lg hover:bg-[#1e3a5f] transition-colors font-semibold">
                        검토 요청
                      </button>
                    </div>
                  )}
                  {showApproveFlow && (
                    <div className="flex items-center justify-end gap-2 pt-1.5 border-t border-[#e0f0ff]">
                      <span className="text-[11.5px] text-[#6b7280] mr-auto font-medium">변경 계획 검토 중...</span>
                      <button onClick={() => setStepStatuses(prev => ({ ...prev, '변경 계획': '필요' }))}
                        className="text-[11.5px] bg-[#4b5563] text-white px-3 py-1 rounded-lg hover:bg-[#4a5e72] transition-colors">반려</button>
                      <button onClick={() => setStepStatuses(prev => ({ ...prev, '변경 계획': '완료' }))}
                        className="text-[11.5px] bg-[#1e3a5f] text-white px-3 py-1 rounded-lg hover:bg-[#16a34a] transition-colors font-semibold">승인</button>
                    </div>
                  )}
                </div>
              )}
              {activeView === '테스트'   && <TestPanel onComplete={handleTestComplete} />}
              {activeView === '변경 결과' && <ResultPanel task={localTask} deployStatus={stepStatuses['변경 결과']} onRequestReview={() => setStepStatuses(prev => ({ ...prev, '변경 결과': '검토' }))} onApprove={() => setStepStatuses(prev => ({ ...prev, '변경 결과': '완료' }))} onRejectDeploy={() => setStepStatuses(prev => ({ ...prev, '변경 결과': '필요' }))} />}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-[#cbd5e1] bg-[#f5f7fa] shrink-0 rounded-b-xl">
          <button onClick={() => onOpenChat(task.id)} className="flex items-center gap-1.5 text-[12.5px] text-[#1e3a5f] hover:text-[#0f2440] transition-colors">
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M2 3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H5l-3 2.5V3z" fill="#e8eef5" stroke="#1e3a5f" strokeWidth="1.2"/>
            </svg>
            채팅방 열기
          </button>
          <div className="flex gap-2">
            {stepStatuses['변경 결과'] === '완료' ? (
              /* 배포 승인 완료 상태: 오류 버튼(빨강) + 완료 버튼(초록) */
              <>
                <button
                  onClick={() => setShowRollbackAlert(true)}
                  className="flex items-center gap-1.5 bg-[#dc2626] text-white text-[12.5px] font-semibold px-4 py-1.5 rounded-lg hover:bg-[#dc2626] transition-colors shadow-sm"
                >
                  <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2L14 13H2L8 2z" fill="none" stroke="white" strokeWidth="1.4" strokeLinejoin="round"/>
                    <path d="M8 6v4" stroke="white" strokeWidth="1.4" strokeLinecap="round"/>
                    <circle cx="8" cy="11.5" r="0.8" fill="white"/>
                  </svg>
                  오류
                </button>
                <button
                  onClick={() => { onUpdate(task.id, { status: '완료' }); onClose(); }}
                  className="bg-[#1e3a5f] text-white text-[12.5px] font-semibold px-4 py-1.5 rounded-lg hover:bg-[#16a34a] transition-colors shadow-sm flex items-center gap-1"
                >
                  <CheckCircle2 size={12} /> 완료
                </button>
              </>
            ) : (
              /* 일반 상태: 반려 버튼(회색) + 저장 버튼(파랑) */
              <>
                <button onClick={handleReject} className="bg-[#4b5563] text-white text-[12.5px] font-semibold px-4 py-1.5 rounded-lg hover:bg-[#4a5e72] transition-colors">반려</button>
                <button onClick={handleSave} className="bg-[#1e3a5f] text-white text-[12.5px] font-semibold px-4 py-1.5 rounded-lg hover:bg-[#1e3a5f] transition-colors shadow-sm">
                  {saved ? <span className="flex items-center gap-1"><CheckCircle2 size={11} /> 저장됨</span> : '저장'}
                </button>
              </>
            )}
          </div>
        </div>

        {/* ── 롤백 알림 다이얼로그 ── */}
        {showRollbackAlert && (
          <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-black/40 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-2xl border-2 border-[#dc2626] w-[340px] flex flex-col overflow-hidden">
              {/* 헤더 */}
              <div className="flex items-center gap-2 px-4 py-2.5 bg-[#fafbfc] border-b border-[#fecaca]">
                <div className="w-6 h-6 rounded-full bg-[#fee2e2] flex items-center justify-center shrink-0">
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="none">
                    <path d="M8 2L14 13H2L8 2z" fill="none" stroke="#dc2626" strokeWidth="1.5" strokeLinejoin="round"/>
                    <path d="M8 6v3.5" stroke="#dc2626" strokeWidth="1.5" strokeLinecap="round"/>
                    <circle cx="8" cy="11.2" r="0.9" fill="#dc2626"/>
                  </svg>
                </div>
                <span className="text-[13.5px] text-[#dc2626] font-bold">오류 발생 — 즉시 롤백 필요</span>
              </div>
              {/* 본문 */}
              <div className="px-4 py-3.5 flex flex-col gap-3">
                <div className="flex flex-col gap-2 bg-[#fff8f8] border border-[#fecaca] rounded-lg px-3 py-2.5">
                  <p className="text-[13px] text-[#b91c1c] font-semibold">즉시 롤백 계획을 실행하십시오.</p>
                  <ul className="flex flex-col gap-1.5">
                    {[
                      '배포된 소스 코드를 이전 버전으로 즉시 원복하십시오.',
                      'DB 트랜잭션을 롤백하고 변경 전 스냅샷을 복구하십시오.',
                      '설정 파일 및 환경 변수를 변경 전 상태로 되돌리십시오.',
                      '서비스 정상화 후 관계자에게 즉시 공지하십시오.',
                    ].map((msg, i) => (
                      <li key={i} className="flex items-start gap-1.5 text-[12.5px] text-[#7f1d1d] leading-snug">
                        <span className="mt-[3px] w-1.5 h-1.5 rounded-full bg-[#dc2626] shrink-0" />
                        {msg}
                      </li>
                    ))}
                  </ul>
                </div>
                <p className="text-[11.5px] text-[#6b7280] text-center leading-snug">
                  확인 후 창이 닫히며 해당 요청은 <span className="text-[#dc2626] font-semibold">오류 처리</span>됩니다.
                </p>
              </div>
              {/* 푸터 */}
              <div className="flex justify-end gap-2 px-4 pb-3.5">
                <button
                  onClick={() => setShowRollbackAlert(false)}
                  className="text-[12.5px] text-[#4b5563] border border-[#e5e7eb] px-3 py-1.5 rounded-lg hover:bg-[#f5f7fa] transition-colors font-medium"
                >
                  취소
                </button>
                <button
                  onClick={() => { onUpdate(task.id, { status: '오류' }); onClose(); }}
                  className="flex items-center gap-1.5 text-[12.5px] bg-[#dc2626] text-white font-semibold px-4 py-1.5 rounded-lg hover:bg-[#dc2626] transition-colors shadow-sm"
                >
                  <svg width="11" height="11" viewBox="0 0 16 16" fill="none">
                    <path d="M13 5 9 9M3 5c0 3.3 2.7 6 6 6a6 6 0 0 0 4-1.5" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M13 5h-3.5M13 5v3.5" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                  롤백 실행 후 메인으로
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}