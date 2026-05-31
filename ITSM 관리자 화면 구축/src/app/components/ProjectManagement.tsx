import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FolderKanban, Search, Plus, Activity, RefreshCw, AlertTriangle,
} from 'lucide-react';
import { projectApi, Project } from '../../lib/api';

export function ProjectManagement() {
  const [projects, setProjects]   = useState<Project[]>([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState('');
  const [query, setQuery]         = useState('');
  const [selected, setSelected]   = useState<Project | null>(null);

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectApi.list();
      if (res.data) {
        setProjects(res.data);
        if (!selected && res.data.length > 0) {
          setSelected(res.data[0]);
        }
      } else {
        setError(res.error?.message ?? '프로젝트 목록을 불러올 수 없습니다.');
      }
    } catch {
      setError('네트워크 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const filtered = useMemo(() => projects.filter(p => {
    if (!query) return true;
    const q = query.toLowerCase();
    return [p.name, p.code].some(v => v.toLowerCase().includes(q));
  }), [projects, query]);

  const stats = useMemo(() => ({
    total: projects.length,
    withKey: projects.filter(p => p.widgetKey != null).length,
  }), [projects]);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '전체 프로젝트', value: stats.total,   sub: '테넌트 수' },
          { label: '위젯 활성',     value: stats.withKey, sub: '위젯 키 발급' },
          { label: '—',            value: '—',           sub: '' },
          { label: '—',            value: '—',           sub: '' },
        ].map((s, i) => (
          <div key={i} className="bg-white rounded border border-[#e5e7eb] p-3 flex flex-col justify-between">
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

        {/* Left: project list */}
        <div className="flex-1 min-w-0 flex flex-col bg-white rounded border border-[#e5e7eb] overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
            <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
            <span className="text-[13px] font-semibold text-[#1a1f36]">프로젝트(테넌트) 목록</span>
            <FolderKanban size={12} className="text-[#6b7280]" />
            <span className="ml-auto text-[11.5px] text-[#6b7280] tabular-nums">{filtered.length} / {projects.length}</span>
          </div>

          {/* Toolbar */}
          <div className="px-3 py-2 border-b border-[#e5e7eb] bg-[#fafbfc] flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <Search size={13} className="text-[#1e3a5f]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="프로젝트 · 코드 검색"
                className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af] border-b border-transparent focus:border-[#1e3a5f] py-1"
              />
            </div>
            <button
              onClick={fetchProjects}
              className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]"
            >
              <RefreshCw size={11} /> 새로고침
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
              <Plus size={11} /> 프로젝트 등록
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
                <button onClick={fetchProjects} className="text-[12px] text-[#3b82f6] hover:underline">다시 시도</button>
              </div>
            ) : (
              <table className="w-full text-[12px]">
                <thead className="bg-[#fafbfc] sticky top-0 z-10">
                  <tr className="border-b border-[#e5e7eb] text-[#6b7280]">
                    <th className="text-left px-3 py-1.5 font-semibold w-28 tabular-nums">코드</th>
                    <th className="text-left px-2 py-1.5 font-semibold">프로젝트명</th>
                    <th className="text-left px-2 py-1.5 font-semibold w-36 tabular-nums">생성일</th>
                    <th className="text-left px-2 py-1.5 font-semibold w-24">위젯 키</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center text-[12.5px] text-[#9ca3af] py-10">
                        프로젝트가 없습니다.
                      </td>
                    </tr>
                  ) : filtered.map(p => {
                    const selectedNow = selected?.id === p.id;
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelected(p)}
                        className={`border-b border-[#f1f5f9] cursor-pointer ${selectedNow ? 'bg-[#eef1f6]' : 'hover:bg-[#fafbfc]'}`}
                      >
                        <td className="px-3 py-1.5 text-[#1e3a5f] font-semibold tabular-nums">{p.code}</td>
                        <td className="px-2 py-1.5">
                          <div className="text-[12.5px] font-medium text-[#1a1f36]">{p.name}</div>
                        </td>
                        <td className="px-2 py-1.5 text-[#4b5563] tabular-nums">
                          {p.createdAt ? new Date(p.createdAt).toLocaleDateString('ko-KR') : '—'}
                        </td>
                        <td className="px-2 py-1.5">
                          {p.widgetKey ? (
                            <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold bg-[#eef1f6] text-[#1e3a5f]">발급됨</span>
                          ) : (
                            <span className="text-[11px] text-[#9ca3af]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Right: project detail */}
        <div className="w-[380px] shrink-0 flex flex-col gap-3 min-h-0">

          {selected ? (
            <>
              {/* Overview */}
              <div className="bg-white rounded border border-[#e5e7eb] overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
                  <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
                  <span className="text-[13px] font-semibold text-[#1a1f36]">{selected.name}</span>
                  <span className="text-[11px] text-[#6b7280] ml-1 tabular-nums">{selected.code}</span>
                </div>
                <div className="p-3 space-y-2 text-[12px]">
                  <Meta label="코드"   value={selected.code} />
                  <Meta label="이름"   value={selected.name} />
                  <Meta label="생성일" value={selected.createdAt ? new Date(selected.createdAt).toLocaleDateString('ko-KR') : '—'} />
                  <Meta label="위젯 키" value={selected.widgetKey ?? '미발급'} />
                </div>
              </div>

              {/* Actions */}
              <div className="bg-white rounded border border-[#e5e7eb] overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
                  <Activity size={12} className="text-[#1e3a5f]" />
                  <span className="text-[13px] font-semibold text-[#1a1f36]">프로젝트 작업</span>
                </div>
                <div className="p-3 flex items-center gap-1.5">
                  <button className="flex-1 text-[11.5px] font-semibold text-[#1e3a5f] border border-[#cbd5e1] rounded py-1 hover:bg-[#f5f7fa]">멤버 초대</button>
                  <button className="flex-1 text-[11.5px] font-semibold text-[#1e3a5f] border border-[#cbd5e1] rounded py-1 hover:bg-[#f5f7fa]">SLA 편집</button>
                  <button className="flex-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] rounded py-1 hover:bg-[#0f2440]">설정 열기</button>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-white rounded border border-[#e5e7eb] flex items-center justify-center h-32 text-[12.5px] text-[#9ca3af]">
              프로젝트를 선택하세요.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[11px] text-[#6b7280] font-semibold">{label}</span>
      <span className="text-[12.5px] text-[#1a1f36] font-medium truncate ml-2 max-w-[220px]">{value}</span>
    </div>
  );
}
