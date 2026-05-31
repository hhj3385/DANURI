// API 응답 → UI 컴포넌트가 기대하는 mock 호환 shape 으로 변환
import {
  Task, TaskStatus, ChatRoom, ChatMessage, Notification,
  ActivityItem, ActivityKind, KpiMetric, CabRequest, ChangeScheduleItem,
} from '../app/data/mockData';
import {
  SrTicket, ChatRoomItem, ChatMessageItem, NotificationItem,
  ActivityFeedItem, KpiItem, CabPendingItem, ChangeScheduleApiItem,
} from './api';

// ── SR 상태 코드 → 한글 라벨 ─────────────────────────
const SR_STATUS_LABEL: Record<string, TaskStatus> = {
  ai_pending: 'AI 분류 중',
  unclassified: '미분류',
  new: '신규 접수',
  assigned: '담당 지정',
  in_progress: '처리중',
  reassign: '재배정',
  resolved: '처리 완료',
  closed: '종결',
  error: '오류',
};

const SR_CATEGORY_COLOR: Record<string, string> = {
  '서비스 요청': '#e1f3ff',
  '장애':       '#ffe4e4',
  '문의':       '#ede9fe',
  '점검':       '#e8f5e9',
  '보안':       '#fde8ff',
};

const PRIORITY_LABEL: Record<string, '높음' | '중간' | '낮음'> = {
  high: '높음', medium: '중간', low: '낮음',
};

const RISK_LABEL: Record<string, '높음' | '중간' | '낮음'> = {
  high: '높음', medium: '중간', low: '낮음',
};

const daysAgoFrom = (iso: string): number => {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / 86400000));
};

const fmt = (iso: string): string =>
  new Date(iso).toLocaleString('ko-KR', { hour12: false }).replace(/\. /g, '-').replace('.', '');

export function srTicketToTask(t: SrTicket): Task {
  return {
    id: t.id,
    eventName: t.ticketNo,
    title: t.title,
    project: t.projectName ?? '',
    requestType: t.category,
    subType: t.subCategory ?? '',
    date: t.createdAt ? new Date(t.createdAt).toLocaleString('sv-SE').replace('T', ' ').slice(0, 19) : '',
    daysAgo: t.createdAt ? daysAgoFrom(t.createdAt) : 0,
    status: SR_STATUS_LABEL[t.status] ?? '미분류',
    assignee: t.handlerName ?? '',
    estimatedTime: t.dueAt ?? '',
    starred: false,
    pinned: false,
    typeColor: SR_CATEGORY_COLOR[t.category] ?? '#f5f7fa',
    description: t.description,
    priority: PRIORITY_LABEL[t.priority] ?? '중간',
  };
}

export function chatRoomItemToChatRoom(r: ChatRoomItem): ChatRoom {
  const m = r.name.match(/^(SR-\S+)\s+(.+)$/);
  return {
    id: r.id,
    projectName: m ? m[1] : r.name,
    requestName: m ? m[2] : r.name,
    lastMessage: r.lastMessage ?? '',
    daysAgo: daysAgoFrom(r.lastMessageAt),
    unreadCount: r.unreadCount,
    pinned: r.pinned,
  };
}

export function chatMessageItemToChatMessage(m: ChatMessageItem): ChatMessage {
  return {
    id: m.id,
    roomId: '',
    sender: m.senderName,
    content: m.content,
    time: new Date(m.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }),
    isSystem: m.system,
    isMe: m.me,
  };
}

export function notificationItemToNotification(n: NotificationItem): Notification {
  const elapsed = Date.now() - new Date(n.createdAt).getTime();
  let time: string;
  if (elapsed < 60_000) time = '방금 전';
  else if (elapsed < 3_600_000) time = `${Math.floor(elapsed / 60_000)}분 전`;
  else if (elapsed < 86_400_000) time = `${Math.floor(elapsed / 3_600_000)}시간 전`;
  else time = `${Math.floor(elapsed / 86_400_000)}일 전`;
  return { id: n.id, title: n.title, content: n.content, time, read: n.read, type: n.type };
}

export function activityFeedToActivityItem(a: ActivityFeedItem): ActivityItem {
  const validKinds: ActivityKind[] = ['sr_new', 'sr_assign', 'sr_resolved', 'change_approved', 'sla_breach', 'audit'];
  const kind: ActivityKind = validKinds.includes(a.kind as ActivityKind) ? (a.kind as ActivityKind) : 'audit';
  return {
    id: a.id,
    time: new Date(a.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false }),
    kind,
    actor: a.actor,
    target: a.target,
    message: a.message,
  };
}

export function kpiItemToKpiMetric(k: KpiItem): KpiMetric {
  return { key: k.key, label: k.label, value: k.value, sub: k.sub, tone: k.tone };
}

export function cabPendingToCabRequest(c: CabPendingItem): CabRequest {
  return {
    id: c.id,
    changeId: c.change_no,
    title: c.title,
    board: c.board,
    requester: c.requester,
    waitDays: c.wait_days,
    risk: RISK_LABEL[c.risk] ?? '중간',
  };
}

const WEEKDAY_LABEL: Record<string, string> = {
  Mon: '월', Tue: '화', Wed: '수', Thu: '목', Fri: '금', Sat: '토', Sun: '일',
  // PG 'Dy' returns abbreviated, locale-dependent. Fallback handled via includes.
};

const STATUS_LABEL: Record<string, '예정' | '진행' | '완료'> = {
  plan: '예정', risk_assess: '예정', cab_pending: '예정', ecab_pending: '예정', approved: '예정',
  in_work: '진행', in_test: '진행', deploying: '진행', rework: '진행',
  closed: '완료',
};

export function changeScheduleApiToItem(c: ChangeScheduleApiItem): ChangeScheduleItem {
  return {
    id: c.id,
    changeId: c.change_no,
    title: c.title,
    window: c.window,
    weekday: WEEKDAY_LABEL[c.weekday.trim()] ?? c.weekday.trim().slice(0, 1),
    owner: c.owner,
    risk: RISK_LABEL[c.risk] ?? '중간',
    status: STATUS_LABEL[c.status] ?? '예정',
  };
}
