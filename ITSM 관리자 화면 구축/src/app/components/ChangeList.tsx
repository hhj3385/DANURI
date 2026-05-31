import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Plus, GitBranch, ChevronRight, AlertTriangle, Search } from 'lucide-react';
import { changeApi, ChangeRequest, ChgStatusCode } from '../../lib/api';

// MASTER_SPEC §7.2 CHG 상태 레이블
const CHG_STATUS_LABEL: Record<ChgStatusCode, string> = {
  plan:         '계획',
  risk_assess:  '위험평가',
  cab_pending:  'CAB 대기',
  ecab_pending: 'ECAB 대기',
  replan:       '재계획',
  approved:     '승인',
  in_work:      '작업 중',
  in_test:      '테스트',
  rework:       '재작업',
  deploying:    '배포 중',
  closed:       '종결',
  cancelled:    '취소',
};

const CHG_STATUS_TONE: Record<ChgStatusCode, { bg: string; text: string; border: string }> = {
  plan:         { bg: '#f1f5f9', text: '#475569',  border: '#cbd5e1' },
  risk_assess:  { bg: '#fef3c7', text: '#92400e',  border: '#fde68a' },
  cab_pending:  { bg: '#eef1f6', text: '#1e3a5f',  border: '#c9d3e0' },
  ecab_pending: { bg: '#fee2e2', text: '#b91c1c',  border: '#fca5a5' },
  replan:       { bg: '#fce7f3', text: '#9d174d',  border: '#f9a8d4' },
  approved:     { bg: '#e8f1ea', text: '#1f5132',  border: '#bdd4c1' },
  in_work:      { bg: '#fff7e6', text: '#8a5a00',  border: '#f0d28a' },
  in_test:      { bg: '#eef4ff', text: '#1e40af',  border: '#bfdbfe' },
  rework:       { bg: '#fce7f3', text: '#9d174d',  border: '#f9a8d4' },
  deploying:    { bg: '#e8f1ea', text: '#1f5132',  border: '#bdd4c1' },
  closed:       { bg: '#f1f5f9', text: '#475569',  border: '#cbd5e1' },
  cancelled:    { bg: '#f1f5f9', text: '#6b7280',  border: '#d1d5db' },
};

const RISK_TONE: Record<string, { bg: string; text: string }> = {
  high:   { bg: '#fee2e2', text: '#b91c1c' },
  medium: { bg: '#eef1f6', text: '#1e3a5f' },
  low:    { bg: '#f1f5f9', text: '#475569' },
};

const ROUTING_TONE: Record<string, { bg: string; text: string }> = {
  CAB:  { bg: '#eef1f6', text: '#1e3a5f' },
  ECAB: { bg: '#fee2e2', text: '#b91c1c' },
};

const RISK_LABEL: Record<string, string> = {
  high: '높음', medium: '중간', low: '낮음',
};

const STATUS_FILTERS: Array<{ label: string; value: string }> = [
  { label: '전체', value: '' },
  { label: '계획', value: 'plan' },
  { label: '위험평가', value: 'risk_assess' },
  { label: 'CAB 대기', value: 'cab_pending' },
  { label: 'ECAB 대기', value: 'ecab_pending' },
  { label: '승인', value: 'approved' },
  { label: '작업/테스트', value: 'in_work' },
  { label: '종결', value: 'closed' },
];

function StatusBadge({ status }: { status: ChgStatusCode }) {
  const tone = CHG_STATUS_TONE[status] ?? CHG_STATUS_TONE.plan;
  return (
    <span
      className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold border"
      style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}
    >
      {CHG_STATUS_LABEL[status] ?? status}
    </span>
  );
}

export function ChangeList() {
  const navigate = useNavigate();
  const [changes, setChanges] = useState<ChangeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [query, setQuery] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  useEffect(() => {
    setLoading(true);
    changeApi.list({ status: statusFilter || undefined })
      .then(res => {
        if (res.data) setChanges(res.data.content);
        else setError(res.error?.message ?? '목록을 불러올 수 없습니다.');
      })
      .catch(() => setError('네트워크 오류가 발생했습니다.'))
      .finally(() => setLoading(false));
  }, [statusFilter]);

  const filtered = changes.filter(c =>
    !query || c.title.includes(query) || c.changeNo.includes(query)
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb]">
      {/* 헤더 */}
      <div className="shrink-0 bg-white border-b border-[#e5e7eb] px-5 py-3 flex items-center gap-3">
        <GitBranch size={16} className="text-[#1e3a5f]" />
        <span className="text-[14px] font-bold text-[#1a1f36]">변경 관리</span>
        <span className="text-[12px] text-[#9ca3af] bg-[#f1f5f9] px-2 py-0.5 rounded-full">
          {changes.length}건
        </span>
        <div className="ml-auto flex items-center gap-2">
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af]" />
            <input
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="번호 또는 제목 검색"
              className="pl-7 pr-3 py-1.5 text-[12px] border border-[#d1d5db] rounded outline-none
                         focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20 w-[200px]"
            />
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440]
                       text-white text-[12px] font-semibold rounded transition-colors"
          >
            <Plus size={12} /> 변경 계획 등록
          </button>
        </div>
      </div>

      {/* 상태 필터 탭 */}
      <div className="shrink-0 bg-white border-b border-[#e5e7eb] px-5 flex gap-0.5 overflow-x-auto">
        {STATUS_FILTERS.map(f => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            className={`px-3 py-2 text-[12px] font-medium border-b-2 whitespace-nowrap transition-colors
              ${statusFilter === f.value
                ? 'border-[#1e3a5f] text-[#1e3a5f]'
                : 'border-transparent text-[#6b7280] hover:text-[#1a1f36]'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* 목록 */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading ? (
          <div className="flex items-center justify-center h-40 text-[13px] text-[#9ca3af]">
            불러오는 중...
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <AlertTriangle size={20} className="text-[#dc2626]" />
            <p className="text-[13px] text-[#4b5563]">{error}</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 gap-2">
            <GitBranch size={24} className="text-[#d1d5db]" />
            <p className="text-[13px] text-[#9ca3af]">
              {query ? '검색 결과가 없습니다.' : '등록된 변경 요청이 없습니다.'}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* 테이블 헤더 */}
            <div className="grid grid-cols-[140px_1fr_120px_80px_80px_100px_36px] gap-2 px-3 py-1.5
                            text-[11px] font-semibold text-[#6b7280] uppercase tracking-wide">
              <span>변경 번호</span>
              <span>제목</span>
              <span>유형</span>
              <span>위험도</span>
              <span>라우팅</span>
              <span>상태</span>
              <span />
            </div>

            {filtered.map(c => {
              const riskTone = c.impactLevel ? RISK_TONE[c.impactLevel] : null;
              const routingTone = c.riskRouting ? ROUTING_TONE[c.riskRouting] : null;
              return (
                <button
                  key={c.id}
                  onClick={() => navigate(`/changes/${c.id}`)}
                  className="grid grid-cols-[140px_1fr_120px_80px_80px_100px_36px] gap-2 items-center
                             bg-white border border-[#e5e7eb] hover:border-[#1e3a5f] hover:bg-[#fafbfc]
                             rounded px-3 py-2.5 text-left transition-colors w-full"
                >
                  <span className="text-[12px] font-bold text-[#1e3a5f] font-mono">{c.changeNo}</span>
                  <span className="text-[12.5px] text-[#1a1f36] font-medium truncate">{c.title}</span>
                  <span className="text-[11.5px] text-[#4b5563] truncate">{c.changeType}</span>
                  <span>
                    {riskTone ? (
                      <span
                        className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                        style={{ background: riskTone.bg, color: riskTone.text }}
                      >
                        {RISK_LABEL[c.impactLevel!]}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#d1d5db]">미평가</span>
                    )}
                  </span>
                  <span>
                    {routingTone ? (
                      <span
                        className="text-[10.5px] px-1.5 py-0.5 rounded font-bold"
                        style={{ background: routingTone.bg, color: routingTone.text }}
                      >
                        {c.riskRouting}
                      </span>
                    ) : (
                      <span className="text-[11px] text-[#d1d5db]">—</span>
                    )}
                  </span>
                  <StatusBadge status={c.status} />
                  <ChevronRight size={13} className="text-[#9ca3af] justify-self-center" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 변경 계획 등록 모달 */}
      {showCreateModal && (
        <CreateChangeModal
          onClose={() => setShowCreateModal(false)}
          onCreate={newChange => {
            setChanges(prev => [newChange, ...prev]);
            setShowCreateModal(false);
            navigate(`/changes/${newChange.id}`);
          }}
        />
      )}
    </div>
  );
}

function CreateChangeModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (c: ChangeRequest) => void;
}) {
  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    changeType: '',
    rollbackPlan: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  const changeTypes = [
    '표준 변경', '일반 변경', '긴급 변경', '서비스 변경', '인프라 변경', '보안 변경',
  ];

  const handleSubmit = async () => {
    if (!form.projectId.trim() || !form.title.trim() || !form.description.trim() || !form.changeType) {
      setErr('프로젝트 ID, 제목, 설명, 변경 유형은 필수입니다.');
      return;
    }
    setSubmitting(true);
    setErr('');
    try {
      const res = await changeApi.create({
        projectId: form.projectId.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        changeType: form.changeType,
        rollbackPlan: form.rollbackPlan.trim() || undefined,
      });
      if (res.data) {
        onCreate(res.data);
      } else {
        setErr(res.error?.message ?? '등록에 실패했습니다.');
      }
    } catch {
      setErr('네트워크 오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded border border-[#e5e7eb] shadow-xl w-[520px] p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-[15px] font-bold text-[#1a1f36]">변경 계획 등록</h3>

        {err && (
          <div className="flex items-center gap-2 text-[12.5px] text-[#b91c1c] bg-[#fee2e2] rounded px-3 py-2">
            <AlertTriangle size={13} /> {err}
          </div>
        )}

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">프로젝트 ID <span className="text-[#dc2626]">*</span></span>
          <input
            type="text"
            value={form.projectId}
            onChange={e => setForm({ ...form, projectId: e.target.value })}
            placeholder="UUID 형식"
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none
                       focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">변경 제목 <span className="text-[#dc2626]">*</span></span>
          <input
            type="text"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="변경 내용을 간결하게 설명하세요"
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none
                       focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">변경 유형 <span className="text-[#dc2626]">*</span></span>
          <select
            value={form.changeType}
            onChange={e => setForm({ ...form, changeType: e.target.value })}
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none bg-white
                       focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          >
            <option value="">선택하세요</option>
            {changeTypes.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">변경 설명 <span className="text-[#dc2626]">*</span></span>
          <textarea
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="변경 목적, 범위, 예상 영향을 기술하세요"
            rows={4}
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                       focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">롤백 계획</span>
          <textarea
            value={form.rollbackPlan}
            onChange={e => setForm({ ...form, rollbackPlan: e.target.value })}
            placeholder="변경 실패 시 롤백 절차를 기술하세요 (선택)"
            rows={3}
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                       focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onClose}
            className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]"
          >
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-1.5 bg-[#1e3a5f] text-white text-[12.5px] font-semibold rounded
                       hover:bg-[#0f2440] disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {submitting ? '등록 중...' : '등록'}
          </button>
        </div>
      </div>
    </div>
  );
}
