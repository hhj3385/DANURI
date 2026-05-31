import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Users, Search, Plus, Upload, Download, Printer, Key, Shield,
  ChevronRight, Mail, Clock, RefreshCw, AlertTriangle,
} from 'lucide-react';
import { userApi, UserSummary } from '../../lib/api';

const GLOBAL_ROLES = ['SuperAdmin', 'GlobalAdmin', 'Operator', 'Auditor', 'Member'] as const;

const recentPermChanges = [
  { ts: '2026-02-24 14:32', actor: '관리자', target: '이영희', before: 'Operator', after: 'GlobalAdmin', scope: 'Global' },
  { ts: '2026-02-23 18:30', actor: '관리자', target: 'temp.intern', before: 'Member',  after: '-',           scope: '계정 삭제' },
  { ts: '2026-02-22 10:11', actor: '정수진', target: '박민수', before: 'Member',   after: 'Operator',   scope: 'Global' },
  { ts: '2026-02-21 09:40', actor: '관리자', target: '최지현', before: 'Engineer', after: 'ProjectAdmin', scope: '보안 프로젝트' },
];

const roleTone: Record<string, { bg: string; text: string }> = {
  SuperAdmin:  { bg: '#fee2e2', text: '#b91c1c' },
  GlobalAdmin: { bg: '#eef1f6', text: '#1e3a5f' },
  Operator:    { bg: '#eef1f6', text: '#1e3a5f' },
  Auditor:     { bg: '#f1f5f9', text: '#475569' },
  Member:      { bg: '#f1f5f9', text: '#475569' },
};
const defaultTone = { bg: '#f1f5f9', text: '#475569' };

export function UserManagement() {
  const [users, setUsers]       = useState<UserSummary[]>([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [query, setQuery]       = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [selected, setSelected] = useState<UserSummary | null>(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.list();
      if (res.data) {
        setUsers(res.data);
        if (!selected && res.data.length > 0) setSelected(res.data[0]);
      } else {
        setError(res.error?.message ?? '사용자 목록을 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  const filtered = useMemo(() => users.filter(u => {
    if (roleFilter !== 'all' && u.globalRole !== roleFilter) return false;
    if (query) {
      const q = query.toLowerCase();
      return [u.displayName, u.email, u.globalRole].some(v => v.toLowerCase().includes(q));
    }
    return true;
  }), [users, roleFilter, query]);

  const stats = useMemo(() => ({
    total: users.length,
    admins: users.filter(u => u.globalRole === 'SuperAdmin' || u.globalRole === 'GlobalAdmin').length,
    operators: users.filter(u => u.globalRole === 'Operator').length,
    members: users.filter(u => u.globalRole === 'Member' || u.globalRole === 'Auditor').length,
  }), [users]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '전체 계정',   value: stats.total,     sub: '테넌트 사용자' },
          { label: '관리자',      value: stats.admins,    sub: 'SuperAdmin / GlobalAdmin' },
          { label: 'Operator',   value: stats.operators, sub: '운영자' },
          { label: 'Member/Auditor', value: stats.members, sub: '일반 / 감사' },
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

      {/* Main split */}
      <div className="flex gap-3 flex-1 min-h-0">

        {/* Left: user table */}
        <div className="flex-1 min-w-0 flex flex-col bg-white rounded border border-[#e5e7eb] overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
            <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
            <span className="text-[13px] font-semibold text-[#1a1f36]">회원 목록</span>
            <Users size={12} className="text-[#6b7280]" />
            <span className="ml-auto text-[11.5px] text-[#6b7280] tabular-nums">{filtered.length} / {users.length}</span>
          </div>

          {/* Toolbar */}
          <div className="px-3 py-2 border-b border-[#e5e7eb] bg-[#fafbfc] flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <Search size={13} className="text-[#1e3a5f]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="이름 · 이메일 · 등급 검색"
                className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af] border-b border-transparent focus:border-[#1e3a5f] py-1"
              />
            </div>

            <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
              className="text-[12px] text-[#1a1f36] bg-white border border-[#cbd5e1] rounded px-2 py-1 hover:border-[#1e3a5f]">
              <option value="all">Global 등급</option>
              {GLOBAL_ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>

            <button
              onClick={fetchUsers}
              className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]"
            >
              <RefreshCw size={11} /> 새로고침
            </button>

            <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-white">
              <Upload size={11} /> 일괄 등록
            </button>
            <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-white">
              <Download size={11} /> CSV
            </button>
            <button onClick={() => window.print()} className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-white">
              <Printer size={11} /> PDF
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
              <Plus size={11} /> 회원 등록
            </button>
          </div>

          {/* Table */}
          <div className="flex-1 overflow-auto">
            {loading ? (
              <div className="flex items-center justify-center h-40 text-[13px] text-[#9ca3af]">불러오는 중...</div>
            ) : error ? (
              <div className="flex flex-col items-center justify-center h-40 gap-2">
                <AlertTriangle size={20} className="text-[#dc2626]" />
                <p className="text-[13px] text-[#4b5563]">{error}</p>
                <button onClick={fetchUsers} className="text-[12px] text-[#3b82f6] hover:underline">다시 시도</button>
              </div>
            ) : (
              <table className="w-full text-[12px]">
                <thead className="bg-[#fafbfc] sticky top-0 z-10">
                  <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
                    <th className="text-left px-3 py-1.5 font-semibold w-36">이름</th>
                    <th className="text-left px-2 py-1.5 font-semibold">이메일</th>
                    <th className="text-left px-2 py-1.5 font-semibold w-28">Global 등급</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="text-center text-[12.5px] text-[#9ca3af] py-10">
                        사용자가 없습니다.
                      </td>
                    </tr>
                  ) : filtered.map(u => {
                    const selectedNow = selected?.id === u.id;
                    const tone = roleTone[u.globalRole] ?? defaultTone;
                    return (
                      <tr
                        key={u.id}
                        onClick={() => setSelected(u)}
                        className={`border-b border-[#f1f5f9] cursor-pointer ${selectedNow ? 'bg-[#eef1f6]' : 'hover:bg-[#fafbfc]'}`}
                      >
                        <td className="px-3 py-1.5">
                          <div className="text-[12.5px] font-medium text-[#1a1f36]">{u.displayName}</div>
                        </td>
                        <td className="px-2 py-1.5 text-[#4b5563] truncate">{u.email}</td>
                        <td className="px-2 py-1.5">
                          <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: tone.bg, color: tone.text }}>
                            {u.globalRole}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right: detail + permission history */}
        <div className="w-[360px] shrink-0 flex flex-col gap-3 min-h-0">

          {/* Detail */}
          <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
              <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36]">회원 상세</span>
              <Shield size={12} className="text-[#6b7280]" />
            </div>
            {selected ? (
              <div className="p-3 space-y-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded bg-[#1e3a5f] text-white flex items-center justify-center font-bold text-[14px]">
                    {selected.displayName[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-bold text-[#1a1f36]">{selected.displayName}</div>
                    <div className="text-[11.5px] text-[#6b7280] truncate">{selected.email}</div>
                  </div>
                </div>
                <Row icon={<Mail size={11} />}   label="이메일"      value={selected.email} />
                <Row icon={<Shield size={11} />} label="Global 등급" value={selected.globalRole} />
                <Row icon={<Clock size={11} />}  label="계정 ID"     value={selected.id.slice(0, 8) + '…'} />

                <div className="pt-2 border-t border-[#e5e7eb] flex items-center gap-1.5">
                  <button className="flex-1 flex items-center justify-center gap-1 text-[11.5px] font-semibold text-[#1e3a5f] border border-[#cbd5e1] rounded py-1 hover:bg-[#f5f7fa]">
                    <Key size={11} /> 비밀번호 초기화
                  </button>
                  <button className="flex-1 flex items-center justify-center gap-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] rounded py-1 hover:bg-[#0f2440]">
                    역할 변경
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-6 text-center text-[12.5px] text-[#9ca3af]">선택된 회원이 없습니다.</div>
            )}
          </div>

          {/* Permission history */}
          <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
              <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36]">최근 권한 변경 이력</span>
            </div>
            <ul className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5">
              {recentPermChanges.map((c, i) => (
                <li key={i} className="rounded border border-[#e5e7eb] px-2.5 py-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-[11px] text-[#6b7280] tabular-nums">{c.ts}</span>
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold bg-[#eef1f6] text-[#1e3a5f]">{c.scope}</span>
                  </div>
                  <div className="text-[12px] text-[#1a1f36]">
                    <span className="font-semibold">{c.actor}</span>
                    <span className="text-[#6b7280]"> → </span>
                    <span className="font-semibold text-[#1e3a5f]">{c.target}</span>
                  </div>
                  <div className="text-[11.5px] text-[#4b5563] mt-0.5 flex items-center gap-1">
                    <span className="text-[#9ca3af]">{c.before}</span>
                    <ChevronRight size={10} className="text-[#cbd5e1]" />
                    <span className="font-semibold text-[#1e3a5f]">{c.after}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-[12px]">
      <span className="flex items-center gap-1.5 text-[#6b7280]">{icon}{label}</span>
      <span className="text-[#1a1f36] font-medium truncate ml-2">{value}</span>
    </div>
  );
}
