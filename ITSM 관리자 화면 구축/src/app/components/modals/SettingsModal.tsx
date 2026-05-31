import React, { useState } from 'react';
import { X, Save, CheckCircle, Plus, Trash2, Pencil, ChevronRight, GripVertical, Check } from 'lucide-react';
import svgPaths from '../../../imports/svg-o1f8xpbr6s';
import { useRequestTypes, EditableRequestType } from '../../context/RequestTypeContext';

type SettingSection = 'audit' | 'notification' | 'template' | 'folder' | 'members';

interface SettingsModalProps {
  initialSection?: SettingSection;
  onClose: () => void;
}

const sectionTitles: Record<SettingSection, string> = {
  audit: '감사 로그',
  notification: '알림 설정',
  template: '템플릿 관리',
  folder: '카테고리 설정',
  members: '멤버 관리',
};

/* ── 감사 로그 ── */
function AuditSection() {
  const logs = [
    { id: '1', user: '관리자', action: 'EVT-001 상태 변경 (신규 접수)', time: '2026-02-24 09:30:15' },
    { id: '2', user: '김철수', action: 'EVT-002 담당자 배정',           time: '2026-02-24 09:15:42' },
    { id: '3', user: '이영희', action: 'EVT-003 댓글 추가',             time: '2026-02-24 09:00:07' },
    { id: '4', user: '관리자', action: '사용자 박민수 초대',             time: '2026-02-23 17:30:58' },
    { id: '5', user: '박민수', action: 'EVT-005 완료 처리',             time: '2026-02-23 16:00:33' },
  ];
  return (
    <div>
      <p className="text-xs text-[#727272] mb-3">시스템 사용 기록 및 변경 이력을 확인합니다.</p>
      <div className="space-y-1">
        {logs.map(log => (
          <div key={log.id} className="flex items-start gap-3 px-3 py-2.5 rounded-lg hover:bg-[#fafbfc] transition-colors">
            <div className="w-7 h-7 rounded-full bg-[#dee5ef] flex items-center justify-center text-xs font-semibold text-[#1e3a5f] flex-shrink-0">{log.user[0]}</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm text-[#444]">{log.user}</div>
              <div className="text-xs text-[#727272]">{log.action}</div>
            </div>
            <span className="text-xs text-[#adadad] whitespace-nowrap">{log.time}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── 알림 설정 ── */
function NotificationSection() {
  const [settings, setSettings] = useState({
    newTask: true, statusChange: true, assigneeChange: true,
    slaWarning: true, chatMessage: false, systemAlert: true,
  });
  const labels: Record<string, string> = {
    newTask: '신규 요청 접수', statusChange: '상태 변경', assigneeChange: '담당자 변경',
    slaWarning: 'SLA 위반 경고', chatMessage: '채팅 메시지', systemAlert: '시스템 알림',
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-[#727272] mb-3">알림을 받을 항목을 설정합니다.</p>
      {Object.entries(settings).map(([key, val]) => (
        <div key={key} className="flex items-center justify-between px-3 py-2.5 rounded-lg border border-gray-100 hover:bg-[#fafbfc] transition-colors">
          <span className="text-sm text-[#444]">{labels[key]}</span>
          <button
            onClick={() => setSettings(prev => ({ ...prev, [key]: !prev[key as keyof typeof prev] }))}
            className={`relative w-10 h-5 rounded-full transition-colors ${val ? 'bg-[#1e3a5f]' : 'bg-gray-200'}`}
          >
            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${val ? 'translate-x-5' : 'translate-x-0.5'}`} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ── 템플릿 관리 ── */
function TemplateSection() {
  const templates = [
    { id: '1', name: '서비스 요청 기본 양식', type: '서비스 요청', fields: 6 },
    { id: '2', name: '장애 신고 양식', type: '장애', fields: 8 },
    { id: '3', name: '변경 요청 양식', type: '변경', fields: 10 },
  ];
  return (
    <div>
      <p className="text-xs text-[#727272] mb-3">요청 유형별 입력 양식을 관리합니다.</p>
      <div className="space-y-2">
        {templates.map(t => (
          <div key={t.id} className="flex items-center justify-between px-3 py-3 rounded-lg border border-gray-100 hover:bg-[#fafbfc] transition-colors">
            <div>
              <div className="text-sm font-medium text-[#444]">{t.name}</div>
              <div className="text-xs text-[#727272]">{t.type} · 필드 {t.fields}개</div>
            </div>
            <button className="text-xs text-[#1e3a5f] hover:text-[#1e3a5f] transition-colors px-2 py-1 border border-[#1e3a5f] rounded-lg">편집</button>
          </div>
        ))}
        <button className="w-full py-2.5 text-sm text-[#1e3a5f] border border-dashed border-[#1e3a5f] rounded-lg hover:bg-[#f5f7fa] transition-colors">
          + 새 템플릿 추가
        </button>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────
   ── 카테고리 설정 (TWO-DEPTH 편집기) ──
   ───────────────────────────────────────────────────────── */

/* 미리 정의된 테마 색상 팔레트 */
const COLOR_PRESETS = [
  { color: '#dee5ef', iconColor: '#1e3a5f', label: '파랑' },
  { color: '#ffe4e4', iconColor: '#dc2626', label: '빨강' },
  { color: '#fff3e0', iconColor: '#6b7280', label: '주황' },
  { color: '#eef1f6', iconColor: '#1e3a5f', label: '보라' },
  { color: '#e8f5e9', iconColor: '#1e3a5f', label: '초록' },
  { color: '#fde8ff', iconColor: '#1e3a5f', label: '자주' },
  { color: '#eef1f6', iconColor: '#ca8a04', label: '노랑' },
  { color: '#e0f2fe', iconColor: '#0284c7', label: '하늘' },
  { color: '#fce7f3', iconColor: '#db2777', label: '분홍' },
  { color: '#f1f5f9', iconColor: '#64748b', label: '회색' },
];

interface EditingSubType {
  original: string | null; // null = new
  label: string;
  description: string;
}

interface EditingType {
  original: string | null; // null = new
  label: string;
  color: string;
  iconColor: string;
}

function FolderSection() {
  const { typeTree, addType, removeType, updateType, addSubType, removeSubType, updateSubType } = useRequestTypes();

  /* 선택된 유형 */
  const [selectedTypeLabel, setSelectedTypeLabel] = useState<string | null>(typeTree[0]?.label ?? null);
  const selectedType = typeTree.find(t => t.label === selectedTypeLabel) ?? null;

  /* 유형 편집 폼 */
  const [editingType, setEditingType] = useState<EditingType | null>(null);
  /* 세부유형 편집 폼 */
  const [editingSub, setEditingSub] = useState<EditingSubType | null>(null);

  /* 삭제 확인 */
  const [confirmDeleteType, setConfirmDeleteType]   = useState<string | null>(null);
  const [confirmDeleteSub,  setConfirmDeleteSub]    = useState<string | null>(null);

  /* ── 유형 저장 ── */
  const saveType = () => {
    if (!editingType) return;
    const label = editingType.label.trim();
    if (!label) return;
    if (editingType.original === null) {
      // 신규
      addType(label, editingType.color, editingType.iconColor);
      setSelectedTypeLabel(label);
    } else {
      updateType(editingType.original, {
        label,
        color: editingType.color,
        iconColor: editingType.iconColor,
      });
      if (selectedTypeLabel === editingType.original) setSelectedTypeLabel(label);
    }
    setEditingType(null);
  };

  /* ── 세부유형 저장 ── */
  const saveSub = () => {
    if (!editingSub || !selectedTypeLabel) return;
    const label = editingSub.label.trim();
    if (!label) return;
    if (editingSub.original === null) {
      addSubType(selectedTypeLabel, { label, description: editingSub.description.trim() });
    } else {
      updateSubType(selectedTypeLabel, editingSub.original, {
        label,
        description: editingSub.description.trim(),
      });
    }
    setEditingSub(null);
  };

  return (
    <div className="flex gap-0 h-full">
      {/* ── LEFT: 유형 목록 ── */}
      <div className="w-[200px] shrink-0 border-r border-[#e5e7eb] flex flex-col h-full">
        <div className="px-3 py-2.5 border-b border-[#e5e7eb] bg-[#fafbfc] flex items-center justify-between shrink-0">
          <span className="text-[12.5px] font-bold text-[#1a1f36] uppercase tracking-wide">요청 유형</span>
          <button
            onClick={() => setEditingType({ original: null, label: '', color: COLOR_PRESETS[0].color, iconColor: COLOR_PRESETS[0].iconColor })}
            className="flex items-center gap-0.5 text-[11.5px] text-[#1e3a5f] hover:text-[#0f2440] font-semibold transition-colors"
          >
            <Plus size={11} /> 추가
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-1">
          {typeTree.map(t => (
            <button
              key={t.label}
              onClick={() => { setSelectedTypeLabel(t.label); setEditingSub(null); setConfirmDeleteSub(null); }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 text-left transition-colors group ${
                selectedTypeLabel === t.label ? 'bg-[#e8eef5]' : 'hover:bg-[#f5f7fa]'
              }`}
            >
              {/* 색상 도트 */}
              <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/60 shadow-sm" style={{ background: t.iconColor }} />
              <span className={`flex-1 text-[13px] font-medium truncate ${selectedTypeLabel === t.label ? 'text-[#1e3a5f]' : 'text-[#1a1f36]'}`}>
                {t.label}
              </span>
              <span className="text-[11px] text-[#9ca3af] shrink-0">{t.subTypes.length}개</span>
              {selectedTypeLabel === t.label && <ChevronRight size={11} className="text-[#1e3a5f] shrink-0" />}
            </button>
          ))}
        </div>
      </div>

      {/* ── RIGHT: 세부유형 목록 or 편집 폼 ── */}
      <div className="flex-1 flex flex-col h-full overflow-hidden">

        {/* 유형 편집 폼 (신규 or 수정) */}
        {editingType !== null ? (
          <div className="flex-1 overflow-y-auto px-5 py-4">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-[13.5px] font-semibold text-[#1a1f36]">
                {editingType.original ? '유형 수정' : '새 유형 추가'}
              </span>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[12.5px] font-semibold text-[#4b5563] mb-1.5">유형명 *</label>
                <input
                  type="text"
                  className="w-full border border-[#cbd5e1] rounded-lg px-3 py-2 text-[13px] text-[#1a1f36] focus:outline-none focus:border-[#1e3a5f] placeholder-[#9ca3af]"
                  placeholder="예: 서비스 요청"
                  value={editingType.label}
                  onChange={e => setEditingType(prev => prev ? { ...prev, label: e.target.value } : null)}
                  autoFocus
                  onKeyDown={e => { if (e.key === 'Enter') saveType(); }}
                />
              </div>

              <div>
                <label className="block text-[12.5px] font-semibold text-[#4b5563] mb-2">색상 테마</label>
                <div className="grid grid-cols-5 gap-2">
                  {COLOR_PRESETS.map(preset => (
                    <button
                      key={preset.label}
                      onClick={() => setEditingType(prev => prev ? { ...prev, color: preset.color, iconColor: preset.iconColor } : null)}
                      className={`flex flex-col items-center gap-1 p-2 rounded-lg border-2 transition-all ${
                        editingType.iconColor === preset.iconColor
                          ? 'border-[#1e3a5f] bg-[#f5f7fa]'
                          : 'border-transparent hover:border-[#cbd5e1]'
                      }`}
                    >
                      <span className="w-6 h-6 rounded-full border border-white shadow-sm" style={{ background: preset.iconColor }} />
                      <span className="text-[11px] text-[#6b7280]">{preset.label}</span>
                    </button>
                  ))}
                </div>
                {/* 미리보기 */}
                <div className="mt-3 px-3 py-2 rounded-lg border border-[#e5e7eb] flex items-center gap-2" style={{ background: editingType.color }}>
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: editingType.iconColor }} />
                  <span className="text-[13px] font-medium" style={{ color: editingType.iconColor }}>
                    {editingType.label || '유형명 미리보기'}
                  </span>
                </div>
              </div>

              {/* 수정 시 삭제 */}
              {editingType.original && (
                <div className="pt-2 border-t border-[#eef1f6]">
                  {confirmDeleteType === editingType.original ? (
                    <div className="flex items-center gap-2 text-[12.5px]">
                      <span className="text-[#dc2626]">정말 삭제하시겠습니까?</span>
                      <button onClick={() => { removeType(editingType.original!); setEditingType(null); setSelectedTypeLabel(typeTree[0]?.label ?? null); setConfirmDeleteType(null); }}
                        className="bg-[#dc2626] text-white px-2 py-0.5 rounded-md font-semibold hover:bg-[#dc2626]">삭제</button>
                      <button onClick={() => setConfirmDeleteType(null)} className="text-[#6b7280] hover:text-[#1a1f36] px-2 py-0.5 rounded-md border border-[#e5e7eb]">취소</button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmDeleteType(editingType.original!)}
                      className="flex items-center gap-1.5 text-[12.5px] text-[#dc2626] hover:text-[#dc2626] transition-colors">
                      <Trash2 size={12} /> 이 유형 삭제
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2 mt-6">
              <button onClick={saveType}
                className="flex items-center gap-1.5 px-4 py-2 text-[13px] text-white bg-[#1e3a5f] rounded-lg hover:bg-[#1e3a5f] transition-colors font-semibold">
                <Check size={13} /> {editingType.original ? '수정 완료' : '추가'}
              </button>
              <button onClick={() => setEditingType(null)}
                className="px-4 py-2 text-[13px] text-[#4b5563] border border-[#e5e7eb] rounded-lg hover:bg-[#f5f7fa] transition-colors">
                취소
              </button>
            </div>
          </div>

        ) : selectedType ? (
          <>
            {/* 선택된 유형 헤더 */}
            <div className="px-5 py-3 border-b border-[#e5e7eb] bg-[#fafbfc] shrink-0 flex items-center gap-2">
              <span className="w-3 h-3 rounded-full" style={{ background: selectedType.iconColor }} />
              <span className="text-[13.5px] font-semibold text-[#1a1f36] flex-1">{selectedType.label}</span>
              <button
                onClick={() => setEditingType({ original: selectedType.label, label: selectedType.label, color: selectedType.color, iconColor: selectedType.iconColor })}
                className="flex items-center gap-1 text-[11.5px] text-[#1e3a5f] hover:text-[#0f2440] px-2 py-1 rounded-md hover:bg-[#e8eef5] transition-all"
              >
                <Pencil size={10} /> 유형 편집
              </button>
              <span className="text-[11.5px] text-[#9ca3af]">세부유형 {selectedType.subTypes.length}개</span>
            </div>

            {/* 세부유형 목록 */}
            <div className="flex-1 overflow-y-auto">

              {/* 세부유형 편집 폼 인라인 */}
              {editingSub !== null && (
                <div className="mx-4 my-3 p-4 bg-[#fafbfc] border-2 border-[#1e3a5f] rounded-xl">
                  <div className="text-[12.5px] font-bold text-[#1e3a5f] mb-3">
                    {editingSub.original ? '세부 유형 수정' : '새 세부 유형 추가'}
                  </div>
                  <div className="space-y-2.5">
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#4b5563] mb-1">세부 유형명 *</label>
                      <input
                        type="text"
                        autoFocus
                        className="w-full border border-[#cbd5e1] rounded-lg px-2.5 py-1.5 text-[13px] text-[#1a1f36] focus:outline-none focus:border-[#1e3a5f] placeholder-[#9ca3af]"
                        placeholder="예: 접근 권한"
                        value={editingSub.label}
                        onChange={e => setEditingSub(prev => prev ? { ...prev, label: e.target.value } : null)}
                        onKeyDown={e => { if (e.key === 'Enter') saveSub(); }}
                      />
                    </div>
                    <div>
                      <label className="block text-[11.5px] font-semibold text-[#4b5563] mb-1">설명</label>
                      <input
                        type="text"
                        className="w-full border border-[#cbd5e1] rounded-lg px-2.5 py-1.5 text-[12.5px] text-[#1a1f36] focus:outline-none focus:border-[#1e3a5f] placeholder-[#9ca3af]"
                        placeholder="예: SSH / VPN 접근 권한 발급"
                        value={editingSub.description}
                        onChange={e => setEditingSub(prev => prev ? { ...prev, description: e.target.value } : null)}
                        onKeyDown={e => { if (e.key === 'Enter') saveSub(); }}
                      />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <button onClick={saveSub}
                        className="flex items-center gap-1 px-3 py-1.5 text-[12.5px] text-white bg-[#1e3a5f] rounded-lg hover:bg-[#1e3a5f] transition-colors font-semibold">
                        <Check size={11} /> {editingSub.original ? '수정' : '추가'}
                      </button>
                      <button onClick={() => setEditingSub(null)}
                        className="px-3 py-1.5 text-[12.5px] text-[#4b5563] border border-[#e5e7eb] rounded-lg hover:bg-[#f5f7fa] transition-colors">
                        취소
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selectedType.subTypes.length === 0 && editingSub === null ? (
                <div className="flex flex-col items-center justify-center py-10 text-[#9ca3af]">
                  <div className="text-[13.5px] mb-1">세부 유형이 없습니다.</div>
                  <div className="text-[12.5px]">아래 버튼으로 추가해보세요.</div>
                </div>
              ) : (
                <div className="divide-y divide-[#eef1f6]">
                  {selectedType.subTypes.map((sub, idx) => (
                    <div key={sub.label} className="flex items-start gap-2 px-5 py-3 hover:bg-[#fafbfc] group transition-colors">
                      {/* 순서 핸들 (시각적) */}
                      <GripVertical size={14} className="text-[#e5e7eb] mt-0.5 shrink-0 group-hover:text-[#6b7280] cursor-grab" />

                      {/* 번호 */}
                      <span className="text-[12.5px] text-[#9ca3af] w-5 shrink-0 mt-0.5 text-right">{idx + 1}.</span>

                      {/* 내용 */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-semibold text-[#1a1f36]">{sub.label}</span>
                        </div>
                        {sub.description && (
                          <p className="text-[11.5px] text-[#6b7280] mt-0.5 leading-snug">{sub.description}</p>
                        )}
                      </div>

                      {/* 액션 */}
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                        <button
                          onClick={() => { setEditingSub({ original: sub.label, label: sub.label, description: sub.description }); }}
                          className="p-1.5 rounded-md hover:bg-[#e8eef5] text-[#1e3a5f] hover:text-[#1e3a5f] transition-colors"
                          title="수정"
                        >
                          <Pencil size={11} />
                        </button>
                        {confirmDeleteSub === sub.label ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => { removeSubType(selectedTypeLabel!, sub.label); setConfirmDeleteSub(null); }}
                              className="p-1.5 rounded-md bg-[#dc2626] text-white hover:bg-[#dc2626] transition-colors"
                              title="삭제 확인"
                            >
                              <Check size={11} />
                            </button>
                            <button
                              onClick={() => setConfirmDeleteSub(null)}
                              className="p-1.5 rounded-md hover:bg-[#f5f7fa] text-[#6b7280] transition-colors"
                            >
                              <X size={11} />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteSub(sub.label)}
                            className="p-1.5 rounded-md hover:bg-[#fee2e2] text-[#d1d5db] hover:text-[#dc2626] transition-colors"
                            title="삭제"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 세부유형 추가 버튼 */}
            {editingSub === null && (
              <div className="px-5 py-3 border-t border-[#e5e7eb] bg-[#fafbfc] shrink-0">
                <button
                  onClick={() => setEditingSub({ original: null, label: '', description: '' })}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-[12.5px] text-[#1e3a5f] border border-dashed border-[#1e3a5f] rounded-lg hover:bg-[#e8eef5] transition-all font-semibold"
                >
                  <Plus size={12} /> 세부 유형 추가
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-[#9ca3af] text-[13px]">
            좌측에서 유형을 선택하세요.
          </div>
        )}
      </div>
    </div>
  );
}

/* ── 멤버 관리 ── */
function MembersSection() {
  const members = [
    { id: '1', name: '관리자', email: 'admin@example.com', role: '관리자', dept: '전체' },
    { id: '2', name: '김철수', email: 'kimcs@example.com', role: '담당자', dept: '인프라팀' },
    { id: '3', name: '이영희', email: 'leeyh@example.com', role: '담당자', dept: 'ERP팀' },
    { id: '4', name: '박민수', email: 'parkms@example.com', role: '담당자', dept: '데이터팀' },
    { id: '5', name: '정수진', email: 'jungsj@example.com', role: '뷰어', dept: 'IT팀' },
  ];
  return (
    <div>
      <p className="text-xs text-[#727272] mb-3">프로젝트 멤버를 관리합니다.</p>
      <div className="space-y-1.5">
        {members.map(m => (
          <div key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-gray-100 hover:bg-[#fafbfc] transition-colors">
            <div className="w-8 h-8 rounded-full bg-[#ceeaff] flex items-center justify-center text-sm font-semibold text-[#0f2440]">{m.name[0]}</div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-[#444]">{m.name}</div>
              <div className="text-xs text-[#727272]">{m.email}</div>
            </div>
            <span className={`text-xs px-2 py-0.5 rounded-full ${m.role === '관리자' ? 'bg-[#e8d8ff] text-[#1e3a5f]' : m.role === '담당자' ? 'bg-[#ceeaff] text-[#0f2440]' : 'bg-gray-100 text-[#727272]'}`}>
              {m.role}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────────────── MAIN MODAL ─────────────────── */
export function SettingsModal({ initialSection = 'audit', onClose }: SettingsModalProps) {
  const [activeSection, setActiveSection] = useState<SettingSection>(initialSection);
  const [saved, setSaved] = useState(false);
  const isFolderSection = activeSection === 'folder';

  const sections: { key: SettingSection; icon: React.ReactNode }[] = [
    { key: 'audit', icon: (
      <svg viewBox="0 0 32 32" fill="none" className="w-5 h-5">
        <path d={svgPaths.p894dd00} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p4a4c500} stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
        <path d={svgPaths.p327ad600} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    )},
    { key: 'notification', icon: (
      <svg viewBox="0 0 28 28" fill="none" className="w-5 h-5">
        <path d={svgPaths.p970bc80} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p3782d680} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    )},
    { key: 'template', icon: (
      <svg viewBox="0 0 27 27" fill="none" className="w-5 h-5">
        <path d={svgPaths.p3f6a9180} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p2c4f4000} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.pb88d780} stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
      </svg>
    )},
    { key: 'folder', icon: (
      <svg viewBox="0 0 27 27" fill="none" className="w-5 h-5">
        <path d={svgPaths.p2970a580} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p4013500} stroke="currentColor" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    )},
    { key: 'members', icon: (
      <svg viewBox="0 0 28 28" fill="none" className="w-5 h-5">
        <path d={svgPaths.p3fb13a00} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p301aae80} stroke="currentColor" strokeWidth="1.5" />
        <path d={svgPaths.p293f6e00} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p1fd98280} stroke="currentColor" strokeWidth="1.5" />
        <path d={svgPaths.p29e90800} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        <path d={svgPaths.p3973db80} stroke="currentColor" strokeWidth="1.5" />
        <path d={svgPaths.p323ee00} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
      </svg>
    )},
  ];

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl flex overflow-hidden"
        style={{ width: isFolderSection ? 860 : 640, height: isFolderSection ? '82vh' : '75vh', maxHeight: 720 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Sidebar */}
        <div className="w-48 bg-[#fafbfc] border-r border-gray-100 flex flex-col shrink-0">
          <div className="px-4 py-4 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-[#444]">프로젝트 설정</h2>
          </div>
          <nav className="flex-1 py-2">
            {sections.map(s => (
              <button
                key={s.key}
                onClick={() => setActiveSection(s.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                  activeSection === s.key
                    ? 'text-[#1e3a5f] bg-[#dee5ef] font-medium'
                    : 'text-[#727272] hover:text-[#444] hover:bg-[#f5f7fa]'
                }`}
              >
                <span className={activeSection === s.key ? 'text-[#1e3a5f]' : 'text-[#1e3a5f]'}>{s.icon}</span>
                {sectionTitles[s.key]}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col overflow-hidden min-w-0">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <h3 className="text-sm font-semibold text-[#444]">{sectionTitles[activeSection]}</h3>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={16} className="text-gray-400" />
            </button>
          </div>

          <div className={`flex-1 overflow-y-auto ${isFolderSection ? '' : 'px-6 py-4'}`}>
            {activeSection === 'audit'        && <AuditSection />}
            {activeSection === 'notification' && <NotificationSection />}
            {activeSection === 'template'     && <TemplateSection />}
            {activeSection === 'folder'       && <FolderSection />}
            {activeSection === 'members'      && <MembersSection />}
          </div>

          {!isFolderSection && (
            <div className="flex justify-end px-6 py-3 border-t border-gray-100 bg-[#fafbfc] shrink-0">
              <button
                onClick={handleSave}
                className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-[#54afff]/80 rounded-lg hover:bg-[#1e3a5f] transition-colors"
              >
                {saved ? <><CheckCircle size={14} /> 저장됨</> : <><Save size={14} /> 저장</>}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}