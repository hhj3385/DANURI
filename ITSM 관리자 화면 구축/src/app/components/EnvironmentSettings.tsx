import React, { useState } from 'react';
import {
  Settings, Code2, RotateCcw, Filter, Brain, Stamp,
  Plus, Save, Edit3, Trash2, ChevronRight, CheckCircle2, AlertTriangle,
} from 'lucide-react';

type SectionKey = 'codes' | 'rollback' | 'keywords' | 'llm' | 'approval';

const sections: { key: SectionKey; label: string; desc: string; icon: React.ReactNode }[] = [
  { key: 'codes',    label: '공통 코드 관리',     desc: '상태·유형·우선순위 코드 정의',         icon: <Code2 size={13} /> },
  { key: 'rollback', label: '롤백 체크리스트',    desc: '변경 작업 롤백 절차 표준화',           icon: <RotateCcw size={13} /> },
  { key: 'keywords', label: '분류 키워드 규칙',   desc: '2-Layer 자동 분류 키워드 사전',         icon: <Filter size={13} /> },
  { key: 'llm',      label: 'LLM 연동 설정',      desc: '자동 분류·요약 모델 엔드포인트',        icon: <Brain size={13} /> },
  { key: 'approval', label: '결재선 템플릿',      desc: 'CAB·ECAB 결재 라인 표준 템플릿',        icon: <Stamp size={13} /> },
];

// ──────── 공통 코드 ────────
interface CodeGroup { key: string; label: string; codes: { value: string; label: string; tone: 'navy' | 'slate' | 'danger' }[] }
const codeGroups: CodeGroup[] = [
  { key: 'TICKET_STATUS', label: '티켓 상태 (TICKET_STATUS)', codes: [
    { value: 'NEW',     label: '신규 접수', tone: 'navy' },
    { value: 'ASSIGN',  label: '담당 지정', tone: 'navy' },
    { value: 'WORK',    label: '작업중',    tone: 'navy' },
    { value: 'PROC',    label: '처리중',    tone: 'slate' },
    { value: 'DONE',    label: '완료',      tone: 'slate' },
    { value: 'ERROR',   label: '오류',      tone: 'danger' },
  ]},
  { key: 'PRIORITY', label: '우선순위 (PRIORITY)', codes: [
    { value: 'P1', label: '높음', tone: 'danger' },
    { value: 'P2', label: '중간', tone: 'navy' },
    { value: 'P3', label: '낮음', tone: 'slate' },
  ]},
  { key: 'CHANGE_RISK', label: '변경 위험도 (CHANGE_RISK)', codes: [
    { value: 'HIGH', label: '높음', tone: 'danger' },
    { value: 'MID',  label: '중간', tone: 'navy' },
    { value: 'LOW',  label: '낮음', tone: 'slate' },
  ]},
];

const toneStyle: Record<'navy' | 'slate' | 'danger', { bg: string; text: string }> = {
  navy:   { bg: '#eef1f6', text: '#1e3a5f' },
  slate:  { bg: '#f1f5f9', text: '#475569' },
  danger: { bg: '#fee2e2', text: '#b91c1c' },
};

// ──────── 롤백 ────────
const rollbackTemplates = [
  { id: 'r1', name: 'DB 스키마 변경 표준',   steps: 8, lastUpdated: '2026-02-18', mandatory: true },
  { id: 'r2', name: '네트워크 정책 변경',     steps: 6, lastUpdated: '2026-02-12', mandatory: true },
  { id: 'r3', name: '소프트웨어 배포 표준',   steps: 7, lastUpdated: '2026-02-10', mandatory: true },
  { id: 'r4', name: '설정 변경 일반',         steps: 4, lastUpdated: '2026-01-30', mandatory: false },
  { id: 'r5', name: '보안 정책 변경',         steps: 9, lastUpdated: '2026-02-22', mandatory: true },
];

const sampleSteps = [
  '변경 전 백업 / 스냅샷 생성 확인',
  '롤백 트리거 조건 명시 (오류율 · 응답시간 · 모니터링 임계치)',
  '롤백 담당자 · 연락처 명시',
  '롤백 절차 사전 리허설 결과 첨부',
  '롤백 후 점검 항목 체크리스트',
];

// ──────── 키워드 규칙 ────────
const keywordRules = [
  { id: 'k1', category: '서비스 요청 > 계정 관리',  keywords: ['계정', '비밀번호', '초기화', 'ID 발급', 'lock'], hits: 184, accuracy: 92 },
  { id: 'k2', category: '서비스 요청 > 접근 권한',  keywords: ['SSH', 'VPN', '권한', '서버 접근'],                hits: 142, accuracy: 89 },
  { id: 'k3', category: '장애 > 네트워크',           keywords: ['망 단절', 'ping', '연결 불가', '속도 저하'],     hits: 98,  accuracy: 95 },
  { id: 'k4', category: '장애 > 이메일',             keywords: ['메일', '수신 불가', '첨부', '용량 초과'],         hits: 76,  accuracy: 91 },
  { id: 'k5', category: '변경 > 시스템 업그레이드',  keywords: ['패치', '업그레이드', '버전', '릴리즈'],           hits: 54,  accuracy: 88 },
  { id: 'k6', category: '보안 > 사고 대응',           keywords: ['랜섬웨어', '침해', '탈취', '비정상'],             hits: 12,  accuracy: 96 },
];

// ──────── LLM ────────
const llmModels = [
  { id: 'm1', name: 'gpt-4o-mini', purpose: '자동 분류',    endpoint: 'https://api.openai.com/v1', status: '활성', latency: '380ms', tokensMtd: '124k' },
  { id: 'm2', name: 'claude-3-haiku', purpose: '요약',      endpoint: 'https://api.anthropic.com', status: '활성', latency: '420ms', tokensMtd: '88k' },
  { id: 'm3', name: 'private-bert-ko', purpose: '키워드 추출', endpoint: 'http://llm.internal:8080', status: '대기', latency: '-',     tokensMtd: '-' },
];

// ──────── 결재선 ────────
const approvalTemplates = [
  { id: 'a1', name: 'CAB 표준',         flow: ['계획자', '책임 PM', 'CAB 의장', '운영 책임자'],     usage: 38, active: true },
  { id: 'a2', name: 'ECAB 긴급',         flow: ['요청자', 'ECAB 의장', '운영 책임자'],               usage: 12, active: true },
  { id: 'a3', name: '보안 변경 전용',    flow: ['요청자', '보안 책임자', 'CISO', '운영 책임자'],     usage: 7,  active: true },
  { id: 'a4', name: '저위험 자율',       flow: ['요청자', '운영 리더'],                              usage: 21, active: true },
];

function PanelShell({ title, icon, right, children }: { title: string; icon: React.ReactNode; right?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col overflow-hidden flex-1 min-h-0">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">{title}</span>
          <span className="text-[#6b7280] ml-0.5">{icon}</span>
        </div>
        {right}
      </div>
      <div className="flex-1 overflow-auto p-3">{children}</div>
    </div>
  );
}

export function EnvironmentSettings() {
  const [section, setSection] = useState<SectionKey>('codes');
  const current = sections.find(s => s.key === section)!;

  return (
    <div className="flex h-full overflow-hidden bg-[#f8f9fb]">

      {/* Inner sub-nav */}
      <aside className="w-[220px] shrink-0 border-r border-[#e5e7eb] bg-white flex flex-col">
        <div className="px-4 py-3 border-b border-[#e5e7eb] flex items-center gap-2">
          <Settings size={13} className="text-[#1e3a5f]" />
          <span className="text-[13px] font-semibold text-[#1a1f36]">환경 설정</span>
        </div>
        <nav className="flex-1 overflow-y-auto py-2">
          {sections.map(s => {
            const active = s.key === section;
            return (
              <button
                key={s.key}
                onClick={() => setSection(s.key)}
                className={`w-full text-left px-3 py-2 flex items-start gap-2 border-l-2 transition-colors ${
                  active
                    ? 'bg-[#eef1f6] border-l-[#1e3a5f]'
                    : 'border-l-transparent hover:bg-[#fafbfc]'
                }`}
              >
                <span className={`mt-0.5 ${active ? 'text-[#1e3a5f]' : 'text-[#6b7280]'}`}>{s.icon}</span>
                <span className="flex-1 min-w-0">
                  <span className={`block text-[12.5px] font-semibold ${active ? 'text-[#1e3a5f]' : 'text-[#1a1f36]'}`}>{s.label}</span>
                  <span className="block text-[11px] text-[#6b7280] mt-0.5">{s.desc}</span>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="px-3 py-2 border-t border-[#e5e7eb] bg-[#fafbfc] text-[11px] text-[#6b7280] flex items-center gap-1">
          <CheckCircle2 size={11} className="text-[#1e3a5f]" />
          마지막 저장 2026-02-24 14:02
        </div>
      </aside>

      {/* Body */}
      <div className="flex-1 flex flex-col overflow-hidden p-3 gap-3">

        {/* Header */}
        <div className="flex items-center justify-between bg-white border border-[#e5e7eb] rounded px-3 py-2 shrink-0">
          <div>
            <div className="text-[14px] font-bold text-[#1a1f36]">{current.label}</div>
            <div className="text-[11.5px] text-[#6b7280]">{current.desc}</div>
          </div>
          <div className="flex items-center gap-1.5">
            <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] text-[#1e3a5f] border border-[#cbd5e1] rounded hover:bg-[#f5f7fa]">
              <Edit3 size={11} /> 편집
            </button>
            <button className="flex items-center gap-1 px-2.5 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
              <Save size={11} /> 저장
            </button>
          </div>
        </div>

        {/* Section body */}
        <div className="flex-1 min-h-0 flex">
          {section === 'codes' && (
            <PanelShell
              title="공통 코드 그룹"
              icon={<Code2 size={12} />}
              right={
                <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
                  <Plus size={11} /> 코드 그룹
                </button>
              }
            >
              <div className="space-y-4">
                {codeGroups.map(g => (
                  <div key={g.key} className="border border-[#e5e7eb] rounded overflow-hidden">
                    <div className="flex items-center justify-between px-3 py-2 bg-[#fafbfc] border-b border-[#e5e7eb]">
                      <div className="flex items-center gap-2">
                        <Code2 size={12} className="text-[#1e3a5f]" />
                        <span className="text-[12.5px] font-semibold text-[#1a1f36]">{g.label}</span>
                        <span className="text-[11px] text-[#6b7280] tabular-nums">· {g.codes.length}개</span>
                      </div>
                      <button className="text-[11px] text-[#1e3a5f] hover:underline">+ 코드 추가</button>
                    </div>
                    <table className="w-full text-[12px]">
                      <thead>
                        <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
                          <th className="text-left px-3 py-1.5 font-semibold w-32 tabular-nums">VALUE</th>
                          <th className="text-left px-2 py-1.5 font-semibold">표시명</th>
                          <th className="text-left px-2 py-1.5 font-semibold w-24">미리보기</th>
                          <th className="text-right px-2 py-1.5 font-semibold w-20">동작</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.codes.map(c => (
                          <tr key={c.value} className="border-b border-[#f1f5f9]">
                            <td className="px-3 py-1.5 text-[#1e3a5f] font-semibold tabular-nums">{c.value}</td>
                            <td className="px-2 py-1.5 text-[#1a1f36]">{c.label}</td>
                            <td className="px-2 py-1.5">
                              <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{ background: toneStyle[c.tone].bg, color: toneStyle[c.tone].text }}>{c.label}</span>
                            </td>
                            <td className="px-2 py-1.5 text-right">
                              <button className="text-[#1e3a5f] hover:bg-[#f5f7fa] p-1 rounded" title="편집"><Edit3 size={11} /></button>
                              <button className="text-[#b91c1c] hover:bg-[#fee2e2] p-1 rounded ml-0.5" title="삭제"><Trash2 size={11} /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </PanelShell>
          )}

          {section === 'rollback' && (
            <div className="flex gap-3 flex-1 min-h-0">
              <PanelShell
                title="롤백 체크리스트 템플릿"
                icon={<RotateCcw size={12} />}
                right={
                  <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
                    <Plus size={11} /> 템플릿 추가
                  </button>
                }
              >
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
                      <th className="text-left px-2 py-1.5 font-semibold">템플릿명</th>
                      <th className="text-right px-2 py-1.5 font-semibold w-16 tabular-nums">단계</th>
                      <th className="text-left px-2 py-1.5 font-semibold w-20">필수</th>
                      <th className="text-left px-2 py-1.5 font-semibold w-28 tabular-nums">최근 수정</th>
                      <th className="text-right px-2 py-1.5 font-semibold w-12">동작</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rollbackTemplates.map(r => (
                      <tr key={r.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                        <td className="px-2 py-1.5 text-[#1a1f36] font-medium">{r.name}</td>
                        <td className="px-2 py-1.5 text-right text-[#1e3a5f] font-semibold tabular-nums">{r.steps}</td>
                        <td className="px-2 py-1.5">
                          {r.mandatory
                            ? <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold bg-[#eef1f6] text-[#1e3a5f]">필수</span>
                            : <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold bg-[#f1f5f9] text-[#475569]">선택</span>}
                        </td>
                        <td className="px-2 py-1.5 text-[#4b5563] tabular-nums">{r.lastUpdated}</td>
                        <td className="px-2 py-1.5 text-right">
                          <button className="text-[#1e3a5f] hover:bg-[#f5f7fa] p-1 rounded"><Edit3 size={11} /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </PanelShell>

              <div className="w-[320px] shrink-0 flex flex-col">
                <PanelShell title="공통 필수 단계 예시" icon={<AlertTriangle size={12} />}>
                  <ol className="space-y-2 list-decimal pl-4">
                    {sampleSteps.map((s, i) => (
                      <li key={i} className="text-[12px] text-[#1a1f36] leading-snug">{s}</li>
                    ))}
                  </ol>
                  <p className="mt-3 text-[11px] text-[#6b7280] border-t border-[#e5e7eb] pt-2">
                    모든 CAB 결재 시 위 항목 체크 미완 시 결재가 차단됩니다.
                  </p>
                </PanelShell>
              </div>
            </div>
          )}

          {section === 'keywords' && (
            <PanelShell
              title="2-Layer 분류 키워드 규칙"
              icon={<Filter size={12} />}
              right={
                <button className="flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded">
                  <Plus size={11} /> 규칙 추가
                </button>
              }
            >
              <table className="w-full text-[12px]">
                <thead>
                  <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
                    <th className="text-left px-2 py-1.5 font-semibold w-64">분류 (Layer1 &gt; Layer2)</th>
                    <th className="text-left px-2 py-1.5 font-semibold">키워드</th>
                    <th className="text-right px-2 py-1.5 font-semibold w-20 tabular-nums">매칭</th>
                    <th className="text-right px-2 py-1.5 font-semibold w-20 tabular-nums">정확도</th>
                    <th className="text-right px-2 py-1.5 font-semibold w-12">동작</th>
                  </tr>
                </thead>
                <tbody>
                  {keywordRules.map(k => (
                    <tr key={k.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                      <td className="px-2 py-1.5 text-[#1a1f36] font-medium">{k.category}</td>
                      <td className="px-2 py-1.5">
                        <div className="flex items-center gap-1 flex-wrap">
                          {k.keywords.map(w => (
                            <span key={w} className="text-[11px] text-[#1e3a5f] bg-[#eef1f6] border border-[#cbd5e1] rounded px-1.5 py-0.5">{w}</span>
                          ))}
                        </div>
                      </td>
                      <td className="px-2 py-1.5 text-right text-[#4b5563] tabular-nums">{k.hits}</td>
                      <td className="px-2 py-1.5 text-right font-bold text-[#1e3a5f] tabular-nums">{k.accuracy}%</td>
                      <td className="px-2 py-1.5 text-right">
                        <button className="text-[#1e3a5f] hover:bg-[#f5f7fa] p-1 rounded"><Edit3 size={11} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </PanelShell>
          )}

          {section === 'llm' && (
            <div className="flex gap-3 flex-1 min-h-0">
              <PanelShell title="등록된 LLM 모델" icon={<Brain size={12} />}
                right={<button className="flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded"><Plus size={11} /> 모델 추가</button>}>
                <table className="w-full text-[12px]">
                  <thead>
                    <tr className="text-[#6b7280] border-b border-[#e5e7eb]">
                      <th className="text-left px-2 py-1.5 font-semibold w-40">모델명</th>
                      <th className="text-left px-2 py-1.5 font-semibold w-28">용도</th>
                      <th className="text-left px-2 py-1.5 font-semibold">엔드포인트</th>
                      <th className="text-left px-2 py-1.5 font-semibold w-16">상태</th>
                      <th className="text-right px-2 py-1.5 font-semibold w-20 tabular-nums">평균 지연</th>
                      <th className="text-right px-2 py-1.5 font-semibold w-20 tabular-nums">MTD 토큰</th>
                    </tr>
                  </thead>
                  <tbody>
                    {llmModels.map(m => (
                      <tr key={m.id} className="border-b border-[#f1f5f9] hover:bg-[#fafbfc]">
                        <td className="px-2 py-1.5 text-[#1e3a5f] font-semibold">{m.name}</td>
                        <td className="px-2 py-1.5 text-[#1a1f36]">{m.purpose}</td>
                        <td className="px-2 py-1.5 text-[#4b5563] truncate">{m.endpoint}</td>
                        <td className="px-2 py-1.5">
                          <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold" style={{
                            background: m.status === '활성' ? '#eef1f6' : '#f1f5f9',
                            color:      m.status === '활성' ? '#1e3a5f' : '#9ca3af',
                          }}>{m.status}</span>
                        </td>
                        <td className="px-2 py-1.5 text-right text-[#4b5563] tabular-nums">{m.latency}</td>
                        <td className="px-2 py-1.5 text-right text-[#4b5563] tabular-nums">{m.tokensMtd}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </PanelShell>
              <div className="w-[320px] shrink-0 flex flex-col">
                <PanelShell title="추론 옵션" icon={<Brain size={12} />}>
                  <div className="space-y-3 text-[12px]">
                    <Field label="자동 분류 신뢰도 임계치" value="0.78" hint="이하 시 수동 분류 큐로 이동" />
                    <Field label="요약 최대 토큰"            value="512" hint="응답 길이 상한" />
                    <Field label="민감 정보 마스킹"          value="사용" hint="이름/주소/계좌번호 자동 마스킹" />
                    <Field label="폐쇄망 우선 모델"          value="private-bert-ko" hint="망분리 환경에서 우선 적용" />
                  </div>
                </PanelShell>
              </div>
            </div>
          )}

          {section === 'approval' && (
            <PanelShell title="결재선 템플릿" icon={<Stamp size={12} />}
              right={<button className="flex items-center gap-1 px-2 py-1 text-[11.5px] font-semibold text-white bg-[#1e3a5f] hover:bg-[#0f2440] rounded"><Plus size={11} /> 템플릿 추가</button>}>
              <div className="space-y-2.5">
                {approvalTemplates.map(t => (
                  <div key={t.id} className="rounded border border-[#e5e7eb] px-3 py-2.5 bg-white hover:border-[#1e3a5f] transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-semibold text-[#1a1f36]">{t.name}</span>
                        <span className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold bg-[#eef1f6] text-[#1e3a5f]">{t.active ? '활성' : '비활성'}</span>
                        <span className="text-[11px] text-[#6b7280] tabular-nums">최근 30일 사용 {t.usage}회</span>
                      </div>
                      <button className="text-[#1e3a5f] hover:bg-[#f5f7fa] p-1 rounded"><Edit3 size={11} /></button>
                    </div>
                    <div className="flex items-center gap-1 flex-wrap">
                      {t.flow.map((step, i) => (
                        <React.Fragment key={i}>
                          <span className="inline-flex items-center gap-1 text-[11.5px] px-2 py-1 rounded border border-[#cbd5e1] bg-[#fafbfc]">
                            <span className="w-4 h-4 rounded-full bg-[#1e3a5f] text-white flex items-center justify-center text-[10px] font-bold">{i + 1}</span>
                            <span className="text-[#1a1f36] font-medium">{step}</span>
                          </span>
                          {i < t.flow.length - 1 && <ChevronRight size={11} className="text-[#9ca3af]" />}
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </PanelShell>
          )}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded border border-[#e5e7eb] bg-[#fafbfc] p-2">
      <div className="flex items-center justify-between">
        <span className="text-[11.5px] text-[#6b7280] font-semibold">{label}</span>
        <span className="text-[12px] text-[#1e3a5f] font-bold tabular-nums">{value}</span>
      </div>
      <p className="text-[11px] text-[#9ca3af] mt-0.5">{hint}</p>
    </div>
  );
}
