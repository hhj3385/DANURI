// 이 파일에는 UI 표현용 상수/타입만 남깁니다.
// 실제 데이터는 모두 백엔드 API(src/lib/api.ts)에서 로드합니다.

export type TaskStatus =
  | 'AI 분류 중'
  | '미분류'
  | '신규 접수'
  | '담당 지정'
  | '처리중'
  | '재배정'
  | '처리 완료'
  | '종결'
  | '오류';

export interface Task {
  id: string;                  // 백엔드 sr_ticket.id (uuid)
  eventName: string;           // 백엔드 ticket_no (예: SR-2026-0001)
  title: string;
  project: string;
  requestType: string;
  subType: string;
  date: string;
  daysAgo: number;
  status: TaskStatus;
  assignee: string;
  estimatedTime: string;
  starred: boolean;
  pinned: boolean;
  typeColor: string;
  description: string;
  priority: '높음' | '중간' | '낮음';
}

export interface RequestSubType {
  label: string;
  description: string;
}

export interface RequestTypeDefinition {
  label: string;
  color: string;
  iconColor: string;
  subTypes: RequestSubType[];
}

export const REQUEST_TYPE_TREE: RequestTypeDefinition[] = [
  {
    label: '서비스 요청',
    color: '#e1f3ff',
    iconColor: '#3d90fd',
    subTypes: [
      { label: '접근 권한',       description: 'SSH / VPN / 시스템 접근 권한 발급' },
      { label: '계정 관리',       description: '계정 생성·수정·삭제·비밀번호 초기화' },
      { label: '소프트웨어 설치', description: '업무용 소프트웨어 설치 및 라이선스 발급' },
      { label: '하드웨어 지원',   description: 'PC·주변기기 지급 및 교체 요청' },
      { label: '백업 / 복구',     description: '데이터 백업 설정 및 복구 요청' },
      { label: '기타 서비스',     description: '위 항목에 해당하지 않는 서비스 요청' },
    ],
  },
  {
    label: '장애',
    color: '#ffe4e4',
    iconColor: '#dc2626',
    subTypes: [
      { label: '네트워크',       description: '인터넷·내부망 연결 불가 및 속도 저하' },
      { label: '서버',           description: '서버 다운·과부하·응답 없음' },
      { label: '이메일',         description: '메일 수신·발신·첨부파일 오류' },
      { label: '데이터베이스',   description: 'DB 연결 오류·쿼리 실패·데이터 불일치' },
      { label: '응용 프로그램',  description: '업무 시스템·ERP·그룹웨어 오류' },
      { label: '보안 사고',      description: '랜섬웨어·계정 탈취·비정상 접근 탐지' },
    ],
  },
  {
    label: '문의',
    color: '#ede9fe',
    iconColor: '#6366f1',
    subTypes: [
      { label: '일반 문의',   description: 'IT 서비스 관련 일반적인 질문' },
      { label: '기술 지원',   description: '사용 방법 및 오류 해결 안내' },
      { label: '정책·절차',  description: '사내 IT 정책 및 업무 절차 안내' },
      { label: '교육 요청',  description: '시스템 사용 교육 및 매뉴얼 요청' },
    ],
  },
  {
    label: '점검',
    color: '#e8f5e9',
    iconColor: '#059669',
    subTypes: [
      { label: '정기 점검',       description: '월간·분기 정기 인프라 점검' },
      { label: '보안 점검',       description: '취약점 스캔 및 보안 감사' },
      { label: '성능 점검',       description: '서버·DB·네트워크 성능 모니터링' },
      { label: '규정 준수 점검',  description: '컴플라이언스·감사 대응 점검' },
    ],
  },
  {
    label: '보안',
    color: '#fde8ff',
    iconColor: '#a855f7',
    subTypes: [
      { label: '취약점 점검',       description: '시스템·애플리케이션 취약점 진단' },
      { label: '보안 사고 대응',    description: '침해 사고 분석 및 차단 조치' },
      { label: '접근 권한 감사',    description: '불필요한 계정·권한 검토 및 정리' },
      { label: '보안 정책 수립',    description: '신규 보안 기준·가이드라인 수립' },
    ],
  },
];

export interface ChatRoom {
  id: string;
  projectName: string;
  requestName: string;
  lastMessage: string;
  daysAgo: number;
  unreadCount: number;
  pinned: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  sender: string;
  content: string;
  time: string;
  isSystem: boolean;
  isMe: boolean;
}

export interface Notification {
  id: string;
  title: string;
  content: string;
  time: string;
  read: boolean;
  type: 'task' | 'system' | 'chat';
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
}

export const recentSearches = ['서버 접근', '네트워크 장애', 'ERP 업그레이드', '이메일'];

export interface KpiMetric {
  key: 'newSr' | 'inProgress' | 'slaRisk' | 'cabPending';
  label: string;
  value: number;
  sub: string;
  trend?: { delta: number; positive: boolean };
  tone: 'navy' | 'slate' | 'danger' | 'warn';
}

export type ActivityKind = 'sr_new' | 'sr_assign' | 'sr_resolved' | 'change_approved' | 'sla_breach' | 'audit';

export interface ActivityItem {
  id: string;
  time: string;
  kind: ActivityKind;
  actor: string;
  target: string;
  message: string;
}

export interface ChangeScheduleItem {
  id: string;
  changeId: string;
  title: string;
  window: string;
  weekday: string;
  owner: string;
  risk: '높음' | '중간' | '낮음';
  status: '예정' | '진행' | '완료';
}

export interface CabRequest {
  id: string;
  changeId: string;
  title: string;
  board: 'CAB' | 'ECAB';
  requester: string;
  waitDays: number;
  risk: '높음' | '중간' | '낮음';
}
