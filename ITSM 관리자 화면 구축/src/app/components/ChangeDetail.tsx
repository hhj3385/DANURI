import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  ArrowLeft, Clock, User, Tag, AlertTriangle, GitBranch,
  ChevronDown, Lock, RefreshCw, ShieldCheck, FileText,
  CheckCircle2, XCircle, BarChart2,
} from 'lucide-react';
import {
  changeApi, ChangeRequest, ChangeStatusLogItem, WorkLogItem,
  CabSessionItem, ChgStatusCode, RiskLevel,
} from '../../lib/api';
import { useAuth } from '../context/AuthContext';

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

const RISK_LABEL: Record<string, string> = {
  high: '높음', medium: '중간', low: '낮음',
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

const LOG_TYPE_LABEL: Record<string, string> = {
  work: '작업', test: '테스트', deploy: '배포', rollback: '롤백',
};

// MASTER_SPEC §7.2 상태 전환 허용 맵 (프론트엔드 검증용)
const ALLOWED_CHG_TRANSITIONS: Record<string, string[]> = {
  plan:         ['risk_assess', 'cancelled'],
  risk_assess:  [],  // cab-submit 액션으로 처리
  cab_pending:  ['approved', 'replan'],
  ecab_pending: ['approved', 'replan'],
  replan:       ['risk_assess', 'cancelled'],
  approved:     [],  // work-log 추가로 in_work 자동 전환
  in_work:      [],  // test-result로 in_test 전환
  in_test:      [],  // test-result로 deploying/rework 전환
  rework:       [],  // test-result로 in_test 전환
  deploying:    ['closed'],
  closed:       [],
  cancelled:    [],
};

function StatusBadge({ status }: { status: ChgStatusCode }) {
  const tone = CHG_STATUS_TONE[status] ?? CHG_STATUS_TONE.plan;
  return (
    <span
      className="inline-flex items-center px-2 py-0.5 rounded text-[12px] font-semibold border"
      style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}
    >
      {CHG_STATUS_LABEL[status] ?? status}
    </span>
  );
}

function StatusLogRow({ log }: { log: ChangeStatusLogItem }) {
  const tone = CHG_STATUS_TONE[log.toStatus as ChgStatusCode] ?? CHG_STATUS_TONE.plan;
  return (
    <div className="flex items-start gap-2.5 py-2 border-b border-[#f0f0f0] last:border-0">
      <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-[#3b82f6] shrink-0 mt-1.5" />
      <div className="flex-1 min-w-0 text-[12px]">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-[#6b7280] tabular-nums">{log.createdAt}</span>
          <span className="text-[#9ca3af]">→</span>
          <span
            className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold border"
            style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}
          >
            {CHG_STATUS_LABEL[log.toStatus as ChgStatusCode] ?? log.toStatus}
          </span>
          {log.loopback && (
            <span className="inline-flex items-center gap-0.5 text-[#d97706] text-[11px]">
              <RefreshCw size={10} /> 루프백
            </span>
          )}
        </div>
        {log.reason && (
          <p className="text-[#6b7280] mt-0.5 leading-relaxed">사유: {log.reason}</p>
        )}
      </div>
    </div>
  );
}

function WorkLogCard({ log }: { log: WorkLogItem }) {
  const typeLabel = LOG_TYPE_LABEL[log.logType] ?? log.logType;
  const typeTone =
    log.logType === 'test' ? { bg: '#eef4ff', text: '#1e40af' } :
    log.logType === 'rollback' ? { bg: '#fee2e2', text: '#b91c1c' } :
    log.logType === 'deploy' ? { bg: '#e8f1ea', text: '#1f5132' } :
    { bg: '#f1f5f9', text: '#475569' };

  return (
    <div className="flex gap-2.5">
      <div className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold bg-[#eef1f6] text-[#1e3a5f]">
        <FileText size={12} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span
            className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
            style={{ background: typeTone.bg, color: typeTone.text }}
          >
            {typeLabel}
          </span>
          <span className="text-[11px] text-[#9ca3af] tabular-nums">{log.createdAt}</span>
        </div>
        <div className="bg-[#f8f9fb] border border-[#e5e7eb] rounded px-3 py-2 text-[12.5px] text-[#374151] leading-relaxed whitespace-pre-wrap">
          {log.content}
        </div>
      </div>
    </div>
  );
}

function CabSessionCard({ session }: { session: CabSessionItem }) {
  const boardTone = ROUTING_TONE[session.boardType] ?? ROUTING_TONE.CAB;
  const statusTone =
    session.status === 'approved' ? { bg: '#e8f1ea', text: '#1f5132' } :
    session.status === 'rejected' ? { bg: '#fee2e2', text: '#b91c1c' } :
    { bg: '#fef3c7', text: '#92400e' };
  const statusLabel =
    session.status === 'approved' ? '승인' :
    session.status === 'rejected' ? '거절' : '대기 중';

  return (
    <div className="border border-[#e5e7eb] rounded p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span
          className="text-[11px] px-1.5 py-0.5 rounded font-bold"
          style={{ background: boardTone.bg, color: boardTone.text }}
        >
          {session.boardType}
        </span>
        <span
          className="text-[11px] px-1.5 py-0.5 rounded font-semibold"
          style={{ background: statusTone.bg, color: statusTone.text }}
        >
          {statusLabel}
        </span>
        <span className="text-[11px] text-[#9ca3af] tabular-nums ml-auto">{session.createdAt}</span>
      </div>
      {session.decisionReason && (
        <p className="text-[12px] text-[#6b7280]">사유: {session.decisionReason}</p>
      )}
      {session.decidedAt && (
        <p className="text-[11px] text-[#9ca3af]">결정 일시: {session.decidedAt}</p>
      )}
    </div>
  );
}

export function ChangeDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [change, setChange] = useState<ChangeRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 위험도 평가 패널
  const [showRiskPanel, setShowRiskPanel] = useState(false);
  const [impactLevel, setImpactLevel] = useState<RiskLevel>('medium');
  const [urgencyLevel, setUrgencyLevel] = useState<RiskLevel>('medium');
  const [riskSubmitting, setRiskSubmitting] = useState(false);

  // 작업 로그
  const [workLogContent, setWorkLogContent] = useState('');
  const [workLogType, setWorkLogType] = useState<string>('work');
  const [workLogSubmitting, setWorkLogSubmitting] = useState(false);

  // 테스트 결과
  const [showTestPanel, setShowTestPanel] = useState(false);
  const [testContent, setTestContent] = useState('');
  const [testSuccess, setTestSuccess] = useState<boolean | null>(null);
  const [testReason, setTestReason] = useState('');
  const [testSubmitting, setTestSubmitting] = useState(false);

  // 상태 전환 (approve/reject/close 등)
  const [showActionMenu, setShowActionMenu] = useState(false);
  const [pendingAction, setPendingAction] = useState<string>('');
  const [actionReason, setActionReason] = useState('');
  const [showReasonModal, setShowReasonModal] = useState(false);
  const [actionSubmitting, setActionSubmitting] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    changeApi.detail(id)
      .then(res => {
        if (res.data) setChange(res.data);
        else setError(res.error?.message ?? '변경 요청을 불러올 수 없습니다.');
      })
      .catch(() => setError('네트워크 오류가 발생했습니다.'))
      .finally(() => setLoading(false));
  }, [id]);

  // 위험도 평가 제출 — risk_routing 자동 계산
  const handleRiskAssess = async () => {
    if (!id) return;
    setRiskSubmitting(true);
    try {
      const res = await changeApi.assessRisk(id, impactLevel, urgencyLevel);
      if (res.data) {
        setChange(res.data);
        setShowRiskPanel(false);
      }
    } finally {
      setRiskSubmitting(false);
    }
  };

  // CAB 제출
  const handleCabSubmit = async () => {
    if (!id) return;
    const res = await changeApi.cabSubmit(id);
    if (res.data) setChange(res.data);
  };

  // 승인/거절/종결
  const handleAction = (action: string) => {
    setShowActionMenu(false);
    const needsReason = ['reject', 'replan'].includes(action);
    if (needsReason) {
      setPendingAction(action);
      setShowReasonModal(true);
    } else {
      executeAction(action, '');
    }
  };

  const executeAction = async (action: string, reason: string) => {
    if (!id) return;
    setActionSubmitting(true);
    try {
      let res;
      if (action === 'approve') res = await changeApi.approve(id, reason);
      else if (action === 'reject') res = await changeApi.reject(id, reason);
      else if (action === 'close') res = await changeApi.close(id);
      else if (action === 'cab-submit') res = await changeApi.cabSubmit(id);

      if (res?.data) setChange(res.data);
    } finally {
      setActionSubmitting(false);
      setShowReasonModal(false);
      setActionReason('');
      setPendingAction('');
    }
  };

  // 작업 로그 추가
  const handleAddWorkLog = async () => {
    if (!id || !workLogContent.trim()) return;
    setWorkLogSubmitting(true);
    try {
      const res = await changeApi.addWorkLog(id, workLogContent.trim(), workLogType);
      if (res.data && change) {
        const newLog = res.data as WorkLogItem;
        setChange({
          ...change,
          workLogs: [...(change.workLogs ?? []), newLog],
        });
        setWorkLogContent('');
      }
    } finally {
      setWorkLogSubmitting(false);
    }
  };

  // 테스트 결과 기록
  const handleTestResult = async () => {
    if (!id || !testContent.trim() || testSuccess === null) return;
    if (!testSuccess && !testReason.trim()) return;
    setTestSubmitting(true);
    try {
      const res = await changeApi.recordTestResult(
        id, testContent.trim(), testSuccess, testSuccess ? undefined : testReason.trim()
      );
      if (res.data) {
        setChange(res.data);
        setShowTestPanel(false);
        setTestContent('');
        setTestSuccess(null);
        setTestReason('');
      }
    } finally {
      setTestSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-[13px] text-[#9ca3af]">
        불러오는 중...
      </div>
    );
  }

  if (error || !change) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <AlertTriangle size={24} className="text-[#dc2626]" />
        <p className="text-[13px] text-[#4b5563]">{error || '변경 요청을 찾을 수 없습니다.'}</p>
        <button onClick={() => navigate(-1)} className="text-[12px] text-[#3b82f6] hover:underline">
          뒤로 가기
        </button>
      </div>
    );
  }

  const statusTone = CHG_STATUS_TONE[change.status] ?? CHG_STATUS_TONE.plan;
  const allowedNext = ALLOWED_CHG_TRANSITIONS[change.status] ?? [];
  const isFinal = change.status === 'closed' || change.status === 'cancelled';
  const isInWork = change.status === 'approved' || change.status === 'in_work' || change.status === 'rework';
  const isInTest = change.status === 'in_work' || change.status === 'in_test';
  const canRiskAssess = change.status === 'plan' || change.status === 'replan';
  const canCabSubmit = change.status === 'risk_assess' && change.riskRouting != null;
  const canApprove = change.status === 'cab_pending' || change.status === 'ecab_pending';

  return (
    <div className="flex-1 overflow-y-auto bg-[#f8f9fb]">
      {/* 상단 바 */}
      <div className="sticky top-0 z-10 bg-white border-b border-[#e5e7eb] px-5 py-2.5 flex items-center gap-3">
        <button
          onClick={() => navigate('/changes')}
          className="flex items-center gap-1.5 text-[12.5px] text-[#6b7280] hover:text-[#1e3a5f]"
        >
          <ArrowLeft size={13} /> 변경 목록
        </button>
        <span className="text-[#d1d5db]">/</span>
        <span className="text-[13px] font-bold text-[#1e3a5f] font-mono">{change.changeNo}</span>

        <div className="ml-auto flex items-center gap-2">
          {/* 위험도 평가 버튼 */}
          {canRiskAssess && (
            <button
              onClick={() => setShowRiskPanel(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#fef3c7] border border-[#fde68a]
                         text-[#92400e] text-[12px] font-semibold rounded transition-colors hover:bg-[#fde68a]"
            >
              <BarChart2 size={12} /> 위험도 평가
            </button>
          )}

          {/* CAB 제출 버튼 */}
          {canCabSubmit && (
            <button
              onClick={handleCabSubmit}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#eef1f6] border border-[#c9d3e0]
                         text-[#1e3a5f] text-[12px] font-semibold rounded transition-colors hover:bg-[#dce4ef]"
            >
              <ShieldCheck size={12} /> {change.riskRouting} 제출
            </button>
          )}

          {/* 승인/거절 버튼 */}
          {canApprove && (
            <>
              <button
                onClick={() => handleAction('approve')}
                disabled={actionSubmitting}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#e8f1ea] border border-[#bdd4c1]
                           text-[#1f5132] text-[12px] font-semibold rounded transition-colors hover:bg-[#bdd4c1] disabled:opacity-40"
              >
                <CheckCircle2 size={12} /> 승인
              </button>
              <button
                onClick={() => handleAction('reject')}
                disabled={actionSubmitting}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#fee2e2] border border-[#fca5a5]
                           text-[#b91c1c] text-[12px] font-semibold rounded transition-colors hover:bg-[#fca5a5] disabled:opacity-40"
              >
                <XCircle size={12} /> 거절
              </button>
            </>
          )}

          {/* 테스트 결과 버튼 */}
          {isInTest && (
            <button
              onClick={() => setShowTestPanel(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#eef4ff] border border-[#bfdbfe]
                         text-[#1e40af] text-[12px] font-semibold rounded transition-colors hover:bg-[#bfdbfe]"
            >
              <CheckCircle2 size={12} /> 테스트 결과
            </button>
          )}

          {/* 기타 상태 전환 */}
          {allowedNext.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowActionMenu(v => !v)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440]
                           text-white text-[12px] font-semibold rounded transition-colors"
              >
                상태 전환 <ChevronDown size={11} />
              </button>
              {showActionMenu && (
                <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7eb] rounded shadow-lg z-20 min-w-[130px]">
                  {allowedNext.map(s => {
                    const tone = CHG_STATUS_TONE[s as ChgStatusCode] ?? CHG_STATUS_TONE.plan;
                    return (
                      <button
                        key={s}
                        onClick={() => handleAction(s)}
                        className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-[#f5f7fa] flex items-center gap-2"
                      >
                        <span className="inline-block w-2 h-2 rounded-full" style={{ background: tone.text }} />
                        {CHG_STATUS_LABEL[s as ChgStatusCode] ?? s}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 종결 버튼 */}
          {change.status === 'deploying' && (
            <button
              onClick={() => handleAction('close')}
              disabled={actionSubmitting}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440]
                         text-white text-[12px] font-semibold rounded disabled:opacity-40"
            >
              종결
            </button>
          )}
        </div>
      </div>

      <div className="max-w-[1200px] mx-auto px-5 py-5 grid grid-cols-[1fr_320px] gap-5">

        {/* 왼쪽: 변경 본문 + 작업 로그 */}
        <div className="flex flex-col gap-4">

          {/* 변경 헤더 */}
          <div className="bg-white border border-[#e5e7eb] rounded p-5">
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <StatusBadge status={change.status} />
              {change.riskRouting && (
                <span
                  className="text-[11.5px] px-2 py-0.5 rounded font-bold"
                  style={{
                    background: ROUTING_TONE[change.riskRouting].bg,
                    color: ROUTING_TONE[change.riskRouting].text,
                  }}
                >
                  {change.riskRouting}
                </span>
              )}
              <span className="text-[11.5px] text-[#9ca3af]">{change.changeType}</span>
            </div>

            <h1 className="text-[16px] font-bold text-[#1a1f36] mb-3">{change.title}</h1>

            <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af] mb-3">
              <Lock size={10} />
              <span>변경 본문은 수정할 수 없습니다.</span>
            </div>

            <div className="bg-[#f8f9fb] border border-[#e5e7eb] rounded px-4 py-3 text-[13px] text-[#374151] leading-relaxed whitespace-pre-wrap">
              {change.description}
            </div>

            {change.rollbackPlan && (
              <div className="mt-3">
                <p className="text-[11.5px] font-semibold text-[#6b7280] mb-1.5">롤백 계획</p>
                <div className="bg-[#fff7e6] border border-[#f0d28a] rounded px-4 py-3 text-[12.5px] text-[#374151] whitespace-pre-wrap">
                  {change.rollbackPlan}
                </div>
              </div>
            )}
          </div>

          {/* 위험도 평가 패널 */}
          {showRiskPanel && (
            <div className="bg-white border border-[#fde68a] rounded p-5">
              <h3 className="text-[13.5px] font-bold text-[#92400e] mb-4 flex items-center gap-2">
                <BarChart2 size={14} /> 이중 위험 평가 (MASTER_SPEC §3.2)
              </h3>
              <p className="text-[12px] text-[#6b7280] mb-4">
                영향도(Impact)와 긴급도(Urgency)를 선택하면 CAB/ECAB 라우팅이 자동 결정됩니다.
              </p>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#374151] mb-1.5">
                    영향도 (Impact)
                  </label>
                  <div className="flex flex-col gap-1.5">
                    {(['high', 'medium', 'low'] as RiskLevel[]).map(v => (
                      <label key={v} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="impact"
                          value={v}
                          checked={impactLevel === v}
                          onChange={() => setImpactLevel(v)}
                          className="accent-[#1e3a5f]"
                        />
                        <span
                          className="text-[11.5px] px-2 py-0.5 rounded font-semibold"
                          style={{ background: RISK_TONE[v].bg, color: RISK_TONE[v].text }}
                        >
                          {RISK_LABEL[v]}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-[#374151] mb-1.5">
                    긴급도 (Urgency)
                  </label>
                  <div className="flex flex-col gap-1.5">
                    {(['high', 'medium', 'low'] as RiskLevel[]).map(v => (
                      <label key={v} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="urgency"
                          value={v}
                          checked={urgencyLevel === v}
                          onChange={() => setUrgencyLevel(v)}
                          className="accent-[#1e3a5f]"
                        />
                        <span
                          className="text-[11.5px] px-2 py-0.5 rounded font-semibold"
                          style={{ background: RISK_TONE[v].bg, color: RISK_TONE[v].text }}
                        >
                          {RISK_LABEL[v]}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* 예상 라우팅 미리보기 */}
              <div className="bg-[#f8f9fb] border border-[#e5e7eb] rounded px-4 py-3 mb-4 flex items-center gap-3">
                <span className="text-[12px] text-[#6b7280]">예상 라우팅:</span>
                {(() => {
                  const routing = computeRiskRouting(impactLevel, urgencyLevel);
                  const tone = ROUTING_TONE[routing];
                  return (
                    <span
                      className="text-[13px] font-bold px-2 py-0.5 rounded"
                      style={{ background: tone.bg, color: tone.text }}
                    >
                      {routing}
                    </span>
                  );
                })()}
                <span className="text-[11.5px] text-[#9ca3af] ml-auto">서버에서 최종 결정됩니다</span>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowRiskPanel(false)}
                  className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]"
                >
                  취소
                </button>
                <button
                  onClick={handleRiskAssess}
                  disabled={riskSubmitting}
                  className="px-4 py-1.5 bg-[#1e3a5f] text-white text-[12.5px] font-semibold rounded
                             hover:bg-[#0f2440] disabled:opacity-40"
                >
                  {riskSubmitting ? '저장 중...' : '위험도 저장'}
                </button>
              </div>
            </div>
          )}

          {/* 작업 로그 */}
          <div className="bg-white border border-[#e5e7eb] rounded overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f5f7fa] border-b border-[#e5e7eb] border-l-[3px] border-l-[#1e3a5f]">
              <FileText size={13} className="text-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36]">작업 로그</span>
              <span className="text-[11.5px] text-[#9ca3af] ml-1">({(change.workLogs ?? []).length})</span>
            </div>

            <div className="p-4 flex flex-col gap-3">
              {(change.workLogs ?? []).length === 0 && (
                <p className="text-[12.5px] text-[#9ca3af] text-center py-4">등록된 작업 로그가 없습니다.</p>
              )}
              {(change.workLogs ?? []).map(log => (
                <WorkLogCard key={log.id} log={log} />
              ))}
            </div>

            {/* 작업 로그 입력 */}
            {!isFinal && isInWork && (
              <div className="px-4 pb-4 border-t border-[#f0f0f0] pt-3">
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    {(['work', 'test', 'deploy', 'rollback'] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => setWorkLogType(t)}
                        className={`text-[11.5px] px-2.5 py-1 rounded border transition-colors font-medium
                          ${workLogType === t
                            ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                            : 'text-[#6b7280] border-[#d1d5db] hover:bg-[#f5f7fa]'}`}
                      >
                        {LOG_TYPE_LABEL[t]}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={workLogContent}
                    onChange={e => setWorkLogContent(e.target.value)}
                    placeholder="작업 내용, 진행 상황, 확인 사항을 입력하세요..."
                    rows={3}
                    className="w-full text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                               focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleAddWorkLog}
                      disabled={!workLogContent.trim() || workLogSubmitting}
                      className="px-4 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440] text-white text-[12.5px]
                                 font-semibold rounded transition-colors disabled:opacity-40"
                    >
                      {workLogSubmitting ? '저장 중...' : '로그 추가'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 테스트 결과 패널 */}
          {showTestPanel && (
            <div className="bg-white border border-[#bfdbfe] rounded p-5">
              <h3 className="text-[13.5px] font-bold text-[#1e40af] mb-4 flex items-center gap-2">
                <CheckCircle2 size={14} /> 테스트 결과 기록
              </h3>
              <div className="flex gap-3 mb-3">
                <button
                  onClick={() => setTestSuccess(true)}
                  className={`flex items-center gap-2 px-4 py-2 rounded border text-[12.5px] font-semibold transition-colors
                    ${testSuccess === true
                      ? 'bg-[#e8f1ea] border-[#bdd4c1] text-[#1f5132]'
                      : 'border-[#d1d5db] text-[#6b7280] hover:bg-[#f5f7fa]'}`}
                >
                  <CheckCircle2 size={13} /> 통과 (→ 배포 중)
                </button>
                <button
                  onClick={() => setTestSuccess(false)}
                  className={`flex items-center gap-2 px-4 py-2 rounded border text-[12.5px] font-semibold transition-colors
                    ${testSuccess === false
                      ? 'bg-[#fee2e2] border-[#fca5a5] text-[#b91c1c]'
                      : 'border-[#d1d5db] text-[#6b7280] hover:bg-[#f5f7fa]'}`}
                >
                  <XCircle size={13} /> 실패 (→ 재작업)
                </button>
              </div>
              <textarea
                value={testContent}
                onChange={e => setTestContent(e.target.value)}
                placeholder="테스트 결과 상세 내용..."
                rows={3}
                className="w-full text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none mb-2
                           focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
              />
              {testSuccess === false && (
                <textarea
                  value={testReason}
                  onChange={e => setTestReason(e.target.value)}
                  placeholder="실패 사유 (필수)..."
                  rows={2}
                  className="w-full text-[13px] border border-[#fca5a5] rounded px-3 py-2 resize-none outline-none mb-2
                             focus:border-[#dc2626] focus:ring-1 focus:ring-[#dc2626]/20"
                />
              )}
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowTestPanel(false)}
                  className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]"
                >
                  취소
                </button>
                <button
                  onClick={handleTestResult}
                  disabled={testSuccess === null || !testContent.trim() || testSubmitting ||
                    (testSuccess === false && !testReason.trim())}
                  className="px-4 py-1.5 bg-[#1e3a5f] text-white text-[12.5px] font-semibold rounded
                             hover:bg-[#0f2440] disabled:opacity-40"
                >
                  {testSubmitting ? '저장 중...' : '결과 저장'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 오른쪽: 메타 + 위험도 + 상태이력 + CAB */}
        <div className="flex flex-col gap-4">

          {/* 메타 정보 */}
          <div className="bg-white border border-[#e5e7eb] rounded p-4 flex flex-col gap-3 text-[12.5px]">
            <p className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider">변경 정보</p>
            <MetaRow icon={<Tag size={12} />} label="번호" value={<span className="font-mono">{change.changeNo}</span>} />
            <MetaRow label="유형" value={change.changeType} />
            <MetaRow icon={<Clock size={12} />} label="등록일" value={change.createdAt} />
            {change.plannedStartAt && (
              <MetaRow icon={<Clock size={12} />} label="시작 예정" value={change.plannedStartAt} />
            )}
            {change.plannedEndAt && (
              <MetaRow icon={<Clock size={12} />} label="종료 예정" value={change.plannedEndAt} />
            )}
          </div>

          {/* 위험도 정보 */}
          {(change.impactLevel || change.urgencyLevel || change.riskRouting) && (
            <div className="bg-white border border-[#e5e7eb] rounded p-4 flex flex-col gap-3">
              <p className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider">위험 평가</p>
              {change.impactLevel && (
                <MetaRow
                  label="영향도"
                  value={
                    <span
                      className="text-[11.5px] px-1.5 py-0.5 rounded font-semibold"
                      style={{ background: RISK_TONE[change.impactLevel].bg, color: RISK_TONE[change.impactLevel].text }}
                    >
                      {RISK_LABEL[change.impactLevel]}
                    </span>
                  }
                />
              )}
              {change.urgencyLevel && (
                <MetaRow
                  label="긴급도"
                  value={
                    <span
                      className="text-[11.5px] px-1.5 py-0.5 rounded font-semibold"
                      style={{ background: RISK_TONE[change.urgencyLevel].bg, color: RISK_TONE[change.urgencyLevel].text }}
                    >
                      {RISK_LABEL[change.urgencyLevel]}
                    </span>
                  }
                />
              )}
              {change.riskRouting && (
                <MetaRow
                  label="라우팅"
                  value={
                    <span
                      className="text-[12px] px-2 py-0.5 rounded font-bold"
                      style={{ background: ROUTING_TONE[change.riskRouting].bg, color: ROUTING_TONE[change.riskRouting].text }}
                    >
                      {change.riskRouting}
                    </span>
                  }
                />
              )}
              <p className="text-[10.5px] text-[#9ca3af]">라우팅은 서버에서 자동 결정됩니다</p>
            </div>
          )}

          {/* CAB 세션 */}
          {(change.cabSessions ?? []).length > 0 && (
            <div className="bg-white border border-[#e5e7eb] rounded overflow-hidden">
              <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f5f7fa] border-b border-[#e5e7eb] border-l-[3px] border-l-[#1e3a5f]">
                <ShieldCheck size={12} className="text-[#1e3a5f]" />
                <span className="text-[12.5px] font-semibold text-[#1a1f36]">CAB 세션</span>
              </div>
              <div className="p-3 flex flex-col gap-2">
                {(change.cabSessions ?? []).map(s => (
                  <CabSessionCard key={s.id} session={s} />
                ))}
              </div>
            </div>
          )}

          {/* 상태 이력 */}
          <div className="bg-white border border-[#e5e7eb] rounded overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f5f7fa] border-b border-[#e5e7eb] border-l-[3px] border-l-[#1e3a5f]">
              <Clock size={12} className="text-[#1e3a5f]" />
              <span className="text-[12.5px] font-semibold text-[#1a1f36]">상태 이력</span>
            </div>
            <div className="px-4 py-2">
              {(change.statusHistory ?? []).length === 0 ? (
                <p className="text-[12px] text-[#9ca3af] py-3">이력 없음</p>
              ) : (
                (change.statusHistory ?? []).map((log, i) => <StatusLogRow key={i} log={log} />)
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 상태 전환 사유 모달 */}
      {showReasonModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded border border-[#e5e7eb] shadow-xl w-[400px] p-5 flex flex-col gap-4">
            <h3 className="text-[14px] font-bold text-[#1a1f36]">
              {pendingAction === 'reject' ? '거절 사유 입력' : '재계획 사유 입력'}
            </h3>
            <p className="text-[12.5px] text-[#6b7280]">감사 로그에 영구 저장됩니다.</p>
            <textarea
              autoFocus
              value={actionReason}
              onChange={e => setActionReason(e.target.value)}
              placeholder="사유를 입력하세요 (필수)..."
              rows={3}
              className="w-full text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                         focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => { setShowReasonModal(false); setActionReason(''); setPendingAction(''); }}
                className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]"
              >
                취소
              </button>
              <button
                onClick={() => executeAction(pendingAction, actionReason)}
                disabled={!actionReason.trim() || actionSubmitting}
                className="px-4 py-1.5 bg-[#b91c1c] text-white text-[12.5px] font-semibold rounded
                           hover:bg-[#991b1b] disabled:opacity-40"
              >
                확인
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// 프론트엔드 미리보기용 (서버 RiskMatrix.compute()와 동일 로직)
function computeRiskRouting(impact: RiskLevel, urgency: RiskLevel): 'CAB' | 'ECAB' {
  const matrix: Record<RiskLevel, Record<RiskLevel, 'CAB' | 'ECAB'>> = {
    high:   { high: 'ECAB', medium: 'ECAB', low: 'CAB' },
    medium: { high: 'ECAB', medium: 'CAB',  low: 'CAB' },
    low:    { high: 'CAB',  medium: 'CAB',  low: 'CAB' },
  };
  return matrix[impact][urgency];
}

function MetaRow({ icon, label, value }: { icon?: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="text-[#9ca3af] mt-0.5 shrink-0">{icon}</span>}
      <span className="text-[#6b7280] shrink-0 w-[60px]">{label}</span>
      <span className="text-[#1a1f36] font-medium flex-1 min-w-0">{value}</span>
    </div>
  );
}
