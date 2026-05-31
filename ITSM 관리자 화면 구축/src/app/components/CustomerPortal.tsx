import { useState } from 'react';
import {
  Search, FilePlus2, Inbox, BookOpen, Megaphone, ChevronRight,
  Clock, CheckCircle2, AlertTriangle, ExternalLink, HelpCircle,
  Send, Paperclip, User2, LogOut, Bell,
} from 'lucide-react';

type Tab = 'home' | 'new' | 'my' | 'faq' | 'notice';

interface MyTicket {
  no: string;
  title: string;
  project: string;
  status: '접수' | '배정' | '처리중' | '완료';
  sla: number; // %
  updatedAt: string;
}

const myTickets: MyTicket[] = [
  { no: 'SR-2026-04812', title: '그룹웨어 첨부파일 다운로드 오류', project: 'GW-PORTAL', status: '처리중', sla: 62, updatedAt: '2026-05-20 09:14' },
  { no: 'SR-2026-04790', title: '메일 발송 지연 (외부 도메인)',     project: 'MAIL',      status: '배정',   sla: 38, updatedAt: '2026-05-20 08:02' },
  { no: 'SR-2026-04755', title: 'VPN 접속 후 내부망 라우팅 실패',     project: 'NET-SEC',   status: '완료',   sla: 100, updatedAt: '2026-05-19 17:41' },
  { no: 'SR-2026-04711', title: 'ERP 결재 알림 미수신',              project: 'ERP',       status: '완료',   sla: 100, updatedAt: '2026-05-18 14:22' },
];

const faqItems = [
  { q: '비밀번호를 잊어버렸어요. 어떻게 재설정하나요?', cat: '계정' },
  { q: 'VPN 클라이언트는 어디서 받나요?',               cat: '네트워크' },
  { q: '메일 용량 한도를 늘리고 싶어요.',               cat: '메일' },
  { q: '그룹웨어 결재선을 수정하려면?',                  cat: '그룹웨어' },
  { q: '신규 사번 등록은 어떤 절차로 진행되나요?',        cat: '계정' },
];

const notices = [
  { date: '2026-05-19', tag: '점검', title: '5/25(일) 01:00~04:00 그룹웨어 정기 점검' },
  { date: '2026-05-15', tag: '공지', title: 'MFA(2차 인증) 전사 의무화 안내 (6/1 시행)' },
  { date: '2026-05-10', tag: '업데이트', title: '포털 v1.0 출시 — SR 신청 양식 개편' },
];

const statusTone: Record<MyTicket['status'], string> = {
  '접수':   'bg-[#eef2f7] text-[#1e3a5f] border-[#c9d3e0]',
  '배정':   'bg-[#eaf0f7] text-[#1e3a5f] border-[#b8c7d9]',
  '처리중': 'bg-[#fff7e6] text-[#8a5a00] border-[#f0d28a]',
  '완료':   'bg-[#e8f1ea] text-[#1f5132] border-[#bdd4c1]',
};

export function CustomerPortal() {
  const [tab, setTab] = useState<Tab>('home');

  return (
    <div className="min-h-screen bg-[#f5f7fa] text-[#1e293b]">
      {/* Top bar */}
      <header className="bg-[#1e3a5f] text-white">
        <div className="max-w-[1240px] mx-auto px-6 h-14 flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-white/15 flex items-center justify-center">D</div>
            <span className="tracking-wide">DANURI 고객 포털</span>
            <span className="text-white/60 ml-2">v1.0</span>
          </div>
          <nav className="flex items-center gap-1 ml-4">
            {([
              { key: 'home',   label: '홈',        icon: Inbox },
              { key: 'new',    label: 'SR 신청',   icon: FilePlus2 },
              { key: 'my',     label: '내 요청',   icon: Clock },
              { key: 'faq',    label: 'FAQ',       icon: BookOpen },
              { key: 'notice', label: '공지',      icon: Megaphone },
            ] as { key: Tab; label: string; icon: any }[]).map(t => {
              const active = tab === t.key;
              const Icon = t.icon;
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={`px-3 h-9 rounded inline-flex items-center gap-1.5 ${
                    active ? 'bg-white text-[#1e3a5f]' : 'text-white/85 hover:bg-white/10'
                  }`}>
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <button className="w-8 h-8 rounded hover:bg-white/10 inline-flex items-center justify-center">
              <Bell size={16} />
            </button>
            <div className="flex items-center gap-2 px-2 h-8 rounded hover:bg-white/10 cursor-pointer">
              <div className="w-6 h-6 rounded-full bg-white/20 inline-flex items-center justify-center">
                <User2 size={13} />
              </div>
              <span className="text-white/90">김민수</span>
              <span className="text-white/55">GW-PORTAL</span>
            </div>
            <button className="w-8 h-8 rounded hover:bg-white/10 inline-flex items-center justify-center" title="로그아웃">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-[1240px] mx-auto px-6 py-6">
        {tab === 'home'   && <HomeView onGoNew={() => setTab('new')} onGoMy={() => setTab('my')} />}
        {tab === 'new'    && <NewSrView />}
        {tab === 'my'     && <MyTicketsView />}
        {tab === 'faq'    && <FaqView />}
        {tab === 'notice' && <NoticeView />}
      </main>

      <footer className="max-w-[1240px] mx-auto px-6 py-6 text-[#94a3b8] flex items-center justify-between">
        <span>© DANURI ITSM · 헬프데스크 1577-0000 · 평일 09:00–18:00</span>
        <span>개인정보처리방침 · 이용약관</span>
      </footer>
    </div>
  );
}

/* ───────────────── HOME ───────────────── */

function HomeView({ onGoNew, onGoMy }: { onGoNew: () => void; onGoMy: () => void }) {
  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="rounded-lg bg-gradient-to-br from-[#1e3a5f] to-[#2f4d77] text-white p-6">
        <div className="flex items-start gap-6">
          <div className="flex-1">
            <p className="text-white/70">안녕하세요, 김민수님</p>
            <h2 className="mt-1 tracking-tight">무엇을 도와드릴까요?</h2>
            <div className="mt-4 flex items-center gap-2 bg-white rounded shadow-sm px-3 h-11 max-w-[640px]">
              <Search size={16} className="text-[#64748b]" />
              <input
                placeholder="증상이나 키워드를 입력하세요 (예: VPN 접속, 메일 첨부)"
                className="flex-1 outline-none text-[#1e293b] placeholder:text-[#94a3b8]"
              />
              <button className="h-8 px-3 rounded bg-[#1e3a5f] text-white">검색</button>
            </div>
            <div className="mt-3 flex items-center gap-2 text-white/80">
              <HelpCircle size={13} />
              <span>자주 찾는 질문: </span>
              {['비밀번호 초기화', 'VPN 설치', '메일 용량', '결재선 변경'].map(k => (
                <button key={k} className="px-2 h-6 rounded-full bg-white/10 hover:bg-white/20">{k}</button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 w-[220px]">
            <button onClick={onGoNew} className="h-11 rounded bg-white text-[#1e3a5f] inline-flex items-center justify-center gap-2 hover:bg-white/90">
              <FilePlus2 size={16} /> 새 SR 신청
            </button>
            <button onClick={onGoMy} className="h-11 rounded bg-white/15 text-white inline-flex items-center justify-center gap-2 hover:bg-white/25">
              <Clock size={16} /> 내 요청 보기
            </button>
          </div>
        </div>
      </section>

      {/* Status tiles */}
      <section className="grid grid-cols-4 gap-3">
        <StatTile label="진행 중"  value={2} tone="warn"   icon={Clock} />
        <StatTile label="대기 중"  value={1} tone="slate"  icon={Inbox} />
        <StatTile label="이번 달 완료" value={8} tone="ok"     icon={CheckCircle2} />
        <StatTile label="SLA 경고" value={1} tone="danger" icon={AlertTriangle} />
      </section>

      {/* Two columns */}
      <section className="grid grid-cols-3 gap-4">
        <div className="col-span-2 rounded-lg bg-white border border-[#e2e8f0]">
          <PanelHeader title="최근 내 요청" right={<button onClick={onGoMy} className="text-[#1e3a5f] inline-flex items-center gap-1">전체보기 <ChevronRight size={13} /></button>} />
          <table className="w-full">
            <thead className="bg-[#f8fafc] text-[#64748b]">
              <tr className="border-b border-[#e2e8f0]">
                <Th>번호</Th><Th>제목</Th><Th>프로젝트</Th><Th>상태</Th><Th>SLA</Th><Th>업데이트</Th>
              </tr>
            </thead>
            <tbody>
              {myTickets.slice(0, 4).map(t => (
                <tr key={t.no} className="border-b border-[#f1f5f9] hover:bg-[#f8fafc]">
                  <Td className="text-[#1e3a5f]">{t.no}</Td>
                  <Td className="text-[#1e293b]">{t.title}</Td>
                  <Td className="text-[#64748b]">{t.project}</Td>
                  <Td><StatusChip status={t.status} /></Td>
                  <Td><SlaBar value={t.sla} /></Td>
                  <Td className="text-[#64748b]">{t.updatedAt}</Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="rounded-lg bg-white border border-[#e2e8f0]">
          <PanelHeader title="공지 / 점검" />
          <ul className="p-3 space-y-2">
            {notices.map(n => (
              <li key={n.title} className="p-3 rounded border border-[#e2e8f0] hover:border-[#1e3a5f] cursor-pointer">
                <div className="flex items-center gap-2">
                  <span className={`px-1.5 h-5 inline-flex items-center rounded text-[11px] border ${
                    n.tag === '점검' ? 'bg-[#fff7e6] text-[#8a5a00] border-[#f0d28a]' :
                    n.tag === '공지' ? 'bg-[#eef2f7] text-[#1e3a5f] border-[#c9d3e0]' :
                                       'bg-[#e8f1ea] text-[#1f5132] border-[#bdd4c1]'
                  }`}>{n.tag}</span>
                  <span className="text-[#64748b]">{n.date}</span>
                </div>
                <div className="mt-1 text-[#1e293b]">{n.title}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}

function StatTile({ label, value, tone, icon: Icon }: {
  label: string; value: number; tone: 'warn'|'slate'|'ok'|'danger'; icon: any;
}) {
  const toneMap = {
    warn:   { bar: 'bg-[#d97706]', text: 'text-[#8a5a00]' },
    slate:  { bar: 'bg-[#64748b]', text: 'text-[#334155]' },
    ok:     { bar: 'bg-[#1f5132]', text: 'text-[#1f5132]' },
    danger: { bar: 'bg-[#b91c1c]', text: 'text-[#991b1b]' },
  }[tone];
  return (
    <div className="rounded-lg bg-white border border-[#e2e8f0] overflow-hidden">
      <div className={`h-1 ${toneMap.bar}`} />
      <div className="p-4 flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-[#f5f7fa] inline-flex items-center justify-center">
          <Icon size={16} className={toneMap.text} />
        </div>
        <div>
          <div className="text-[#64748b]">{label}</div>
          <div className="text-[22px] text-[#1e293b]">{value}<span className="text-[#94a3b8] ml-1">건</span></div>
        </div>
      </div>
    </div>
  );
}

/* ───────────────── NEW SR ───────────────── */

function NewSrView() {
  const [category, setCategory] = useState('네트워크');
  const [priority, setPriority] = useState<'낮음'|'보통'|'높음'|'긴급'>('보통');
  return (
    <div className="grid grid-cols-3 gap-4">
      <div className="col-span-2 rounded-lg bg-white border border-[#e2e8f0]">
        <PanelHeader title="새 SR 신청" sub="*표는 필수 항목입니다" />
        <div className="p-5 space-y-4">
          <Field label="제목 *">
            <input className="h-10 px-3 border border-[#e2e8f0] rounded outline-none focus:border-[#1e3a5f] w-full" placeholder="예: VPN 접속 후 내부망 라우팅 실패" />
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field label="카테고리 *">
              <select value={category} onChange={e=>setCategory(e.target.value)}
                className="h-10 px-3 border border-[#e2e8f0] rounded outline-none focus:border-[#1e3a5f] bg-white w-full">
                {['네트워크','메일','그룹웨어','ERP','계정','기타'].map(c => <option key={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="프로젝트 / 서비스">
              <select className="h-10 px-3 border border-[#e2e8f0] rounded outline-none focus:border-[#1e3a5f] bg-white w-full">
                <option>GW-PORTAL — 그룹웨어</option>
                <option>MAIL — 사내 메일</option>
                <option>NET-SEC — 네트워크/보안</option>
                <option>ERP — 전사 ERP</option>
              </select>
            </Field>
          </div>
          <Field label="우선순위 *">
            <div className="flex gap-2">
              {(['낮음','보통','높음','긴급'] as const).map(p => (
                <button key={p} onClick={()=>setPriority(p)}
                  className={`h-9 px-3 rounded border ${
                    priority===p
                      ? p==='긴급'  ? 'bg-[#fdecec] border-[#b91c1c] text-[#991b1b]'
                      : p==='높음'  ? 'bg-[#fff7e6] border-[#d97706] text-[#8a5a00]'
                      :              'bg-[#eef2f7] border-[#1e3a5f] text-[#1e3a5f]'
                      : 'bg-white border-[#e2e8f0] text-[#64748b] hover:border-[#cbd5e1]'
                  }`}>{p}</button>
              ))}
            </div>
          </Field>
          <Field label="상세 내용 *">
            <textarea rows={6} className="px-3 py-2 border border-[#e2e8f0] rounded outline-none focus:border-[#1e3a5f] w-full resize-none"
              placeholder={'발생 시각, 재현 절차, 에러 메시지 등을 적어주세요.\n예) 10시 12분경 VPN 연결 후 ping 사내 게이트웨이 미응답…'} />
          </Field>
          <Field label="첨부 파일">
            <button className="h-10 px-3 border border-dashed border-[#cbd5e1] rounded inline-flex items-center gap-2 text-[#64748b] hover:border-[#1e3a5f] hover:text-[#1e3a5f]">
              <Paperclip size={14} /> 파일 선택 (최대 20MB, 5개)
            </button>
          </Field>

          <div className="pt-2 flex items-center justify-end gap-2 border-t border-[#e2e8f0]">
            <button className="h-10 px-4 rounded border border-[#e2e8f0] text-[#64748b] hover:bg-[#f5f7fa]">취소</button>
            <button className="h-10 px-4 rounded bg-[#1e3a5f] text-white inline-flex items-center gap-1.5 hover:bg-[#274a78]">
              <Send size={14} /> 신청
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        <div className="rounded-lg bg-white border border-[#e2e8f0]">
          <PanelHeader title="자동 분류 미리보기" />
          <div className="p-4 space-y-3">
            <Meta k="1차 카테고리" v={category} />
            <Meta k="2차 분류"   v="VPN / 라우팅" />
            <Meta k="예상 담당 그룹" v="네트워크 운영팀" />
            <Meta k="예상 SLA" v="4시간 (해결 기준)" />
            <div className="text-[#94a3b8]">* 신청 후 LLM 분류기가 재평가합니다.</div>
          </div>
        </div>
        <div className="rounded-lg bg-white border border-[#e2e8f0]">
          <PanelHeader title="이런 FAQ도 있어요" />
          <ul className="p-3 space-y-1.5">
            {faqItems.slice(0,4).map(f => (
              <li key={f.q} className="p-2 rounded hover:bg-[#f5f7fa] cursor-pointer flex items-start gap-2">
                <HelpCircle size={14} className="mt-0.5 text-[#1e3a5f]" />
                <div>
                  <div className="text-[#1e293b]">{f.q}</div>
                  <div className="text-[#94a3b8]">{f.cat}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* ───────────────── MY TICKETS ───────────────── */

function MyTicketsView() {
  const [filter, setFilter] = useState<'전체'|'진행'|'완료'>('전체');
  const list = myTickets.filter(t =>
    filter === '전체' ? true :
    filter === '진행' ? t.status !== '완료' :
                        t.status === '완료'
  );
  return (
    <div className="rounded-lg bg-white border border-[#e2e8f0]">
      <PanelHeader
        title="내 요청"
        right={
          <div className="flex items-center gap-1">
            {(['전체','진행','완료'] as const).map(f => (
              <button key={f} onClick={()=>setFilter(f)}
                className={`h-7 px-2.5 rounded border ${
                  filter===f ? 'bg-[#1e3a5f] text-white border-[#1e3a5f]' : 'bg-white text-[#64748b] border-[#e2e8f0] hover:border-[#cbd5e1]'
                }`}>{f}</button>
            ))}
          </div>
        }
      />
      <table className="w-full">
        <thead className="bg-[#f8fafc] text-[#64748b]">
          <tr className="border-b border-[#e2e8f0]">
            <Th>번호</Th><Th>제목</Th><Th>프로젝트</Th><Th>상태</Th><Th>SLA</Th><Th>업데이트</Th><Th></Th>
          </tr>
        </thead>
        <tbody>
          {list.map(t => (
            <tr key={t.no} className="border-b border-[#f1f5f9] hover:bg-[#f8fafc]">
              <Td className="text-[#1e3a5f]">{t.no}</Td>
              <Td className="text-[#1e293b]">{t.title}</Td>
              <Td className="text-[#64748b]">{t.project}</Td>
              <Td><StatusChip status={t.status} /></Td>
              <Td><SlaBar value={t.sla} /></Td>
              <Td className="text-[#64748b]">{t.updatedAt}</Td>
              <Td>
                <button className="h-7 px-2.5 rounded border border-[#e2e8f0] text-[#1e3a5f] hover:border-[#1e3a5f] inline-flex items-center gap-1">
                  상세 <ExternalLink size={11} />
                </button>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ───────────────── FAQ ───────────────── */

function FaqView() {
  const cats = ['전체','계정','네트워크','메일','그룹웨어','ERP'];
  const [cat, setCat] = useState('전체');
  const list = faqItems.filter(f => cat==='전체' ? true : f.cat===cat);
  return (
    <div className="grid grid-cols-4 gap-4">
      <aside className="rounded-lg bg-white border border-[#e2e8f0] p-3 self-start">
        <div className="px-2 pb-2 text-[#64748b]">카테고리</div>
        <ul className="space-y-1">
          {cats.map(c => (
            <li key={c}>
              <button onClick={()=>setCat(c)}
                className={`w-full text-left h-8 px-2 rounded ${
                  cat===c ? 'bg-[#eef2f7] text-[#1e3a5f]' : 'text-[#334155] hover:bg-[#f5f7fa]'
                }`}>{c}</button>
            </li>
          ))}
        </ul>
      </aside>
      <div className="col-span-3 rounded-lg bg-white border border-[#e2e8f0]">
        <PanelHeader title={`FAQ · ${cat}`} right={
          <div className="flex items-center gap-2 bg-[#f5f7fa] rounded px-2 h-8 w-[240px]">
            <Search size={13} className="text-[#94a3b8]" />
            <input className="bg-transparent outline-none flex-1 text-[#1e293b] placeholder:text-[#94a3b8]" placeholder="FAQ 검색" />
          </div>
        }/>
        <ul className="divide-y divide-[#f1f5f9]">
          {list.map(f => (
            <li key={f.q} className="px-4 py-3 hover:bg-[#f8fafc] cursor-pointer flex items-start justify-between">
              <div className="flex items-start gap-2">
                <HelpCircle size={14} className="mt-1 text-[#1e3a5f]" />
                <div>
                  <div className="text-[#1e293b]">{f.q}</div>
                  <div className="text-[#94a3b8]">{f.cat}</div>
                </div>
              </div>
              <ChevronRight size={14} className="text-[#94a3b8] mt-1" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ───────────────── NOTICE ───────────────── */

function NoticeView() {
  return (
    <div className="rounded-lg bg-white border border-[#e2e8f0]">
      <PanelHeader title="공지 / 점검" />
      <ul className="divide-y divide-[#f1f5f9]">
        {notices.map(n => (
          <li key={n.title} className="px-4 py-3 hover:bg-[#f8fafc] cursor-pointer flex items-center gap-3">
            <span className={`px-1.5 h-5 inline-flex items-center rounded text-[11px] border ${
              n.tag === '점검' ? 'bg-[#fff7e6] text-[#8a5a00] border-[#f0d28a]' :
              n.tag === '공지' ? 'bg-[#eef2f7] text-[#1e3a5f] border-[#c9d3e0]' :
                                 'bg-[#e8f1ea] text-[#1f5132] border-[#bdd4c1]'
            }`}>{n.tag}</span>
            <span className="text-[#64748b] w-[100px]">{n.date}</span>
            <span className="text-[#1e293b] flex-1">{n.title}</span>
            <ChevronRight size={14} className="text-[#94a3b8]" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ───────────────── shared bits ───────────────── */

function PanelHeader({ title, sub, right }: { title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div className="h-11 px-4 flex items-center gap-2 border-b border-[#e2e8f0] bg-[#f5f7fa]">
      <span className="w-1 h-4 rounded-full bg-[#1e3a5f]" />
      <span className="text-[#1e293b]">{title}</span>
      {sub && <span className="text-[#94a3b8]">{sub}</span>}
      <div className="ml-auto">{right}</div>
    </div>
  );
}
function Th({ children }: { children?: React.ReactNode }) {
  return <th className="text-left px-3 py-2">{children}</th>;
}
function Td({ children, className='' }: { children?: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2.5 align-middle ${className}`}>{children}</td>;
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <div className="mb-1.5 text-[#64748b]">{label}</div>
      {children}
    </label>
  );
}
function Meta({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-[#64748b]">{k}</span>
      <span className="text-[#1e293b]">{v}</span>
    </div>
  );
}
function StatusChip({ status }: { status: MyTicket['status'] }) {
  return (
    <span className={`px-1.5 h-5 inline-flex items-center rounded text-[11px] border ${statusTone[status]}`}>
      {status}
    </span>
  );
}
function SlaBar({ value }: { value: number }) {
  const tone =
    value >= 90 ? 'bg-[#1f5132]' :
    value >= 60 ? 'bg-[#d97706]' :
                  'bg-[#b91c1c]';
  return (
    <div className="flex items-center gap-2 w-[120px]">
      <div className="flex-1 h-1.5 rounded bg-[#eef2f7] overflow-hidden">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
      <span className="text-[#64748b] w-8 text-right">{value}%</span>
    </div>
  );
}
