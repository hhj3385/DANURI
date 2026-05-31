import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import {
  Inbox, Search, Filter, Download, Printer, Plus,
  ChevronDown, ChevronUp, Star, Pin, ArrowUpDown, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { srApi, SrTicket } from '../../lib/api';
import { REQUEST_TYPE_TREE } from '../data/mockData';

const SR_STATUSES = [
  { value: 'new',          label: '신규 접수' },
  { value: 'assigned',     label: '담당 지정' },
  { value: 'in_progress',  label: '처리중' },
  { value: 'reassign',     label: '재배정' },
  { value: 'resolved',     label: '처리 완료' },
  { value: 'closed',       label: '종결' },
  { value: 'error',        label: '오류' },
  { value: 'ai_pending',   label: 'AI 분류 중' },
  { value: 'unclassified', label: '미분류' },
];

const REQUEST_TYPES = REQUEST_TYPE_TREE.map(t => t.label);

const statusTone: Record<string, { bg: string; text: string }> = {
  ai_pending:   { bg: '#eef1f6', text: '#1e3a5f' },
  unclassified: { bg: '#fef3c7', text: '#92400e' },
  new:          { bg: '#eef1f6', text: '#1e3a5f' },
  assigned:     { bg: '#eef1f6', text: '#1e3a5f' },
  in_progress:  { bg: '#fff7e6', text: '#8a5a00' },
  reassign:     { bg: '#fce7f3', text: '#9d174d' },
  resolved:     { bg: '#e8f1ea', text: '#1f5132' },
  closed:       { bg: '#f1f5f9', text: '#475569' },
  error:        { bg: '#fee2e2', text: '#b91c1c' },
};

const statusLabel: Record<string, string> = {
  ai_pending: 'AI 분류 중', unclassified: '미분류',
  new: '신규 접수', assigned: '담당 지정', in_progress: '처리중',
  reassign: '재배정', resolved: '처리 완료', closed: '종결', error: '오류',
};

const priorityTone: Record<string, { bg: string; text: string }> = {
  high:   { bg: '#fee2e2', text: '#b91c1c' },
  medium: { bg: '#eef1f6', text: '#1e3a5f' },
  low:    { bg: '#f1f5f9', text: '#475569' },
};

const priorityLabel: Record<string, string> = { high: '높음', medium: '중간', low: '낮음' };

type SortKey = 'ticketNo' | 'createdAt' | 'priority' | 'status';

export function SrInbox() {
  const navigate = useNavigate();

  const [tickets, setTickets]       = useState<SrTicket[]>([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');
  const [totalElements, setTotal]   = useState(0);
  const [page, setPage]             = useState(0);
  const PAGE_SIZE = 50;

  const [query, setQuery]           = useState('');
  const [statusFilter, setStatus]   = useState('');
  const [reqType, setReqType]       = useState('');
  const [showFilters, setShowFilters] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortKey, setSortKey]       = useState<SortKey>('createdAt');
  const [sortDir, setSortDir]       = useState<'asc' | 'desc'>('desc');

  const [showCreateModal, setShowCreateModal] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await srApi.list({
        page,
        size: PAGE_SIZE,
        status: statusFilter || undefined,
        category: reqType || undefined,
      });
      if (res.data) {
        setTickets(res.data.content);
        setTotal(res.data.totalElements);
      } else {
        setError(res.error?.message ?? '목록을 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, reqType]);

  useEffect(() => { fetchTickets(); }, [fetchTickets]);

  const filtered = useMemo(() => {
    if (!query) return tickets;
    const q = query.toLowerCase();
    return tickets.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.ticketNo.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q) ||
      (t.requestorName ?? '').toLowerCase().includes(q)
    );
  }, [tickets, query]);

  const sorted = useMemo(() => {
    const arr = [...filtered];
    const dir = sortDir === 'asc' ? 1 : -1;
    arr.sort((a, b) => {
      if (sortKey === 'ticketNo')   return a.ticketNo.localeCompare(b.ticketNo) * dir;
      if (sortKey === 'createdAt')  return a.createdAt.localeCompare(b.createdAt) * dir;
      if (sortKey === 'priority') {
        const ord: Record<string, number> = { high: 0, medium: 1, low: 2 };
        return ((ord[a.priority] ?? 1) - (ord[b.priority] ?? 1)) * dir;
      }
      if (sortKey === 'status') return (a.status ?? '').localeCompare(b.status ?? '') * dir;
      return 0;
    });
    return arr;
  }, [filtered, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('asc'); }
  };

  const toggleSelect = (id: string) =>
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const toggleSelectAll = () =>
    setSelectedIds(prev => prev.length === sorted.length ? [] : sorted.map(t => t.id));
  const allChecked = sorted.length > 0 && selectedIds.length === sorted.length;

  const openCount  = tickets.filter(t => ['new', 'assigned', 'in_progress'].includes(t.status)).length;
  const newCount   = tickets.filter(t => t.status === 'new').length;
  const doneCount  = tickets.filter(t => t.status === 'closed').length;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '전체 SR',   value: totalElements },
          { label: '진행 중',   value: openCount },
          { label: '신규 접수', value: newCount },
          { label: '완료',      value: doneCount },
        ].map(s => (
          <div key={s.label} className="bg-white rounded border border-[#e5e7eb] p-3 flex items-center justify-between">
            <span className="text-[12px] text-[#6b7280] font-semibold">{s.label}</span>
            <span className="text-[24px] font-bold text-[#1e3a5f] tabular-nums leading-none">{s.value}</span>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded border border-[#e5e7eb] shrink-0">
        <div className="px-3 py-2.5 flex items-center gap-2 flex-wrap border-b border-[#e5e7eb]">
          <div className="flex items-center gap-1.5 flex-1 min-w-[260px]">
            <Search size={13} className="text-[#1e3a5f]" />
            <input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="SR 번호 · 제목 · 요청자 · 카테고리 검색"
              className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af] border-b border-transparent focus:border-[#1e3a5f] py-1"
            />
          </div>

          <button
            onClick={() => setShowFilters(s => !s)}
            className={`flex items-center gap-1 px-2 py-1 text-[11.5px] border rounded transition-colors ${
              showFilters ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]' : 'text-[#1e3a5f] border-[#cbd5e1] hover:bg-[#f5f7fa]'
            }`}
          >
            <Filter size={11} /> 필터
            {showFilters ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
          </button>

          <button
            onClick={fetchTickets}
            className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]"
          >
            <RefreshCw size={11} /> 새로고침
          </button>

          <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
            <Download size={11} /> CSV
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
            <Printer size={11} /> PDF
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded"
          >
            <Plus size={11} /> 신규 SR 등록
          </button>
        </div>

        {showFilters && (
          <div className="px-3 py-2.5 flex items-center gap-2 flex-wrap bg-[#fafbfc]">
            <SelectFilter
              label="상태"
              value={statusFilter}
              onChange={v => { setStatus(v); setPage(0); }}
              options={[{ value: '', label: '전체' }, ...SR_STATUSES.map(s => ({ value: s.value, label: s.label }))]}
            />
            <SelectFilter
              label="유형"
              value={reqType}
              onChange={v => { setReqType(v); setPage(0); }}
              options={[{ value: '', label: '전체' }, ...REQUEST_TYPES.map(r => ({ value: r, label: r }))]}
            />
            <span className="ml-auto text-[11.5px] text-[#6b7280] tabular-nums">{sorted.length} / {totalElements} 건</span>
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="px-3 py-2 flex items-center gap-2 bg-[#eef1f6] border-t border-[#e5e7eb]">
            <span className="text-[11.5px] font-semibold text-[#1e3a5f] tabular-nums">{selectedIds.length}건 선택됨</span>
            <button className="text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] bg-white rounded px-2 py-0.5 hover:bg-[#fafbfc]">담당자 일괄 지정</button>
            <button className="text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] bg-white rounded px-2 py-0.5 hover:bg-[#fafbfc]">상태 변경</button>
            <button onClick={() => setSelectedIds([])} className="ml-auto text-[11.5px] text-[#6b7280] hover:text-[#1e3a5f]">선택 해제</button>
          </div>
        )}
      </div>

      {/* 테이블 */}
      <div className="bg-white rounded border border-[#e5e7eb] flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">SR 접수 목록</span>
          <Inbox size={12} className="text-[#6b7280]" />
        </div>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-[13px] text-[#9ca3af]">불러오는 중...</div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2">
              <AlertTriangle size={20} className="text-[#dc2626]" />
              <p className="text-[13px] text-[#4b5563]">{error}</p>
              <button onClick={fetchTickets} className="text-[12px] text-[#3b82f6] hover:underline">다시 시도</button>
            </div>
          ) : (
            <table className="w-full text-[12px]">
              <thead className="bg-[#fafbfc] sticky top-0 z-10">
                <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
                  <th className="px-2 py-1.5 w-8">
                    <input type="checkbox" checked={allChecked} onChange={toggleSelectAll} className="w-3.5 h-3.5 rounded accent-[#1e3a5f]" />
                  </th>
                  <ThSort label="SR 번호"  active={sortKey==='ticketNo'}   dir={sortDir} onClick={() => toggleSort('ticketNo')}   className="w-32" />
                  <th className="text-left px-2 py-1.5 font-semibold">제목 / 카테고리</th>
                  <ThSort label="우선순위" active={sortKey==='priority'}   dir={sortDir} onClick={() => toggleSort('priority')}   className="w-20" />
                  <ThSort label="상태"     active={sortKey==='status'}     dir={sortDir} onClick={() => toggleSort('status')}     className="w-24" />
                  <th className="text-left px-2 py-1.5 font-semibold w-24">담당자</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-24">요청자</th>
                  <ThSort label="접수일시" active={sortKey==='createdAt'}  dir={sortDir} onClick={() => toggleSort('createdAt')}  className="w-36" />
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 ? (
                  <tr><td colSpan={8} className="text-center text-[12.5px] text-[#9ca3af] py-10">해당하는 SR이 없습니다.</td></tr>
                ) : sorted.map(t => {
                  const sTone = statusTone[t.status] ?? statusTone.new;
                  const pTone = priorityTone[t.priority] ?? priorityTone.medium;
                  const selected = selectedIds.includes(t.id);
                  return (
                    <tr
                      key={t.id}
                      onClick={() => navigate(`/sr/${t.id}`)}
                      className={`border-b border-[#f1f5f9] hover:bg-[#f5f7fa] cursor-pointer ${selected ? 'bg-[#eef1f6]' : ''}`}
                    >
                      <td className="px-2 py-1.5" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleSelect(t.id)}
                          className="w-3.5 h-3.5 rounded accent-[#1e3a5f]"
                        />
                      </td>
                      <td className="px-2 py-1.5 font-semibold text-[#1e3a5f] tabular-nums font-mono">{t.ticketNo}</td>
                      <td className="px-2 py-1.5">
                        <div className="text-[12.5px] text-[#1a1f36] truncate font-medium">{t.title}</div>
                        <div className="text-[11px] text-[#6b7280] truncate">
                          {t.category}{t.subCategory ? ` · ${t.subCategory}` : ''}
                        </div>
                      </td>
                      <td className="px-2 py-1.5">
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: pTone.bg, color: pTone.text }}>
                          {priorityLabel[t.priority] ?? t.priority}
                        </span>
                      </td>
                      <td className="px-2 py-1.5">
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: sTone.bg, color: sTone.text }}>
                          {statusLabel[t.status] ?? t.status}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-[#4b5563]">
                        {t.handlerName ?? <span className="text-[#9ca3af]">미배정</span>}
                      </td>
                      <td className="px-2 py-1.5 text-[#4b5563]">{t.requestorName ?? '—'}</td>
                      <td className="px-2 py-1.5 text-[#4b5563] tabular-nums text-[11px]">
                        {t.createdAt ? new Date(t.createdAt).toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* 페이지네이션 */}
        <div className="px-3 py-1.5 border-t border-[#e5e7eb] bg-[#fafbfc] flex items-center justify-between text-[11.5px] text-[#6b7280] shrink-0">
          <span>페이지 {page + 1} · {sorted.length}건 표시 / 전체 {totalElements}건</span>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
              className="px-2 py-0.5 border border-[#cbd5e1] rounded bg-white hover:bg-[#f5f7fa] disabled:opacity-40"
            >‹</button>
            <button className="px-2 py-0.5 border border-[#1e3a5f] bg-[#1e3a5f] text-white rounded">
              {page + 1}
            </button>
            <button
              disabled={(page + 1) * PAGE_SIZE >= totalElements}
              onClick={() => setPage(p => p + 1)}
              className="px-2 py-0.5 border border-[#cbd5e1] rounded bg-white hover:bg-[#f5f7fa] disabled:opacity-40"
            >›</button>
          </div>
        </div>
      </div>

      {/* SR 생성 모달 */}
      {showCreateModal && (
        <CreateSrModal
          onClose={() => setShowCreateModal(false)}
          onCreate={() => { setShowCreateModal(false); fetchTickets(); }}
        />
      )}
    </div>
  );
}

// ── SR 생성 모달 ─────────────────────────────────────────
function CreateSrModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: () => void;
}) {
  const navigate = useNavigate();
  const { REQUEST_TYPE_TREE: types } = { REQUEST_TYPE_TREE };
  const [form, setForm] = useState({
    projectId: '',
    title: '',
    description: '',
    category: '',
    subCategory: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState('');

  const subTypes = REQUEST_TYPE_TREE.find(t => t.label === form.category)?.subTypes ?? [];

  const handleSubmit = async () => {
    if (!form.projectId.trim() || !form.title.trim() || !form.description.trim() || !form.category) {
      setErr('프로젝트 ID, 제목, 설명, 유형은 필수입니다.');
      return;
    }
    setSubmitting(true);
    setErr('');
    try {
      const res = await srApi.create({
        projectId: form.projectId.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category,
        subCategory: form.subCategory || undefined,
      });
      if (res.data) {
        onCreate();
        navigate(`/sr/${res.data.id}`);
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
      <div className="bg-white rounded border border-[#e5e7eb] shadow-xl w-[500px] p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <h3 className="text-[15px] font-bold text-[#1a1f36]">신규 SR 등록</h3>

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
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">제목 <span className="text-[#dc2626]">*</span></span>
          <input
            type="text"
            value={form.title}
            onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="요청 내용을 간결하게 입력하세요"
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">유형 <span className="text-[#dc2626]">*</span></span>
          <select
            value={form.category}
            onChange={e => setForm({ ...form, category: e.target.value, subCategory: '' })}
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none bg-white focus:border-[#3b82f6]"
          >
            <option value="">선택하세요</option>
            {REQUEST_TYPE_TREE.map(t => <option key={t.label} value={t.label}>{t.label}</option>)}
          </select>
        </label>

        {subTypes.length > 0 && (
          <label className="flex flex-col gap-1">
            <span className="text-[11.5px] font-semibold text-[#374151]">세부 유형</span>
            <select
              value={form.subCategory}
              onChange={e => setForm({ ...form, subCategory: e.target.value })}
              className="text-[13px] border border-[#d1d5db] rounded px-3 py-1.5 outline-none bg-white focus:border-[#3b82f6]"
            >
              <option value="">선택하세요 (선택)</option>
              {subTypes.map(s => <option key={s.label} value={s.label}>{s.label}</option>)}
            </select>
          </label>
        )}

        <label className="flex flex-col gap-1">
          <span className="text-[11.5px] font-semibold text-[#374151]">설명 <span className="text-[#dc2626]">*</span></span>
          <textarea
            value={form.description}
            onChange={e => setForm({ ...form, description: e.target.value })}
            placeholder="요청 상세 내용, 영향 범위, 긴급도 등을 기술하세요"
            rows={4}
            className="text-[13px] border border-[#d1d5db] rounded px-3 py-2 resize-none outline-none focus:border-[#3b82f6] focus:ring-1 focus:ring-[#3b82f6]/20"
          />
        </label>

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-1.5 border border-[#d1d5db] text-[12.5px] rounded hover:bg-[#f5f7fa]">
            취소
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-4 py-1.5 bg-[#1e3a5f] text-white text-[12.5px] font-semibold rounded hover:bg-[#0f2440] disabled:opacity-40"
          >
            {submitting ? '등록 중...' : 'SR 등록'}
          </button>
        </div>
      </div>
    </div>
  );
}

function SelectFilter({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="text-[11.5px] text-[#6b7280] font-semibold">{label}</span>
      <select
        value={value}
        onChange={e => onChange(e.target.value)}
        className="text-[12px] text-[#1a1f36] bg-white border border-[#cbd5e1] rounded px-2 py-1 hover:border-[#1e3a5f]"
      >
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}

function ThSort({ label, active, dir, onClick, className }: {
  label: string;
  active: boolean;
  dir: 'asc' | 'desc';
  onClick: () => void;
  className?: string;
}) {
  return (
    <th className={`text-left px-2 py-1.5 font-semibold cursor-pointer select-none ${className ?? ''}`} onClick={onClick}>
      <span className={`inline-flex items-center gap-0.5 ${active ? 'text-[#1e3a5f]' : ''}`}>
        {label}
        <ArrowUpDown size={10} className={active ? (dir === 'asc' ? 'rotate-180' : '') : 'opacity-40'} />
      </span>
    </th>
  );
}
