import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import {
  ArrowLeft, Clock, User, Tag, AlertCircle, MessageSquare,
  ChevronDown, Lock, CheckCircle2, RefreshCw,
} from 'lucide-react';
import { srApi, SrDetail as SrDetailType, SrComment, SrStatusLog } from '../../lib/api';
import { useAuth } from '../context/AuthContext';

// MASTER_SPEC.md §7.1 — SR 상태 전환 허용 맵
const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  new:          ['assigned', 'error'],
  assigned:     ['in_progress', 'reassign', 'error'],
  in_progress:  ['resolved', 'reassign', 'error'],
  reassign:     ['in_progress', 'error'],
  resolved:     ['closed'],
  error:        ['new', 'assigned'],
  ai_pending:   ['new', 'unclassified'],
  unclassified: ['new', 'assigned'],
  closed:       [],
};

const STATUS_LABEL: Record<string, string> = {
  ai_pending:   'AI 분류 중',
  unclassified: '미분류',
  new:          '신규 접수',
  assigned:     '담당 지정',
  in_progress:  '처리중',
  reassign:     '재배정',
  resolved:     '처리 완료',
  closed:       '종결',
  error:        '오류',
};

const STATUS_TONE: Record<string, { bg: string; text: string; border: string }> = {
  ai_pending:   { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' },
  unclassified: { bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  new:          { bg: '#eef1f6', text: '#1e3a5f', border: '#c9d3e0' },
  assigned:     { bg: '#eaf0f7', text: '#1e3a5f', border: '#b8c7d9' },
  in_progress:  { bg: '#fff7e6', text: '#8a5a00', border: '#f0d28a' },
  reassign:     { bg: '#fce7f3', text: '#9d174d', border: '#f9a8d4' },
  resolved:     { bg: '#e8f1ea', text: '#1f5132', border: '#bdd4c1' },
  closed:       { bg: '#f1f5f9', text: '#475569', border: '#cbd5e1' },
  error:        { bg: '#fee2e2', text: '#b91c1c', border: '#fca5a5' },
};

const PRIORITY_LABEL: Record<string, string> = {
  high: '높음', medium: '중간', low: '낮음',
};
const PRIORITY_TONE: Record<string, { bg: string; text: string }> = {
  high:   { bg: '#fee2e2', text: '#b91c1c' },
  medium: { bg: '#eef1f6', text: '#1e3a5f' },
  low:    { bg: '#f1f5f9', text: '#475569' },
};

// ── 댓글 카드 (불변 — 삭제 버튼 없음) ──
function CommentCard({ comment }: { comment: SrComment }) {
  const isSystem = comment.authorName === '시스템';
  return (
    <div className={`flex gap-2.5 ${isSystem ? 'opacity-70' : ''}`}>
      <div className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-bold
        ${isSystem ? 'bg-[#f1f5f9] text-[#6b7280]' : 'bg-[#1e3a5f] text-white'}`}>
        {isSystem ? '⚙' : comment.authorName[0]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 mb-1">
          <span className="text-[12px] font-semibold text-[#1a1f36]">{comment.authorName}</span>
          <span className="text-[11px] text-[#9ca3af] tabular-nums">{comment.createdAt}</span>
          {isSystem && <Lock size={10} className="text-[#9ca3af]" />}
        </div>
        <div className="bg-[#f8f9fb] border border-[#e5e7eb] rounded px-3 py-2 text-[12.5px] text-[#374151] leading-relaxed whitespace-pre-wrap">
          {comment.content}
        </div>
      </div>
    </div>
  );
}

// ── 상태 이력 행 ──
function StatusLogRow({ log }: { log: SrStatusLog }) {
  const tone = STATUS_TONE[log.toStatus] ?? STATUS_TONE.new;
  return (
    <div className="flex items-start gap-2.5 py-2 border-b border-[#f0f0f0] last:border-0">
      <div className="mt-0.5 w-1.5 h-1.5 rounded-full bg-[#3b82f6] shrink-0" />
      <div className="flex-1 min-w-0 text-[12px]">
        <span className="text-[#6b7280] tabular-nums">{log.createdAt}</span>
        <span className="text-[#9ca3af] mx-1.5">→</span>
        <span
          className="inline-flex items-center px-1.5 py-0.5 rounded text-[11px] font-semibold border"
          style={{ background: tone.bg, color: tone.text, borderColor: tone.border }}
        >
          {STATUS_LABEL[log.toStatus] ?? log.toStatus}
        </span>
        {log.isLoopback && (
          <span className="ml-1.5 inline-flex items-center gap-0.5 text-[#d97706] text-[11px]">
            <RefreshCw size={10} /> 루프백
          </span>
        )}
        <span className="text-[#4b5563] ml-1.5">· {log.changedByName}</span>
        {log.reason && <p className="text-[#6b7280] mt-0.5 leading-relaxed">사유: {log.reason}</p>}
      </div>
    </div>
  );
}

export function SrDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ticket, setTicket] = useState<SrDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 댓글 입력
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const commentRef = useRef<HTMLTextAreaElement>(null);

  // 상태 전환
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [statusReason, setStatusReason] = useState('');
  const [pendingStatus, setPendingStatus] = useState('');
  const [showReasonModal, setShowReasonModal] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    srApi.detail(id)
      .then(res => {
        if (res.data) setTicket(res.data);
        else setError(res.error?.message ?? '티켓을 불러올 수 없습니다.');
      })
      .catch(() => setError('네트워크 오류가 발생했습니다.'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleAddComment = async () => {
    if (!comment.trim() || !id) return;
    setSubmitting(true);
    try {
      const res = await srApi.addComment(id, comment.trim());
      if (res.data && ticket) {
        setTicket({ ...ticket, comments: [...ticket.comments, res.data] });
        setComment('');
        commentRef.current?.focus();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const requestStatusChange = (toStatus: string) => {
    setShowStatusMenu(false);
    // 루프백(재배정/재계획)은 사유 필수
    const needsReason = ['reassign', 'error'].includes(toStatus);
    if (needsReason) {
      setPendingStatus(toStatus);
      setShowReasonModal(true);
    } else {
      executeStatusChange(toStatus, '');
    }
  };

  const executeStatusChange = async (toStatus: string, reason: string) => {
    if (!id || !ticket) return;
    try {
      const res = await srApi.changeStatus(id, toStatus, reason || undefined);
      if (res.data && ticket) {
        const newLog: SrStatusLog = {
          id: Date.now().toString(),
          ticketId: id,
          fromStatus: ticket.status,
          toStatus,
          changedById: user?.id ?? '',
          changedByName: user?.displayName ?? '관리자',
          reason: reason || null,
          isLoopback: ['reassign'].includes(toStatus),
          createdAt: new Date().toLocaleString('ko-KR'),
        };
        setTicket({
          ...ticket,
          ...res.data,
          comments: ticket.comments,
          statusHistory: [...ticket.statusHistory, newLog],
        });
      }
    } catch {
      // 오류 처리
    }
    setShowReasonModal(false);
    setStatusReason('');
    setPendingStatus('');
  };

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center text-[13px] text-[#9ca3af]">
        불러오는 중...
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-2">
        <AlertCircle size={24} className="text-[#dc2626]" />
        <p className="text-[13px] text-[#4b5563]">{error || '티켓을 찾을 수 없습니다.'}</p>
        <button onClick={() => navigate(-1)} className="text-[12px] text-[#3b82f6] hover:underline">
          뒤로 가기
        </button>
      </div>
    );
  }

  const statusTone = STATUS_TONE[ticket.status] ?? STATUS_TONE.new;
  const priorityTone = PRIORITY_TONE[ticket.priority] ?? PRIORITY_TONE.medium;
  const allowedNext = ALLOWED_TRANSITIONS[ticket.status] ?? [];

  return (
    <div className="flex-1 overflow-y-auto bg-[#f8f9fb]">
      {/* 상단 바 */}
      <div className="sticky top-0 z-10 bg-white border-b border-[#e5e7eb] px-5 py-2.5 flex items-center gap-3">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1.5 text-[12.5px] text-[#6b7280] hover:text-[#1e3a5f]"
        >
          <ArrowLeft size={13} /> SR 목록
        </button>
        <span className="text-[#d1d5db]">/</span>
        <span className="text-[13px] font-semibold text-[#1e3a5f] font-mono">{ticket.ticketNo}</span>
        <div className="ml-auto flex items-center gap-2">
          {/* 상태 전환 버튼 */}
          <div className="relative">
            <button
              onClick={() => setShowStatusMenu(v => !v)}
              disabled={allowedNext.length === 0}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440]
                         text-white text-[12px] font-semibold rounded transition-colors
                         disabled:opacity-40 disabled:cursor-not-allowed"
            >
              상태 전환 <ChevronDown size={11} />
            </button>
            {showStatusMenu && allowedNext.length > 0 && (
              <div className="absolute right-0 top-full mt-1 bg-white border border-[#e5e7eb] rounded shadow-lg z-20 min-w-[130px]">
                {allowedNext.map(s => {
                  const t = STATUS_TONE[s] ?? STATUS_TONE.new;
                  return (
                    <button
                      key={s}
                      onClick={() => requestStatusChange(s)}
                      className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-[#f5f7fa] flex items-center gap-2"
                    >
                      <span
                        className="inline-block w-2 h-2 rounded-full"
                        style={{ background: t.text }}
                      />
                      {STATUS_LABEL[s] ?? s}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-[1100px] mx-auto px-5 py-5 grid grid-cols-[1fr_300px] gap-5">

        {/* 왼쪽: 티켓 본문 + 댓글 */}
        <div className="flex flex-col gap-4">

          {/* 티켓 헤더 */}
          <div className="bg-white border border-[#e5e7eb] rounded p-5">
            {/* 배지 행 */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <span
                className="inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-semibold border"
                style={{ background: statusTone.bg, color: statusTone.text, borderColor: statusTone.border }}
              >
                {STATUS_LABEL[ticket.status] ?? ticket.status}
              </span>
              <span
                className="inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-semibold"
                style={{ background: priorityTone.bg, color: priorityTone.text }}
              >
                {PRIORITY_LABEL[ticket.priority] ?? ticket.priority}
              </span>
              <span className="text-[11.5px] text-[#9ca3af] font-mono">{ticket.category}</span>
              {ticket.subCategory && (
                <span className="text-[11.5px] text-[#9ca3af]">/ {ticket.subCategory}</span>
              )}
              {ticket.aiLayerUsed && (
                <span className="text-[11px] bg-[#f0f4ff] text-[#3b82f6] px-1.5 py-0.5 rounded border border-[#bfdbfe]">
                  AI Layer {ticket.aiLayerUsed}
                  {ticket.aiConfidence != null && ` · ${Math.round(ticket.aiConfidence * 100)}%`}
                </span>
              )}
            </div>

            {/* 제목 — 불변, 편집 버튼 없음 */}
            <h1 className="text-[16px] font-bold text-[#1a1f36] mb-3 leading-snug">{ticket.title}</h1>

            {/* 불변성 안내 */}
            <div className="flex items-center gap-1.5 text-[11px] text-[#9ca3af] mb-3">
              <Lock size={10} />
              <span>티켓 본문은 수정할 수 없습니다. 내용 추가는 아래 메모를 사용하세요.</span>
            </div>

            {/* 설명 */}
            <div className="bg-[#f8f9fb] border border-[#e5e7eb] rounded px-4 py-3 text-[13px] text-[#374151] leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </div>
          </div>

          {/* 댓글 / 메모 — Append-only */}
          <div className="bg-white border border-[#e5e7eb] rounded overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f5f7fa] border-b border-[#e5e7eb] border-l-[3px] border-l-[#1e3a5f]">
              <MessageSquare size={13} className="text-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36]">메모 · 처리 이력</span>
              <span className="text-[11.5px] text-[#9ca3af] ml-1">({ticket.comments.length})</span>
            </div>

            <div className="p-4 flex flex-col gap-3">
              {ticket.comments.length === 0 && (
                <p className="text-[12.5px] text-[#9ca3af] text-center py-4">등록된 메모가 없습니다.</p>
              )}
              {ticket.comments.map(c => (
                <CommentCard key={c.id} comment={c} />
              ))}
            </div>

            {/* 메모 입력 — closed 상태에서는 비활성 */}
            <div className="px-4 pb-4 border-t border-[#f0f0f0] pt-3">
              {ticket.status === 'closed' ? (
                <div className="flex items-center gap-2 text-[12px] text-[#9ca3af] py-2">
                  <CheckCircle2 size={13} />
                  <span>종결된 티켓에는 메모를 추가할 수 없습니다.</span>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <textarea
                    ref={commentRef}
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="처리 내용, 확인 사항, 추가 정보를 입력하세요..."
                    rows={3}
                    className="w-full text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                               focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20 placeholder:text-[#9ca3af]"
                  />
                  <div className="flex justify-end">
                    <button
                      onClick={handleAddComment}
                      disabled={!comment.trim() || submitting}
                      className="px-4 py-1.5 bg-[#1e3a5f] hover:bg-[#0f2440] text-white text-[12.5px]
                                 font-semibold rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      {submitting ? '저장 중...' : '메모 추가'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 오른쪽: 메타 정보 + 상태 이력 */}
        <div className="flex flex-col gap-4">

          {/* 메타 정보 */}
          <div className="bg-white border border-[#e5e7eb] rounded p-4 flex flex-col gap-3 text-[12.5px]">
            <p className="text-[11px] font-bold text-[#9ca3af] uppercase tracking-wider">티켓 정보</p>
            <MetaRow icon={<Tag size={12} />} label="번호" value={<span className="font-mono">{ticket.ticketNo}</span>} />
            <MetaRow icon={<User size={12} />} label="요청자" value={ticket.requestorName} />
            <MetaRow
              icon={<User size={12} />}
              label="담당자"
              value={ticket.handlerName ?? <span className="text-[#9ca3af]">미배정</span>}
            />
            <MetaRow icon={<Clock size={12} />} label="등록일" value={ticket.createdAt} />
            {ticket.dueAt && (
              <MetaRow icon={<Clock size={12} />} label="SLA 기한" value={ticket.dueAt} />
            )}
            <MetaRow label="프로젝트" value={ticket.projectName} />
            <MetaRow label="경로" value={ticket.source === 'portal' ? '포털' : ticket.source === 'widget' ? '위젯' : 'API'} />
          </div>

          {/* 상태 이력 */}
          <div className="bg-white border border-[#e5e7eb] rounded overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 bg-[#f5f7fa] border-b border-[#e5e7eb] border-l-[3px] border-l-[#1e3a5f]">
              <Clock size={12} className="text-[#1e3a5f]" />
              <span className="text-[12.5px] font-semibold text-[#1a1f36]">상태 이력</span>
            </div>
            <div className="px-4 py-2">
              {ticket.statusHistory.length === 0 ? (
                <p className="text-[12px] text-[#9ca3af] py-3">이력 없음</p>
              ) : (
                ticket.statusHistory.map(log => <StatusLogRow key={log.id} log={log} />)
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
              상태 전환 사유 입력
              <span
                className="ml-2 text-[12px] font-semibold px-2 py-0.5 rounded border inline-flex"
                style={{
                  background: STATUS_TONE[pendingStatus]?.bg ?? '#f1f5f9',
                  color: STATUS_TONE[pendingStatus]?.text ?? '#475569',
                  borderColor: STATUS_TONE[pendingStatus]?.border ?? '#cbd5e1',
                }}
              >
                {STATUS_LABEL[pendingStatus] ?? pendingStatus}
              </span>
            </h3>
            <p className="text-[12.5px] text-[#6b7280]">
              이 전환은 사유 기록이 필요합니다. 감사 로그에 영구 저장됩니다.
            </p>
            <textarea
              autoFocus
              value={statusReason}
              onChange={e => setStatusReason(e.target.value)}
              placeholder="사유를 입력하세요..."
              rows={3}
              className="w-full text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none
                         focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => { setShowReasonModal(false); setStatusReason(''); setPendingStatus(''); }}
                className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]"
              >
                취소
              </button>
              <button
                onClick={() => executeStatusChange(pendingStatus, statusReason)}
                disabled={!statusReason.trim()}
                className="px-4 py-1.5 bg-[#1e3a5f] text-white text-[12.5px] font-semibold rounded
                           hover:bg-[#0f2440] disabled:opacity-40 disabled:cursor-not-allowed"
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

function MetaRow({
  icon, label, value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-2">
      {icon && <span className="text-[#9ca3af] mt-0.5 shrink-0">{icon}</span>}
      <span className="text-[#6b7280] shrink-0 w-[56px]">{label}</span>
      <span className="text-[#1a1f36] font-medium flex-1 min-w-0 break-all">{value}</span>
    </div>
  );
}
