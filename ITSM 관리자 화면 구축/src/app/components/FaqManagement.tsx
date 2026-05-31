import React, { useMemo, useState } from 'react';
import {
  BookOpen, Search, Plus, FileText, Eye, ThumbsUp, ThumbsDown,
  Globe2, Lock, Edit3, Archive, Tag,
} from 'lucide-react';

type DocStatus = '게시' | '검토' | '초안' | '보관';
type DocVisibility = '포털 노출' | '내부 전용';

interface KnowledgeDoc {
  id: string;
  code: string;
  title: string;
  category: string;
  status: DocStatus;
  visibility: DocVisibility;
  author: string;
  updatedAt: string;
  views: number;
  helpful: number;
  notHelpful: number;
  tags: string[];
  preview: string;
}

const docs: KnowledgeDoc[] = [
  { id: 'd01', code: 'KB-0125', title: 'VPN 접속이 안 될 때 점검 절차',          category: '네트워크',  status: '게시',  visibility: '포털 노출', author: '김철수', updatedAt: '2026-02-22', views: 2410, helpful: 184, notHelpful: 12, tags: ['VPN', '네트워크', '접속'], preview: 'VPN 클라이언트 버전 확인, 인증서 만료 여부, 방화벽 정책 점검까지 단계별로 안내합니다.' },
  { id: 'd02', code: 'KB-0118', title: '비밀번호 초기화 신청 방법',              category: '계정',      status: '게시',  visibility: '포털 노출', author: '정수진', updatedAt: '2026-02-20', views: 3142, helpful: 268, notHelpful: 5,  tags: ['계정', '비밀번호'], preview: '셀프 서비스 포털에서 본인 인증 후 비밀번호를 직접 초기화할 수 있습니다.' },
  { id: 'd03', code: 'KB-0112', title: 'ERP 로그인 오류 코드 ERP-401 해결법',     category: '업무 시스템', status: '게시', visibility: '포털 노출', author: '이영희', updatedAt: '2026-02-18', views: 1820, helpful: 142, notHelpful: 21, tags: ['ERP', '오류코드'], preview: '세션 만료 또는 권한 회수가 원인입니다. 캐시 삭제 후 재로그인하거나 권한을 재신청하세요.' },
  { id: 'd04', code: 'KB-0107', title: '메일 첨부파일 용량 한도 안내',           category: '메일',      status: '게시',  visibility: '포털 노출', author: '윤서연', updatedAt: '2026-02-14', views: 985,  helpful: 76,  notHelpful: 8,  tags: ['메일', '첨부파일'], preview: '내부 25MB · 외부 10MB · 대용량은 사내 파일전송 시스템을 이용합니다.' },
  { id: 'd05', code: 'KB-0099', title: '소프트웨어 설치 신청 절차',              category: '서비스 요청', status: '게시', visibility: '포털 노출', author: '관리자', updatedAt: '2026-02-10', views: 1432, helpful: 128, notHelpful: 4,  tags: ['소프트웨어', '신청'], preview: '라이선스 사용 가능 여부 확인 후 SR 등록 → 보안 검토 → 설치 일정 협의 순으로 진행됩니다.' },
  { id: 'd06', code: 'KB-0152', title: '랜섬웨어 의심 상황 신고 가이드',         category: '보안',      status: '검토',  visibility: '포털 노출', author: '최지현', updatedAt: '2026-02-24', views: 24,   helpful: 4,   notHelpful: 0,  tags: ['보안', '랜섬웨어', '사고대응'], preview: '의심 즉시 네트워크 케이블 분리 후 보안팀(내선 9001)으로 신고하십시오.' },
  { id: 'd07', code: 'KB-0150', title: 'DB 쿼리 응답 지연 1차 점검',             category: '데이터',    status: '초안',  visibility: '내부 전용', author: '박민수', updatedAt: '2026-02-23', views: 8,    helpful: 1,   notHelpful: 0,  tags: ['DB', '성능'], preview: '실행 계획, 인덱스 사용률, 잠금 대기 시간을 우선 확인합니다.' },
  { id: 'd08', code: 'KB-0080', title: '구버전 백신 종료 안내 (2025-12)',        category: '보안',      status: '보관',  visibility: '내부 전용', author: '최지현', updatedAt: '2025-12-01', views: 612,  helpful: 30,  notHelpful: 2,  tags: ['백신', '아카이브'], preview: '구버전 백신 지원 종료 안내. 신규 EDR 배포 가이드 KB-0151 참고.' },
];

const popularQueries = [
  { q: '비밀번호 초기화',  count: 312 },
  { q: 'VPN 접속',         count: 248 },
  { q: 'ERP 로그인 오류',  count: 187 },
  { q: '메일 용량',        count: 142 },
  { q: '소프트웨어 신청',  count: 121 },
  { q: '계정 잠금',         count: 96 },
];

const categories = ['전체', '네트워크', '계정', '업무 시스템', '메일', '서비스 요청', '보안', '데이터'];

const statusTone: Record<DocStatus, { bg: string; text: string }> = {
  '게시': { bg: '#eef1f6', text: '#1e3a5f' },
  '검토': { bg: '#eef1f6', text: '#1e3a5f' },
  '초안': { bg: '#f1f5f9', text: '#475569' },
  '보관': { bg: '#f1f5f9', text: '#9ca3af' },
};

export function FaqManagement() {
  const [query, setQuery]     = useState('');
  const [category, setCategory] = useState<string>('전체');
  const [statusF, setStatusF] = useState<DocStatus | 'all'>('all');
  const [selected, setSelected] = useState<KnowledgeDoc>(docs[0]);

  const filtered = useMemo(() => docs.filter(d => {
    if (category !== '전체' && d.category !== category) return false;
    if (statusF !== 'all' && d.status !== statusF) return false;
    if (query) {
      const q = query.toLowerCase();
      return [d.title, d.code, d.author, ...d.tags].some(v => v.toLowerCase().includes(q));
    }
    return true;
  }), [query, category, statusF]);

  const stats = useMemo(() => ({
    total:    docs.length,
    posted:   docs.filter(d => d.status === '게시').length,
    review:   docs.filter(d => d.status === '검토').length,
    views:    docs.reduce((s, d) => s + d.views, 0),
  }), []);

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb] p-3 gap-3">

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: '전체 문서',  value: stats.total,                 sub: '전 상태 포함' },
          { label: '게시 중',    value: stats.posted,                sub: '포털 노출 포함' },
          { label: '검토 대기',  value: stats.review,                sub: '승인 필요' },
          { label: '총 조회수',  value: stats.views.toLocaleString(),sub: '최근 30일' },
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

      <div className="flex gap-3 flex-1 min-h-0">

        {/* Left: list */}
        <div className="flex-1 min-w-0 flex flex-col bg-white rounded border border-[#e5e7eb] overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
            <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
            <span className="text-[13px] font-semibold text-[#1a1f36]">FAQ · 지식 문서</span>
            <BookOpen size={12} className="text-[#6b7280]" />
            <span className="ml-auto text-[11.5px] text-[#6b7280] tabular-nums">{filtered.length} / {docs.length}</span>
          </div>

          {/* Toolbar */}
          <div className="px-3 py-2 border-b border-[#e5e7eb] bg-[#fafbfc] flex items-center gap-2 flex-wrap shrink-0">
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
              <Search size={13} className="text-[#1e3a5f]" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="제목 · 태그 · 코드 검색"
                className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af] border-b border-transparent focus:border-[#1e3a5f] py-1"
              />
            </div>
            <select value={statusF} onChange={e => setStatusF(e.target.value as DocStatus | 'all')}
              className="text-[12px] text-[#1a1f36] bg-white border border-[#cbd5e1] rounded px-2 py-1 hover:border-[#1e3a5f]">
              <option value="all">상태 전체</option>
              <option value="게시">게시</option>
              <option value="검토">검토</option>
              <option value="초안">초안</option>
              <option value="보관">보관</option>
            </select>
            <button className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
              <Plus size={11} /> 문서 작성
            </button>
          </div>

          {/* Category chips */}
          <div className="px-3 py-2 border-b border-[#e5e7eb] bg-white flex items-center gap-1.5 flex-wrap shrink-0">
            {categories.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-medium transition-all border ${
                  category === c
                    ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]'
                    : 'text-[#4b5563] border-[#e5e7eb] hover:border-[#1e3a5f] hover:text-[#1e3a5f]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          {/* Doc list */}
          <div className="flex-1 overflow-auto">
            {filtered.length === 0 ? (
              <div className="text-center text-[12.5px] text-[#9ca3af] py-10">해당하는 문서가 없습니다.</div>
            ) : (
              <ul className="divide-y divide-[#f1f5f9]">
                {filtered.map(d => {
                  const sel = selected.id === d.id;
                  const helpfulRate = d.helpful + d.notHelpful === 0 ? 0 : Math.round((d.helpful / (d.helpful + d.notHelpful)) * 100);
                  return (
                    <li
                      key={d.id}
                      onClick={() => setSelected(d)}
                      className={`px-3 py-2 cursor-pointer ${sel ? 'bg-[#eef1f6]' : 'hover:bg-[#fafbfc]'}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-[#1e3a5f] font-semibold tabular-nums w-16 shrink-0">{d.code}</span>
                        <span className="text-[12.5px] font-medium text-[#1a1f36] flex-1 truncate">{d.title}</span>
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: statusTone[d.status].bg, color: statusTone[d.status].text }}>
                          {d.status}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] text-[#6b7280]">
                          {d.visibility === '포털 노출' ? <Globe2 size={10} /> : <Lock size={10} />}
                          <span className="hidden xl:inline">{d.visibility}</span>
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-3 text-[11px] text-[#6b7280]">
                        <span className="inline-flex items-center gap-1"><Tag size={10} />{d.category}</span>
                        <span>{d.author}</span>
                        <span className="tabular-nums">{d.updatedAt}</span>
                        <span className="inline-flex items-center gap-1 tabular-nums"><Eye size={10} />{d.views.toLocaleString()}</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <ThumbsUp size={10} className="text-[#1e3a5f]" />{helpfulRate}%
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Right: detail + popular queries */}
        <div className="w-[380px] shrink-0 flex flex-col gap-3 min-h-0">

          {/* Doc detail */}
          <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden flex-1 min-h-0">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
              <FileText size={12} className="text-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36] truncate">{selected.code} · {selected.title}</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: statusTone[selected.status].bg, color: statusTone[selected.status].text }}>
                  {selected.status}
                </span>
                <span className="inline-flex items-center gap-1 text-[11px] text-[#4b5563] border border-[#e5e7eb] rounded px-1.5 py-0.5">
                  {selected.visibility === '포털 노출' ? <Globe2 size={10} /> : <Lock size={10} />}{selected.visibility}
                </span>
                <span className="text-[11px] text-[#6b7280]">· {selected.category}</span>
              </div>

              <p className="text-[12.5px] text-[#1a1f36] leading-relaxed">{selected.preview}</p>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-[#e5e7eb] bg-[#fafbfc] py-2">
                  <div className="text-[11px] text-[#6b7280]">조회수</div>
                  <div className="text-[16px] font-bold text-[#1e3a5f] tabular-nums">{selected.views.toLocaleString()}</div>
                </div>
                <div className="rounded border border-[#e5e7eb] bg-[#fafbfc] py-2">
                  <div className="text-[11px] text-[#6b7280] inline-flex items-center gap-1 justify-center"><ThumbsUp size={10} /> 도움됨</div>
                  <div className="text-[16px] font-bold text-[#1e3a5f] tabular-nums">{selected.helpful}</div>
                </div>
                <div className="rounded border border-[#e5e7eb] bg-[#fafbfc] py-2">
                  <div className="text-[11px] text-[#6b7280] inline-flex items-center gap-1 justify-center"><ThumbsDown size={10} /> 보완필요</div>
                  <div className="text-[16px] font-bold text-[#b91c1c] tabular-nums">{selected.notHelpful}</div>
                </div>
              </div>

              <div>
                <div className="text-[11.5px] font-semibold text-[#6b7280] mb-1.5">태그</div>
                <div className="flex items-center gap-1 flex-wrap">
                  {selected.tags.map(t => (
                    <span key={t} className="text-[11px] text-[#1e3a5f] bg-[#eef1f6] border border-[#cbd5e1] rounded px-1.5 py-0.5">#{t}</span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-[#e5e7eb]">
                <button className="flex items-center justify-center gap-1 text-[11.5px] font-semibold text-[#1e3a5f] border border-[#cbd5e1] rounded py-1.5 hover:bg-[#f5f7fa]">
                  <Edit3 size={11} /> 편집
                </button>
                <button className="flex items-center justify-center gap-1 text-[11.5px] font-semibold text-[#4b5563] border border-[#cbd5e1] rounded py-1.5 hover:bg-[#f5f7fa]">
                  <Archive size={11} /> 보관
                </button>
              </div>
            </div>
          </div>

          {/* Popular queries */}
          <div className="bg-white rounded border border-[#e5e7eb] overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
              <Search size={12} className="text-[#1e3a5f]" />
              <span className="text-[13px] font-semibold text-[#1a1f36]">포털 인기 검색어</span>
            </div>
            <ul className="p-2 space-y-1">
              {popularQueries.map((p, i) => (
                <li key={p.q} className="flex items-center gap-2 px-2 py-1 rounded hover:bg-[#fafbfc] cursor-pointer">
                  <span className="text-[11px] font-bold text-[#1e3a5f] tabular-nums w-4">{i + 1}</span>
                  <span className="text-[12px] text-[#1a1f36] flex-1 truncate">{p.q}</span>
                  <span className="text-[11px] text-[#6b7280] tabular-nums">{p.count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
