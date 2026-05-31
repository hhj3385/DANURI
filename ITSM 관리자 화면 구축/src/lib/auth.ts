// 인증 유틸리티 — JWT 저장/조회/삭제
// sessionStorage 사용: 탭 닫으면 자동 만료, XSS 위험 최소화

const BASE_URL = (import.meta.env.VITE_API_BASE_URL as string) || 'http://localhost:8080/api/v1';

export interface AuthUser {
  id: string;
  email: string;
  displayName: string;
  globalRole: 'super_admin' | 'internal' | 'customer' | 'general';
  tenantId: string;
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export async function login(email: string, password: string): Promise<LoginResult> {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const json = await res.json();

  if (!res.ok || json.error) {
    throw new Error(json.error?.message ?? '로그인에 실패했습니다.');
  }

  const result: LoginResult = json.data;
  sessionStorage.setItem('danuri_access_token', result.accessToken);
  sessionStorage.setItem('danuri_refresh_token', result.refreshToken);
  sessionStorage.setItem('danuri_tenant_id', result.user.tenantId);
  sessionStorage.setItem('danuri_user', JSON.stringify(result.user));
  return result;
}

export function logout() {
  sessionStorage.removeItem('danuri_access_token');
  sessionStorage.removeItem('danuri_refresh_token');
  sessionStorage.removeItem('danuri_tenant_id');
  sessionStorage.removeItem('danuri_user');
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = sessionStorage.getItem('danuri_user');
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function isAuthenticated(): boolean {
  return !!sessionStorage.getItem('danuri_access_token');
}
