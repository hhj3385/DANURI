import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router';
import {
  Bell, X, ChevronRight, ChevronDown, Printer, Search,
  LayoutDashboard, Inbox, GitBranch, Users, FolderKanban,
  BookOpen, ShieldCheck, BarChart3, FileSearch, Settings,
  BellRing, Plug,
} from 'lucide-react';
import { UserInviteModal } from './modals/UserInviteModal';
import { Notification } from '../data/mockData';
import { notificationApi } from '../../lib/api';
import { notificationItemToNotification } from '../../lib/adapters';
import { useEffect } from 'react';

type NavLeaf = { label: string; path?: string };
type NavGroup = {
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  priority?: boolean;
  children: NavLeaf[];
};

const navTree: NavGroup[] = [
  { label: '대시보드', icon: LayoutDashboard, priority: true, children: [
    { label: '통합 대시보드', path: '/' },
    { label: 'SR 대시보드',  path: '/sr-dashboard' },
    { label: '변경관리 대시보드', path: '/change-dashboard' },
    { label: 'SLA 대시보드', path: '/sla-dashboard' },
    { label: '감사 이력',    path: '/audit-log' },
  ]},
  { label: 'SR 관리', icon: Inbox, priority: true, children: [
    { label: 'SR 접수 목록', path: '/sr-inbox' }, { label: 'SR 상세·처리' }, { label: '자동 분류 결과' },
    { label: '담당자 배정' }, { label: '처리 결과 입력' }, { label: 'SR 이력 조회' },
  ]},
  { label: '변경 관리', icon: GitBranch, priority: true, children: [
    { label: '변경 관리 대시보드', path: '/change-dashboard' },
    { label: '변경 요청 목록', path: '/changes' },
    { label: '변경 계획 수립' }, { label: 'CAB 승인 요청' },
    { label: 'ECAB 우회 결재' }, { label: '배포·종료' },
  ]},
  { label: '회원 관리', icon: Users, children: [
    { label: '회원 목록', path: '/users' },
    { label: '회원 등록' }, { label: '회원 일괄 등록' },
    { label: '비밀번호 정책' }, { label: '세션 관리' },
  ]},
  { label: '프로젝트 관리', icon: FolderKanban, children: [
    { label: '프로젝트 목록', path: '/projects' },
    { label: '프로젝트 등록' }, { label: '포털 접근 정책' }, { label: 'SLA 설정' },
    { label: '알림 정책' }, { label: '멤버 초대' }, { label: '권한 매핑' },
  ]},
  { label: 'FAQ / 지식베이스', icon: BookOpen, children: [
    { label: 'FAQ · 지식 문서', path: '/faq' },
    { label: '포털 검색 노출' },
  ]},
  { label: '사용자 / 권한', icon: ShieldCheck, children: [
    { label: '사용자 목록' }, { label: 'Global 등급 부여' }, { label: 'Local 역할 매핑' }, { label: '권한 변경 이력' },
  ]},
  { label: 'SLA / 통계', icon: BarChart3, children: [
    { label: 'SLA 지표 정의', path: '/sla-stats' },
    { label: 'SLA 평가' }, { label: '월별 보고서' }, { label: '분류 정확도' },
  ]},
  { label: '감사 / 이력', icon: FileSearch, children: [
    { label: '전체 액션 로그' }, { label: '티켓별 이력' }, { label: '권한 변경 이력' }, { label: '로그인 이력' },
  ]},
  { label: '환경 설정', icon: Settings, children: [
    { label: '공통 코드 관리', path: '/settings' }, { label: '롤백 체크리스트', path: '/settings' }, { label: '분류 키워드 규칙', path: '/settings' },
    { label: 'LLM 연동 설정', path: '/settings' }, { label: '결재선 템플릿', path: '/settings' },
  ]},
  { label: '알림 설정', icon: BellRing, children: [
    { label: '알림 채널 등록' }, { label: '알림 템플릿' }, { label: '이벤트별 발송 규칙' },
  ]},
  { label: '연동 관리', icon: Plug, children: [
    { label: 'SSO / IDP 설정' }, { label: '사내 알림 채널' }, { label: 'API 키 관리' }, { label: 'Webhook 관리' },
  ]},
];

export function Layout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    '대시보드': true, 'SR 관리': true, '변경 관리': true,
  });
  const leafByPath = (path: string) =>
    navTree.flatMap(g => g.children).find(l => l.path === path)?.label;
  const activeLeafFromRoute = leafByPath(location.pathname);
  const [activeLeafState, setActiveLeafState] = useState<string>('통합 대시보드');
  const activeLeaf = activeLeafFromRoute ?? activeLeafState;
  const setActiveLeaf = (label: string) => {
    setActiveLeafState(label);
    const leaf = navTree.flatMap(g => g.children).find(l => l.label === label);
    if (leaf?.path) navigate(leaf.path);
  };
  const [recentTabs, setRecentTabs] = useState([
    { id: '1', label: '통합 대시보드' },
    { id: '2', label: 'SR-2026-0421 · 서버 접근 권한' },
  ]);
  const [showUserInvite, setShowUserInvite] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    notificationApi.list().then(r => {
      if (r.data?.items) setNotifications(r.data.items.map(notificationItemToNotification));
    }).catch(() => {});
  }, []);

  const removeTab = (id: string) => setRecentTabs(prev => prev.filter(t => t.id !== id));
  const unreadCount = notifications.filter(n => !n.read).length;
  const markRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    notificationApi.markRead(id).catch(() => {});
  };
  const markAllRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    notificationApi.markAllRead().catch(() => {});
  };
  const toggleGroup = (label: string) => setOpenGroups(p => ({ ...p, [label]: !p[label] }));

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#f8f9fb] text-[#1a1f36] font-['Pretendard_Variable',Pretendard,sans-serif]">

      {/* ── Left Sidebar: DANURI dark navy tree nav ── */}
      <aside className="w-[212px] flex-shrink-0 bg-[#0f2440] text-[#cbd5e1] flex flex-col z-10 border-r border-[#1a2e4a]">
        {/* Brand */}
        <div className="h-11 flex items-center px-3.5 gap-2 border-b border-[#1a2e4a] bg-[#0a1d35]">
          <div className="w-7 h-7 rounded border-2 border-[#3b82f6] flex items-center justify-center text-[#3b82f6] font-extrabold text-[13.5px]">D</div>
          <div className="leading-tight">
            <div className="text-white font-bold text-[13px] tracking-wide">DANURI</div>
            <div className="text-[11px] text-[#6b7e93] tracking-wider">ITSM v1.0</div>
          </div>
        </div>

        {/* Tenant switcher */}
        <div className="px-2.5 py-2 border-b border-[#1a2e4a]">
          <button className="w-full flex items-center justify-between px-2.5 py-1.5 bg-[#1a2e4a] hover:bg-[#22385a] border border-[#22385a] rounded text-[12px] text-[#cbd5e1] transition-colors">
            <span className="truncate">DANURI · 운영 테넌트</span>
            <ChevronDown size={11} className="text-[#6b7e93] shrink-0" />
          </button>
        </div>

        {/* Tree nav */}
        <nav className="flex-1 overflow-y-auto py-1.5 px-1.5">
          {navTree.map(group => {
            const Icon = group.icon;
            const open = openGroups[group.label];
            return (
              <div key={group.label} className="mb-0.5">
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="w-full flex items-center gap-1.5 px-2 py-1.5 rounded text-[12.5px] text-[#cbd5e1] hover:bg-[#1a2e4a] transition-colors"
                >
                  <ChevronRight size={10} className={`text-[#6b7e93] transition-transform ${open ? 'rotate-90' : ''}`} />
                  <Icon size={12} className={group.priority ? 'text-[#3b82f6]' : 'text-[#9ca3af]'} />
                  <span className={`flex-1 text-left ${group.priority ? 'font-semibold text-white' : ''}`}>{group.label}</span>
                </button>
                {open && (
                  <div className="ml-5 border-l border-[#1a2e4a] pl-1.5 py-0.5">
                    {group.children.map(leaf => {
                      const active = leaf.label === activeLeaf;
                      return (
                        <button
                          key={leaf.label}
                          onClick={() => setActiveLeaf(leaf.label)}
                          className={`w-full text-left px-2 py-1 rounded text-[12px] transition-colors ${
                            active
                              ? 'bg-[#1e3a5f] text-white font-semibold border-l-2 border-[#3b82f6] -ml-[2px] pl-[10px]'
                              : 'text-[#9ca3af] hover:bg-[#1a2e4a] hover:text-[#e5e7eb]'
                          }`}
                        >
                          {leaf.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User block */}
        <div className="border-t border-[#1a2e4a] px-2.5 py-2 bg-[#0a1d35]">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded bg-[#1e3a5f] border border-[#22385a] flex items-center justify-center text-[11.5px] font-bold text-white shrink-0">관</div>
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-semibold text-white truncate">관리자</div>
              <div className="text-[11px] text-[#6b7e93] truncate">admin@danuri.local</div>
            </div>
            <button
              onClick={() => setShowUserInvite(true)}
              className="text-[11px] text-[#3b82f6] hover:text-white px-1.5 py-0.5 border border-[#22385a] rounded"
            >
              초대
            </button>
          </div>
        </div>
      </aside>

      {/* ── Main Area ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        {/* Top header */}
        <header className="h-10 bg-white border-b border-[#e5e7eb] flex items-center px-3 gap-3 flex-shrink-0">
          <div className="flex items-center gap-1 text-[12px] text-[#6b7280]">
            <span>DANURI</span>
            <ChevronRight size={10} />
            <span>{navTree.find(g => g.children.some(c => c.label === activeLeaf))?.label ?? '대시보드'}</span>
            <ChevronRight size={10} />
            <span className="text-[#1e3a5f] font-semibold">{activeLeaf}</span>
          </div>

          <div className="flex items-center gap-1 ml-2 border-l border-[#e5e7eb] pl-2">
            {recentTabs.map(tab => (
              <div
                key={tab.id}
                className="flex items-center gap-1 px-2 py-0.5 bg-[#f5f7fa] border border-[#e5e7eb] rounded text-[11.5px] text-[#1a1f36]"
              >
                <span className="truncate max-w-[180px]">{tab.label}</span>
                <button
                  onClick={() => removeTab(tab.id)}
                  className="hover:text-[#dc2626] transition-colors ml-0.5"
                  aria-label="탭 닫기"
                >
                  <X size={9} />
                </button>
              </div>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1.5">
            <div className="hidden md:flex items-center gap-1.5 h-7 px-2 bg-[#f5f7fa] border border-[#e5e7eb] rounded text-[12px] text-[#6b7280] w-[220px]">
              <Search size={11} />
              <input
                placeholder="SR 번호 · 변경 · 사용자 검색"
                className="flex-1 bg-transparent outline-none placeholder:text-[#9ca3af] text-[#1a1f36]"
                aria-label="전체 검색"
              />
              <kbd className="text-[11px] text-[#9ca3af] border border-[#d1d5db] rounded px-1">⌘K</kbd>
            </div>

            <span className="text-[11.5px] text-[#6b7280] border border-[#e5e7eb] rounded px-2 py-0.5 bg-[#f5f7fa] tabular-nums">2026-05-20</span>

            <button
              onClick={() => window.print()}
              className="p-1.5 rounded hover:bg-[#f5f7fa] text-[#4b5563]"
              aria-label="인쇄 / PDF 출력"
              title="인쇄 / PDF 출력"
            >
              <Printer size={13} />
            </button>

            <button
              onClick={() => setShowNotifications(v => !v)}
              className={`relative p-1.5 rounded transition-colors ${
                showNotifications ? 'bg-[#e8eef5] text-[#1e3a5f]' : 'hover:bg-[#f5f7fa] text-[#4b5563]'
              }`}
              aria-label="알림"
            >
              <Bell size={13} />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[14px] h-3.5 px-1 bg-[#dc2626] text-white text-[10px] rounded-full flex items-center justify-center font-bold">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Page content */}
        <div className="flex-1 overflow-hidden flex">
          <div className="flex-1 overflow-hidden">
            <Outlet context={{ setShowUserInvite }} />
          </div>

          {showNotifications && (
            <aside className="w-[280px] flex-shrink-0 bg-white border-l border-[#e5e7eb] flex flex-col z-20 overflow-hidden">
              <div className="flex items-center justify-between px-3 py-2 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f]">
                <div className="flex items-center gap-2">
                  <Bell size={12} className="text-[#1e3a5f]" />
                  <span className="text-[13px] font-bold text-[#1e3a5f]">알림</span>
                  {unreadCount > 0 && (
                    <span className="bg-[#dc2626] text-white text-[11px] font-bold rounded min-w-[16px] h-4 flex items-center justify-center px-1">
                      {unreadCount}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {unreadCount > 0 && (
                    <button onClick={markAllRead} className="text-[11.5px] text-[#1e3a5f] hover:underline">
                      모두 읽음
                    </button>
                  )}
                  <button onClick={() => setShowNotifications(false)} className="p-0.5 rounded hover:bg-[#e5e7eb]" aria-label="닫기">
                    <X size={12} className="text-[#6b7280]" />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#e5e7eb]">
                {notifications.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-[#9ca3af]">
                    <Bell size={24} className="mb-2 opacity-40" />
                    <p className="text-[12.5px]">알림이 없습니다.</p>
                  </div>
                ) : (
                  notifications.map(n => (
                    <button
                      key={n.id}
                      onClick={() => markRead(n.id)}
                      className={`w-full text-left px-3 py-2.5 hover:bg-[#f5f7fa] transition-colors ${!n.read ? 'bg-[#fafbfc]' : ''}`}
                    >
                      <div className="flex items-start gap-2">
                        <div className={`mt-1 w-1.5 h-1.5 rounded-full shrink-0 ${!n.read ? 'bg-[#3b82f6]' : 'bg-transparent border border-[#d1d5db]'}`} />
                        <div className="flex-1 min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#1a1f36] truncate">{n.title}</div>
                          <p className="text-[11.5px] text-[#4b5563] leading-relaxed mt-0.5">{n.content}</p>
                          <span className="text-[11px] text-[#9ca3af] mt-1 block tabular-nums">{n.time}</span>
                        </div>
                      </div>
                    </button>
                  ))
                )}
              </div>

              <div className="px-3 py-2 border-t border-[#e5e7eb] bg-[#f5f7fa]">
                <button className="w-full text-[11.5px] text-[#1e3a5f] hover:underline text-center font-semibold">
                  전체 알림 보기
                </button>
              </div>
            </aside>
          )}
        </div>

        {/* Status bar — public-sector convention */}
        <div className="h-5 bg-[#0f2440] text-[#9ca3af] text-[11.5px] flex items-center justify-between px-3 flex-shrink-0 border-t border-[#1a2e4a]">
          <div className="flex items-center gap-3">
            <span><span className="text-[#1e3a5f]">●</span> 시스템 정상</span>
            <span>폐쇄망 모드</span>
            <span>v1.0.0</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>세션 만료: 29:48</span>
            <span>관리자 (admin)</span>
          </div>
        </div>
      </div>

      {showUserInvite && <UserInviteModal onClose={() => setShowUserInvite(false)} />}
    </div>
  );
}
