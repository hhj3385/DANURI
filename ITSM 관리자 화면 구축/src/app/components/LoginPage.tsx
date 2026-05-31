import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import { Eye, EyeOff, Lock, Mail, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string })?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('이메일과 비밀번호를 입력하세요.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f7fa] flex flex-col items-center justify-center px-4">

      {/* 카드 */}
      <div className="w-full max-w-[380px] bg-white border border-[#e5e7eb] rounded shadow-sm overflow-hidden">

        {/* 헤더 */}
        <div className="bg-[#0f2440] px-8 py-7 flex flex-col items-center gap-2">
          <div className="w-10 h-10 rounded border-2 border-[#3b82f6] flex items-center justify-center text-[#3b82f6] font-extrabold text-[18px]">
            D
          </div>
          <div className="text-white font-bold text-[15px] tracking-wide">DANURI ITSM</div>
          <div className="text-[11.5px] text-[#6b7e93] tracking-wider">통합 IT 서비스 관리 시스템</div>
        </div>

        {/* 폼 */}
        <form onSubmit={handleSubmit} className="px-8 py-7 flex flex-col gap-4">
          <p className="text-[12.5px] font-semibold text-[#1e3a5f] mb-1">관리자 로그인</p>

          {/* 이메일 */}
          <div className="flex flex-col gap-1">
            <label className="text-[12px] text-[#4b5563] font-medium" htmlFor="email">이메일</label>
            <div className="relative">
              <Mail size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af]" />
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@danuri.local"
                className="w-full pl-8 pr-3 py-2 text-[13px] border border-[#d1d5db] rounded outline-none
                           focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20 transition-colors
                           placeholder:text-[#9ca3af]"
              />
            </div>
          </div>

          {/* 비밀번호 */}
          <div className="flex flex-col gap-1">
            <label className="text-[12px] text-[#4b5563] font-medium" htmlFor="password">비밀번호</label>
            <div className="relative">
              <Lock size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af]" />
              <input
                id="password"
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-8 pr-9 py-2 text-[13px] border border-[#d1d5db] rounded outline-none
                           focus:border-[#3b82f6] focus:ring-2 focus:ring-[#3b82f6]/20 transition-colors
                           placeholder:text-[#9ca3af]"
              />
              <button
                type="button"
                onClick={() => setShowPw(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af] hover:text-[#6b7280]"
                aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 표시'}
              >
                {showPw ? <EyeOff size={13} /> : <Eye size={13} />}
              </button>
            </div>
          </div>

          {/* 오류 메시지 */}
          {error && (
            <div className="flex items-center gap-2 bg-[#fee2e2] border border-[#fca5a5] rounded px-3 py-2">
              <AlertCircle size={13} className="text-[#b91c1c] shrink-0" />
              <p className="text-[12px] text-[#b91c1c]">{error}</p>
            </div>
          )}

          {/* 로그인 버튼 */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#1e3a5f] hover:bg-[#0f2440] text-white text-[13px] font-semibold
                       rounded transition-colors disabled:opacity-60 disabled:cursor-not-allowed mt-1"
          >
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        {/* 하단 링크 */}
        <div className="px-8 pb-6 flex justify-between text-[11.5px] text-[#6b7280]">
          <button className="hover:text-[#1e3a5f] hover:underline">비밀번호 재설정</button>
          <button className="hover:text-[#1e3a5f] hover:underline">시스템 관리자 문의</button>
        </div>
      </div>

      {/* 버전 표시 */}
      <p className="mt-4 text-[11px] text-[#9ca3af]">DANURI ITSM v1.0 · 폐쇄망 모드</p>
    </div>
  );
}
