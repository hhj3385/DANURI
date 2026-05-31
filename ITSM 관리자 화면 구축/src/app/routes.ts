import { createBrowserRouter, redirect } from 'react-router';
import { Layout } from './components/Layout';
import { Dashboard } from './components/Dashboard';
import { SrDashboard } from './components/SrDashboard';
import { SlaDashboard } from './components/SlaDashboard';
import { ChangeDashboard } from './components/ChangeDashboard';
import { AuditLog } from './components/AuditLog';
import { SrInbox } from './components/SrInbox';
import { SrDetail } from './components/SrDetail';
import { UserManagement } from './components/UserManagement';
import { ProjectManagement } from './components/ProjectManagement';
import { FaqManagement } from './components/FaqManagement';
import { SlaStats } from './components/SlaStats';
import { EnvironmentSettings } from './components/EnvironmentSettings';
import { CustomerPortal } from './components/CustomerPortal';
import { LoginPage } from './components/LoginPage';
import { ChangeList } from './components/ChangeList';
import { ChangeDetail } from './components/ChangeDetail';
import { isAuthenticated } from '../lib/auth';

// 인증 가드 — 비로그인 시 /login으로 리다이렉트
function requireAuth() {
  if (!isAuthenticated()) {
    return redirect('/login');
  }
  return null;
}

// 이미 로그인한 경우 /login 접근 시 대시보드로
function redirectIfAuthed() {
  if (isAuthenticated()) {
    return redirect('/');
  }
  return null;
}

export const router = createBrowserRouter([
  // 공개 라우트
  { path: '/login', Component: LoginPage, loader: redirectIfAuthed },
  { path: '/portal', Component: CustomerPortal },

  // 보호된 관리자 라우트
  {
    path: '/',
    Component: Layout,
    loader: requireAuth,
    children: [
      { index: true,                Component: Dashboard },
      { path: 'sr-dashboard',       Component: SrDashboard },
      { path: 'sla-dashboard',      Component: SlaDashboard },
      { path: 'change-dashboard',   Component: ChangeDashboard },
      { path: 'audit-log',          Component: AuditLog },
      { path: 'sr-inbox',           Component: SrInbox },
      { path: 'sr/:id',             Component: SrDetail },
      { path: 'users',              Component: UserManagement },
      { path: 'projects',           Component: ProjectManagement },
      { path: 'faq',                Component: FaqManagement },
      { path: 'sla-stats',          Component: SlaStats },
      { path: 'settings',           Component: EnvironmentSettings },
      { path: 'changes',            Component: ChangeList },
      { path: 'changes/:id',        Component: ChangeDetail },
    ],
  },
]);
