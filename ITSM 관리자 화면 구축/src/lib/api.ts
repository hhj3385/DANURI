// API 기본 설정 — MASTER_SPEC.md §10.1
// 환경변수 VITE_API_BASE_URL 미설정 시 개발 로컬 fallback

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8080/api/v1';

export interface ApiMeta {
  timestamp: string;
  requestId: string;
}

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  data: T | null;
  meta: ApiMeta;
  error: ApiError | null;
}

// 백엔드 PageResponse 실제 구조 — ApiResponse<BackendPage<T>>로 래핑됨
// 응답: { data: { content: T[], page, size, totalElements, totalPages }, meta, error }
export interface BackendPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

class ApiClient {
  private getHeaders(): HeadersInit {
    const token = sessionStorage.getItem('danuri_access_token');
    const tenantId = sessionStorage.getItem('danuri_tenant_id');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(tenantId ? { 'X-Tenant-ID': tenantId } : {}),
    };
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
  ): Promise<ApiResponse<T>> {
    const res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers: this.getHeaders(),
      ...(body ? { body: JSON.stringify(body) } : {}),
    });

    if (res.status === 401) {
      // 자동 토큰 갱신 시도
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        // 한 번만 재시도
        const retry = await fetch(`${BASE_URL}${path}`, {
          method,
          headers: this.getHeaders(),
          ...(body ? { body: JSON.stringify(body) } : {}),
        });
        return retry.json();
      }
      sessionStorage.clear();
      window.location.href = '/login';
    }

    return res.json();
  }

  private async tryRefresh(): Promise<boolean> {
    const refreshToken = sessionStorage.getItem('danuri_refresh_token');
    if (!refreshToken) return false;
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const json: ApiResponse<{ accessToken: string }> = await res.json();
      if (json.data?.accessToken) {
        sessionStorage.setItem('danuri_access_token', json.data.accessToken);
        return true;
      }
    } catch {
      // 갱신 실패
    }
    return false;
  }

  get<T>(path: string) {
    return this.request<T>('GET', path);
  }

  post<T>(path: string, body: unknown) {
    return this.request<T>('POST', path, body);
  }

  patch<T>(path: string, body: unknown) {
    return this.request<T>('PATCH', path, body);
  }

  delete<T>(path: string) {
    return this.request<T>('DELETE', path);
  }
}

export const api = new ApiClient();

// ── SR 티켓 API ───────────────────────────────────────
export interface SrListParams {
  page?: number;
  size?: number;
  status?: string;
  category?: string;
  handlerId?: string;
  projectId?: string;
  query?: string;
}

export interface SrTicket {
  id: string;
  ticketNo: string;          // 'SR-2026-04812'
  title: string;
  description: string;
  category: string;          // '서비스 요청' | '장애' | '문의' | '점검' | '보안'
  subCategory: string | null;
  priority: 'high' | 'medium' | 'low';
  status: string;            // MASTER_SPEC.md §7.1
  requestorId: string;
  requestorName: string;
  handlerId: string | null;
  handlerName: string | null;
  aiConfidence: number | null;
  aiLayerUsed: 1 | 2 | null;
  source: 'portal' | 'widget' | 'api';
  createdAt: string;
  closedAt: string | null;
  dueAt: string | null;
  projectId: string;
  projectName: string;
}

export interface SrComment {
  id: string;
  ticketId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface SrStatusLog {
  id: string;
  ticketId: string;
  fromStatus: string | null;
  toStatus: string;
  changedById: string;
  changedByName: string;
  reason: string | null;
  isLoopback: boolean;
  createdAt: string;
}

export interface SrDetail extends SrTicket {
  comments: SrComment[];
  statusHistory: SrStatusLog[];
}

export const srApi = {
  list: (params: SrListParams = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v != null && q.set(k, String(v)));
    return api.get<BackendPage<SrTicket>>(`/sr?${q}`);
  },
  detail: (id: string) => api.get<SrDetail>(`/sr/${id}`),
  create: (body: {
    title: string;
    description: string;
    category: string;
    subCategory?: string;
    projectId: string;
    sourceType?: string;
  }) => api.post<SrTicket>('/sr', body),
  changeStatus: (id: string, toStatus: string, reason?: string) =>
    api.patch<SrTicket>(`/sr/${id}/status`, { toStatus, reason }),
  addComment: (id: string, content: string) =>
    api.post<SrComment>(`/sr/${id}/comments`, { content }),
  assign: (id: string, handlerId: string) =>
    api.patch<SrTicket>(`/sr/${id}/assign`, { handlerId }),
};

// ── 프로젝트 API ──────────────────────────────────────
export interface Project {
  id: string;
  code: string;
  name: string;
  widgetKey: string | null;
  createdAt: string;
}

export const projectApi = {
  list: () => api.get<Project[]>('/projects'),
  detail: (id: string) => api.get<Project>(`/projects/${id}`),
};

// ── 사용자 API ────────────────────────────────────────
export interface UserSummary {
  id: string;
  email: string;
  displayName: string;
  globalRole: string;
}

export const userApi = {
  list: () => api.get<UserSummary[]>('/users'),
};

// ── 감사 로그 API ─────────────────────────────────────
export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorName: string;
  action: string;
  targetType: string | null;
  targetId: string | null;
  detail: string | null;
  ipAddress: string | null;
  createdAt: string;
}

export const auditApi = {
  list: (params: { page?: number; size?: number; action?: string; targetType?: string } = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v != null && q.set(k, String(v)));
    return api.get<BackendPage<AuditLogEntry>>(`/audit?${q}`);
  },
};

// ── 변경 관리 API (MASTER_SPEC §10.2) ─────────────────
export type ChgStatusCode =
  | 'plan' | 'risk_assess' | 'cab_pending' | 'ecab_pending' | 'replan'
  | 'approved' | 'in_work' | 'in_test' | 'rework' | 'deploying'
  | 'closed' | 'cancelled';

export type RiskLevel = 'high' | 'medium' | 'low';

export interface ChangeStatusLogItem {
  fromStatus: string | null;
  toStatus: string;
  changedBy: string;
  reason: string | null;
  loopback: boolean;
  createdAt: string;
}

export interface WorkLogItem {
  id: string;
  authorId: string;
  content: string;
  logType: 'work' | 'test' | 'deploy' | 'rollback';
  createdAt: string;
}

export interface CabSessionItem {
  id: string;
  boardType: 'CAB' | 'ECAB';
  status: 'pending' | 'approved' | 'rejected';
  decidedAt: string | null;
  decidedBy: string | null;
  decisionReason: string | null;
  createdAt: string;
}

export interface ChangeRequest {
  id: string;
  changeNo: string;
  projectId: string;
  title: string;
  description: string;
  changeType: string;
  impactLevel: RiskLevel | null;
  urgencyLevel: RiskLevel | null;
  riskRouting: 'CAB' | 'ECAB' | null;
  plannedStartAt: string | null;
  plannedEndAt: string | null;
  rollbackPlan: string | null;
  rollbackTemplateId: string | null;
  status: ChgStatusCode;
  requesterId: string;
  createdAt: string;
  statusHistory?: ChangeStatusLogItem[];
  workLogs?: WorkLogItem[];
  cabSessions?: CabSessionItem[];
}

export const changeApi = {
  list: (params: { page?: number; size?: number; status?: string; projectId?: string } = {}) => {
    const q = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => v != null && q.set(k, String(v)));
    return api.get<BackendPage<ChangeRequest>>(`/changes?${q}`);
  },
  detail: (id: string) => api.get<ChangeRequest>(`/changes/${id}`),
  create: (body: {
    projectId: string;
    title: string;
    description: string;
    changeType: string;
    plannedStartAt?: string;
    plannedEndAt?: string;
    rollbackPlan?: string;
  }) => api.post<ChangeRequest>('/changes', body),
  assessRisk: (id: string, impactLevel: RiskLevel, urgencyLevel: RiskLevel) =>
    api.patch<ChangeRequest>(`/changes/${id}/risk`, { impactLevel, urgencyLevel }),
  cabSubmit: (id: string) =>
    api.post<ChangeRequest>(`/changes/${id}/cab-submit`, {}),
  approve: (id: string, reason?: string) =>
    api.post<ChangeRequest>(`/changes/${id}/approve`, { reason }),
  reject: (id: string, reason: string) =>
    api.post<ChangeRequest>(`/changes/${id}/reject`, { reason }),
  addWorkLog: (id: string, content: string, logType: string) =>
    api.post<WorkLogItem>(`/changes/${id}/work-log`, { content, logType }),
  recordTestResult: (id: string, content: string, success: boolean, reason?: string) =>
    api.post<ChangeRequest>(`/changes/${id}/test-result`, { content, logType: 'test', success, reason }),
  close: (id: string) =>
    api.patch<ChangeRequest>(`/changes/${id}/close`, {}),
};

// ── 알림 API ──────────────────────────────────────────
export interface NotificationItem {
  id: string;
  type: 'task' | 'system' | 'chat';
  title: string;
  content: string;
  targetType: string | null;
  targetId: string | null;
  read: boolean;
  createdAt: string;
}

export const notificationApi = {
  list: () => api.get<{ items: NotificationItem[]; unread: number }>('/notifications'),
  markRead: (id: string) => api.patch<NotificationItem>(`/notifications/${id}/read`, {}),
  markAllRead: () => api.post<{ marked: number }>('/notifications/read-all', {}),
};

// ── 채팅 API ──────────────────────────────────────────
export interface ChatRoomItem {
  id: string;
  name: string;
  projectId: string;
  ticketId: string | null;
  lastMessage: string | null;
  lastMessageAt: string;
  unreadCount: number;
  pinned: boolean;
}

export interface ChatMessageItem {
  id: string;
  senderId: string | null;
  senderName: string;
  content: string;
  system: boolean;
  me: boolean;
  createdAt: string;
}

export const chatApi = {
  rooms: () => api.get<ChatRoomItem[]>('/chat/rooms'),
  messages: (roomId: string) => api.get<ChatMessageItem[]>(`/chat/rooms/${roomId}/messages`),
  send: (roomId: string, content: string) =>
    api.post<ChatMessageItem>(`/chat/rooms/${roomId}/messages`, { content }),
  markRead: (roomId: string) => api.post<{ ok: boolean }>(`/chat/rooms/${roomId}/read`, {}),
};

// ── 활동 피드 API ─────────────────────────────────────
export type ActivityKindCode =
  | 'audit' | 'sr_new' | 'sr_assign' | 'sr_resolved'
  | 'change_approved' | 'change_pending' | 'sla_breach';

export interface ActivityFeedItem {
  id: string;
  kind: ActivityKindCode | string;
  actor: string;
  target: string;
  message: string;
  createdAt: string;
}

export const activityApi = {
  feed: (limit = 30) => api.get<ActivityFeedItem[]>(`/activity?limit=${limit}`),
};

// ── 대시보드 KPI / 패널 API ───────────────────────────
export interface KpiItem {
  key: 'newSr' | 'inProgress' | 'slaRisk' | 'cabPending';
  label: string;
  value: number;
  sub: string;
  tone: 'navy' | 'slate' | 'danger' | 'warn';
}

export interface CabPendingItem {
  id: string;
  change_no: string;
  title: string;
  board: 'CAB' | 'ECAB';
  requester: string;
  wait_days: number;
  risk: string;
}

export interface ChangeScheduleApiItem {
  id: string;
  change_no: string;
  title: string;
  window: string;
  weekday: string;
  owner: string;
  risk: string;
  status: string;
}

export const dashboardApi = {
  kpis: () => api.get<KpiItem[]>('/dashboard/kpis'),
  cabPending: () => api.get<CabPendingItem[]>('/dashboard/cab-pending'),
  changeSchedule: () => api.get<ChangeScheduleApiItem[]>('/dashboard/change-schedule'),
};
