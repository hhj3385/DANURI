import React, { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import {
  recentSearches, Task, ChatRoom, KpiMetric, ActivityItem,
  ChangeScheduleItem, CabRequest,
} from '../data/mockData';
import { srApi, chatApi, dashboardApi, activityApi } from '../../lib/api';
import {
  srTicketToTask, chatRoomItemToChatRoom, kpiItemToKpiMetric,
  activityFeedToActivityItem, changeScheduleApiToItem, cabPendingToCabRequest,
} from '../../lib/adapters';
import { TaskListPanel } from './TaskListPanel';
import { KpiTiles } from './KpiTiles';
import { ActivityTimelinePanel } from './ActivityTimelinePanel';
import { ChangeSchedulePanel } from './ChangeSchedulePanel';
import { CabApprovalPanel } from './CabApprovalPanel';
import { TaskDetailModal } from './modals/TaskDetailModal';
import { ChatRoomModal } from './modals/ChatRoomModal';
import { SettingsModal } from './modals/SettingsModal';

type SettingSection = 'audit' | 'notification' | 'template' | 'folder' | 'members';

export function Dashboard() {
  const [tasks, setTasks]             = useState<Task[]>([]);
  const [chatRooms, setChatRooms]     = useState<ChatRoom[]>([]);
  const [kpis, setKpis]               = useState<KpiMetric[]>([]);
  const [activities, setActivities]   = useState<ActivityItem[]>([]);
  const [schedule, setSchedule]       = useState<ChangeScheduleItem[]>([]);
  const [cabRequests, setCabRequests] = useState<CabRequest[]>([]);

  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);
  const [openTask, setOpenTask]               = useState<Task | null>(null);
  const [openChatRoom, setOpenChatRoom]       = useState<ChatRoom | null>(null);
  const [openSettings, setOpenSettings]       = useState<SettingSection | null>(null);

  const [searchQuery, setSearchQuery]     = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  useEffect(() => {
    Promise.all([
      srApi.list({ page: 0, size: 50 }),
      chatApi.rooms(),
      dashboardApi.kpis(),
      activityApi.feed(30),
      dashboardApi.changeSchedule(),
      dashboardApi.cabPending(),
    ]).then(([sr, rooms, kpiResp, act, sch, cab]) => {
      if (sr.data) setTasks(sr.data.content.map(srTicketToTask));
      if (rooms.data) setChatRooms(rooms.data.map(chatRoomItemToChatRoom));
      if (kpiResp.data) setKpis(kpiResp.data.map(kpiItemToKpiMetric));
      if (act.data) setActivities(act.data.map(activityFeedToActivityItem));
      if (sch.data) setSchedule(sch.data.map(changeScheduleApiToItem));
      if (cab.data) setCabRequests(cab.data.map(cabPendingToCabRequest));
    }).catch((err) => {
      console.error('[Dashboard] load failed', err);
    });
  }, []);

  const handleSelectTask = (id: string) => setSelectedTaskIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const handleToggleStar = (id: string) => setTasks(prev => prev.map(t => t.id === id ? { ...t, starred: !t.starred } : t));
  const handleTogglePin  = (id: string) => setTasks(prev => prev.map(t => t.id === id ? { ...t, pinned: !t.pinned } : t));

  const handleUpdateTask = (taskId: string, updates: Partial<Task>) => {
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, ...updates } : t));
    if (openTask?.id === taskId) setOpenTask(prev => prev ? { ...prev, ...updates } : null);
  };

  const handleOpenChat = (taskId: string) => {
    setOpenTask(null);
    const room = chatRooms.find(r => r.id === taskId) ?? chatRooms[0];
    if (room) setOpenChatRoom(room);
  };

  const filteredTasks = searchQuery
    ? tasks.filter(t =>
        t.title.includes(searchQuery) ||
        t.eventName.includes(searchQuery) ||
        t.project.includes(searchQuery) ||
        t.requestType.includes(searchQuery)
      )
    : tasks;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-[#f8f9fb]">

      <div className="bg-white px-5 pt-3 pb-3 border-b border-[#e5e7eb] flex-shrink-0">
        <div className="flex items-center gap-3">
          <div className="inline-flex items-center px-3 py-1 bg-[#eef1f6] border border-[#cbd5e1] rounded-t-lg shrink-0 self-end mb-[-1px]">
            <Search size={11} className="text-[#1e3a5f] mr-1.5" />
            <span className="text-[12.5px] font-semibold text-[#1e3a5f]">통합 검색</span>
          </div>

          <div className="relative flex-1">
            <div className="flex items-center gap-2 px-3 py-2 bg-white border border-[#cbd5e1] rounded focus-within:border-[#1e3a5f] transition-all">
              <Search size={14} className="text-[#1e3a5f] shrink-0" />
              <input
                type="text"
                placeholder="SR · 변경 · 사용자 · 감사 로그 통합 검색..."
                className="flex-1 text-[12.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af]"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => setTimeout(() => setSearchFocused(false), 150)}
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="text-[#9ca3af] hover:text-[#4b5563] transition-colors">
                  <X size={13} />
                </button>
              )}
            </div>

            {searchFocused && searchQuery && filteredTasks.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded shadow-lg border border-[#e5e7eb] z-20 max-h-48 overflow-y-auto">
                {filteredTasks.slice(0, 5).map(t => (
                  <button
                    key={t.id}
                    className="w-full text-left flex items-center gap-3 px-4 py-2.5 hover:bg-[#f5f7fa] transition-colors border-b border-[#e5e7eb] last:border-0"
                    onClick={() => { setOpenTask(t); setSearchQuery(''); }}
                  >
                    <span className="text-[11.5px] font-semibold text-[#1e3a5f] bg-[#eef1f6] px-1.5 py-0.5 rounded shrink-0">{t.eventName}</span>
                    <span className="text-[12.5px] text-[#1a1f36] truncate">{t.title}</span>
                    <span className="ml-auto text-[11.5px] text-[#6b7280] shrink-0">{t.project}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11.5px] text-[#6b7280] font-medium whitespace-nowrap">최근 검색</span>
            {recentSearches.map((term, i) => (
              <button
                key={i}
                onClick={() => setSearchQuery(term)}
                className="text-[11.5px] text-[#4b5563] px-2 py-0.5 rounded-full border border-[#e5e7eb] hover:border-[#1e3a5f] hover:text-[#1e3a5f] hover:bg-[#f5f7fa] transition-all"
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-3 flex flex-col gap-3">

        <div className="shrink-0">
          <KpiTiles metrics={kpis} />
        </div>

        <div className="flex gap-3 min-h-0" style={{ flex: '0 0 38%' }}>
          <div className="flex-1 min-w-0">
            <ActivityTimelinePanel activities={activities} />
          </div>
          <div className="w-[420px] shrink-0">
            <ChangeSchedulePanel items={schedule} />
          </div>
        </div>

        <div className="flex gap-3 flex-1 min-h-0">
          <div className="flex-1 min-w-0">
            <TaskListPanel
              tasks={filteredTasks}
              selectedTaskIds={selectedTaskIds}
              onSelectTask={handleSelectTask}
              onToggleStar={handleToggleStar}
              onTogglePin={handleTogglePin}
              onOpenTask={setOpenTask}
              onViewAll={() => {}}
            />
          </div>
          <div className="w-[420px] shrink-0">
            <CabApprovalPanel requests={cabRequests} />
          </div>
        </div>
      </div>

      {openTask && (
        <TaskDetailModal
          task={openTask}
          onClose={() => setOpenTask(null)}
          onUpdate={handleUpdateTask}
          onOpenChat={handleOpenChat}
        />
      )}
      {openChatRoom && (
        <ChatRoomModal room={openChatRoom} onClose={() => setOpenChatRoom(null)} />
      )}
      {openSettings && (
        <SettingsModal initialSection={openSettings} onClose={() => setOpenSettings(null)} />
      )}
    </div>
  );
}
