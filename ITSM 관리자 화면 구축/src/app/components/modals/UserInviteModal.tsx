import React, { useEffect, useState } from 'react';
import { X, Search, UserPlus, CheckCircle, Mail } from 'lucide-react';
import { userApi, UserSummary } from '../../../lib/api';

interface UserInviteModalProps {
  onClose: () => void;
}

export function UserInviteModal({ onClose }: UserInviteModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('담당자');
  const [invitedIds, setInvitedIds] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [members, setMembers] = useState<UserSummary[]>([]);

  useEffect(() => {
    userApi.list().then(r => { if (r.data) setMembers(r.data); }).catch(() => {});
  }, []);

  const filtered = members.filter(m =>
    m.displayName.includes(searchQuery) || m.email.includes(searchQuery)
  );

  const handleInvite = (id: string) => {
    setInvitedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSendInvite = () => {
    setSent(true);
    setTimeout(() => {
      setSent(false);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <UserPlus size={18} className="text-[#1e3a5f]" />
            <h2 className="text-base font-semibold text-[#444]">사용자 초대</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Email invite */}
          <div>
            <label className="block text-xs font-medium text-[#727272] mb-1.5">이메일로 초대</label>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 px-3 py-2 border border-[#1e3a5f] rounded-lg bg-white">
                <Mail size={14} className="text-[#1e3a5f] flex-shrink-0" />
                <input
                  type="email"
                  placeholder="이메일 주소 입력..."
                  className="flex-1 text-sm text-[#444] outline-none placeholder-[#adadad]"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
              <select
                className="px-3 py-2 border border-gray-200 rounded-lg text-sm text-[#444] bg-white focus:outline-none focus:border-[#1e3a5f]"
                value={selectedRole}
                onChange={e => setSelectedRole(e.target.value)}
              >
                <option>담당자</option>
                <option>관리자</option>
                <option>뷰어</option>
              </select>
            </div>
          </div>

          {/* Search existing members */}
          <div>
            <label className="block text-xs font-medium text-[#727272] mb-1.5">기존 팀원 검색</label>
            <div className="flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg bg-[#fafbfc] mb-2">
              <Search size={13} className="text-[#adadad]" />
              <input
                type="text"
                placeholder="이름, 이메일, 부서 검색..."
                className="flex-1 text-sm text-[#444] outline-none bg-transparent placeholder-[#adadad]"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {filtered.map(member => (
                <div
                  key={member.id}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                    invitedIds.includes(member.id) ? 'bg-[#dee5ef]' : 'hover:bg-[#fafbfc]'
                  }`}
                  onClick={() => handleInvite(member.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#ceeaff] flex items-center justify-center text-[#0f2440] text-sm font-semibold">
                      {member.displayName[0]}
                    </div>
                    <div>
                      <div className="text-sm font-medium text-[#444]">{member.displayName}</div>
                      <div className="text-xs text-[#727272]">{member.email} · {member.globalRole}</div>
                    </div>
                  </div>
                  {invitedIds.includes(member.id) ? (
                    <CheckCircle size={16} className="text-[#1e3a5f]" />
                  ) : (
                    <div className="w-4 h-4 rounded-full border-2 border-gray-300" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {invitedIds.length > 0 && (
            <div className="text-xs text-[#1e3a5f] font-medium">
              {invitedIds.length}명 선택됨
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-6 py-4 border-t border-gray-100 bg-[#fafbfc] rounded-b-2xl">
          <button onClick={onClose} className="px-4 py-2 text-sm text-[#727272] border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors">
            취소
          </button>
          <button
            onClick={handleSendInvite}
            disabled={invitedIds.length === 0 && !email}
            className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-[#54afff]/80 rounded-lg hover:bg-[#1e3a5f] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {sent ? <><CheckCircle size={14} /> 초대 완료!</> : <><UserPlus size={14} /> 초대 보내기</>}
          </button>
        </div>
      </div>
    </div>
  );
}
