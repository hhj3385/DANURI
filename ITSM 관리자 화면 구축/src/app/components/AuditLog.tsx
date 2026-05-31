import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FileSearch, Search, Download, Printer, ShieldCheck, RefreshCw,
  UserCog, FileText, Key, LogIn, LogOut, Settings as SettingsIcon, Trash2, Plus, AlertTriangle,
} from 'lucide-react';
import { auditApi, AuditLogEntry } from '../../lib/api';

type ActionKind =
  | 'login' | 'logout' | 'create' | 'update' | 'delete'
  | 'permission' | 'config' | 'approve' | 'reject';

// MASTER_SPEC 감사 액션 → UI 카테고리 매핑
const ACTION_KIND_MAP: Record<string, ActionKind> = {
  TICKET_CREATE:   'create',
  TICKET_COMMENT:  'create',
  STATUS_CHANGE:   'update',
  CHG_CREATE:      'create',
  CHG_RISK_ASSESS: 'update',
  CHG_CAB_SUBMIT:  'update',
  CHG_APPROVE:     'approve',
  CHG_REJECT:      'reject',
  CHG_WORK_LOG:    'update',
  CHG_TEST_RESULT: 'update',
  CHG_CLOSE:       'update',
  CHG_REPLAN:      'update',
  USER_CREATE:     'create',
  USER_UPDATE:     'update',
  USER_DELETE:     'delete',
  PERMISSION_CHANGE: 'permission',
  CONFIG_CHANGE:   'config',
  LOGIN:           'login',
  LOGOUT:          'logout',
};

const KINDS: { key: ActionKind; label: string; icon: React.ReactNode }[] = [
  { key: 'login',      label: '로그인',   icon: <LogIn size={11} /> },
  { key: 'logout',     label: '로그아웃', icon: <LogOut size={11} /> },
  { key: 'create',     label: '생성',     icon: <Plus size={11} /> },
  { key: 'update',     label: '수정',     icon: <FileText size={11} /> },
  { key: 'delete',     label: '삭제',     icon: <Trash2 size={11} /> },
  { key: 'permission', label: '권한',     icon: <Key size={11} /> },
  { key: 'config',     label: '설정',     icon: <SettingsIcon size={11} /> },
  { key: 'approve',    label: '승인',     icon: <ShieldCheck size={11} /> },
  { key: 'reject',     label: '반려',     icon: <UserCog size={11} /> },
];

const kindMeta: Record<ActionKind, { label: string; bg: string; text: string; icon: React.ReactNode }> =
  KINDS.reduce((acc, k) => {
    const tone = k.key === 'delete' || k.key === 'reject'
      ? { bg: '#fee2e2', text: '#b91c1c' }
      : k.key === 'login' || k.key === 'logout' || k.key === 'update'
        ? { bg: '#f1f5f9', text: '#475569' }
        : { bg: '#eef1f6', text: '#1e3a5f' };
    acc[k.key] = { label: k.label, bg: tone.bg, text: tone.text, icon: k.icon };
    return acc;
  }, {} as Record<ActionKind, { label: string; bg: string; text: string; icon: React.ReactNode }>);

const resolveKind = (action: string): ActionKind =>
  ACTION_KIND_MAP[action] ?? 'config';

const formatTs = (iso: string) => {
  try {
    return new Date(iso).toLocaleString('ko-KR', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
  } catch { return iso; }
};

const formatTarget = (entry: AuditLogEntry) => {
  const parts = [entry.targetType, entry.targetId?.slice(0, 8)].filter(Boolean);
  return parts.join('/') || '—';
};

const formatDetail = (entry: AuditLogEntry) => {
  if (!entry.detail) return '—';
  try {
    const parsed = JSON.parse(entry.detail);
    return Object.entries(parsed)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' · ');
  } catch { return entry.detail; }
};

export function AuditLog() {
  const [entries, setEntries]   = useState<AuditLogEntry[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(0);
  const PAGE_SIZE = 30;

  const [query, setQuery]             = useState('');
  const [kindFilter, setKindFilter]   = useState<ActionKind | 'all'>('all');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await auditApi.list({ page, size: PAGE_SIZE });
      if (res.data) {
        setEntries(res.data.content);
        setTotal(res.data.totalElements);
      } else {
        setError(res.error?.message ?? '감사 로그를 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  const filtered = useMemo(() => entries.filter(e => {
    const kind = resolveKind(e.action);
    if (kindFilter !== 'all' && kind !== kindFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return [e.actorName, e.action, e.targetType ?? '', e.ipAddress ?? '', formatDetail(e)]
        .some(v => v.toLowerCase().includes(q));
    }
    return true;
  }), [entries, kindFilter, query]);

  const stats = useMemo(() => ({
    total,
    today: entries.filter(e => {
      const today = new Date().toISOString().slice(0, 10);
      return e.createdAt?.startsWith(today);
    }).length,
  }), [entries, total]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '전체 로그',   value: stats.total,            sub: '누적' },
          { label: '이번 페이지', value: entries.length,          sub: `페이지 ${page + 1}` },
          { label: '오늘 액션',   value: stats.today,             sub: new Date().toLocaleDateString('ko-KR') },
          { label: '현재 필터',   value: filtered.length,         sub: '표시 건수' },
        ].map(s => (
          <div key={s.label} className="bg-white rounded border border-[#e5e7eb] p-3 flex flex-col justify-between">
            <span className="text-[12px] text-[#6b7280] font-semibold">{s.label}</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[26px] font-bold leading-none tabular-nums text-[#1e3a5f]">{s.value}</span>
              <span className="text-[11px] text-[#6b7280]">{s.sub}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div className="bg-white rounded border border-[#e5e7eb] px-3 py-2.5 shrink-0 flex items-center gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 flex-1 min-w-[260px]">
          <Search size={13} className="text-[#1e3a5f]" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="사용자 · 액션 · 대상 · IP · 상세 검색"
            className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af] border-b border-transparent focus:border-[#1e3a5f] py-1"
          />
        </div>

        <select
          value={kindFilter}
          onChange={e => setKindFilter(e.target.value as ActionKind | 'all')}
          className="text-[12px] text-[#1a1f36] bg-white border border-[#cbd5e1] rounded px-2 py-1 hover:border-[#1e3a5f]"
        >
          <option value="all">액션 전체</option>
          {KINDS.map(k => <option key={k.key} value={k.key}>{k.label}</option>)}
        </select>

        <button
          onClick={fetchLogs}
          className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]"
        >
          <RefreshCw size={11} /> 새로고침
        </button>

        <span className="text-[11.5px] text-[#6b7280] tabular-nums">{filtered.length} / {total}</span>

        <div className="ml-auto flex items-center gap-1.5">
          <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
            <Download size={11} /> CSV
          </button>
          <button onClick={() => window.print()} className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
            <Printer size={11} /> PDF
          </button>
        </div>
      </div>

      {/* Log table */}
      <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden flex-1 min-h-0">
        <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">감사 로그 (Append-only)</span>
          <FileSearch size={12} className="text-[#6b7280] ml-0.5" />
          <span className="ml-auto text-[11px] text-[#6b7280]">변경·삭제 불가 · 무결성 보장</span>
        </div>
        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-40 text-[13px] text-[#9ca3af]">불러오는 중...</div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2">
              <AlertTriangle size={20} className="text-[#dc2626]" />
              <p className="text-[13px] text-[#4b5563]">{error}</p>
              <button onClick={fetchLogs} className="text-[12px] text-[#3b82f6] hover:underline">다시 시도</button>
            </div>
          ) : (
            <table className="w-full text-[12px]">
              <thead className="bg-[#fafbfc] sticky top-0">
                <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
                  <th className="text-left px-3 py-1.5 font-semibold w-40 tabular-nums">시각</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-28">사용자</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-28 tabular-nums">IP</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-20">액션</th>
                  <th className="text-left px-2 py-1.5 font-semibold w-32">대상 유형</th>
                  <th className="text-left px-2 py-1.5 font-semibold">상세</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-[12.5px] text-[#9ca3af] py-10">
                      감사 로그가 없습니다.
                    </td>
                  </tr>
                ) : filtered.map(e => {
                  const kind = resolveKind(e.action);
                  const meta = kindMeta[kind];
                  return (
                    <tr key={e.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                      <td className="px-3 py-1.5 text-[#4b5563] tabular-nums">{formatTs(e.createdAt)}</td>
                      <td className="px-2 py-1.5 text-[#1a1f36] font-medium">{e.actorName}</td>
                      <td className="px-2 py-1.5 text-[#4b5563] tabular-nums text-[11px]">{e.ipAddress ?? '—'}</td>
                      <td className="px-2 py-1.5">
                        <span
                          className="inline-flex items-center gap-1 text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                          style={{ background: meta.bg, color: meta.text }}
                        >
                          {meta.icon}{e.action}
                        </span>
                      </td>
                      <td className="px-2 py-1.5 text-[#1e3a5f] font-medium text-[11px]">
                        {e.targetType ?? '—'}
                      </td>
                      <td className="px-2 py-1.5 text-[#4b5563] truncate max-w-[340px]">
                        {formatDetail(e)}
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
          <span>페이지 {page + 1} · 전체 {total}건</span>
          <div className="flex items-center gap-1">
            <button
              disabled={page === 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
              className="px-2 py-0.5 border border-[#cbd5e1] rounded bg-white hover:bg-[#f5f7fa] disabled:opacity-40"
            >‹</button>
            <button className="px-2 py-0.5 border border-[#1e3a5f] bg-[#1e3a5f] text-white rounded">{page + 1}</button>
            <button
              disabled={(page + 1) * PAGE_SIZE >= total}
              onClick={() => setPage(p => p + 1)}
              className="px-2 py-0.5 border border-[#cbd5e1] rounded bg-white hover:bg-[#f5f7fa] disabled:opacity-40"
            >›</button>
          </div>
        </div>
      </div>
    </div>
  );
}
