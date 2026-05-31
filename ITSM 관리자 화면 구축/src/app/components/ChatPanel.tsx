import React, { useState } from 'react';
import { MessageSquare, Search } from 'lucide-react';
import { ChatRoom } from '../data/mockData';
import img from 'figma:asset/76bcb382cffa9d8ff1b1223e6299142da5795614.png';

interface ChatPanelProps {
  chatRooms: ChatRoom[];
  onOpenRoom: (room: ChatRoom) => void;
  onTogglePin: (roomId: string) => void;
}

/* 프로젝트명 첫 글자로 컬러 아바타 */
const PROJECT_COLORS: string[] = [
  '#1e3a5f', '#1e3a5f', '#6b7280', '#1e3a5f', '#dc2626', '#06b6d4',
];
function getAvatarColor(name: string) {
  let hash = 0;
  for (const c of name) hash = (hash + c.charCodeAt(0)) & 0xff;
  return PROJECT_COLORS[hash % PROJECT_COLORS.length];
}

export function ChatPanel({ chatRooms, onOpenRoom, onTogglePin }: ChatPanelProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);

  const sorted = [...chatRooms].sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
  const filtered = sorted.filter(r =>
    r.requestName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    r.lastMessage.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleClick = (room: ChatRoom) => {
    setSelectedRoomId(room.id);
    onOpenRoom(room);
  };

  return (
    <div className="bg-white rounded border border-[#e5e7eb] flex flex-col h-full overflow-hidden">
      {/* Panel header */}
      <div className="flex items-center gap-2 px-4 py-2.5 border-b border-[#e5e7eb] bg-[#f5f7fa] border-l-[3px] border-l-[#1e3a5f] shrink-0">
        <span className="w-1 h-4 rounded-full bg-[#1e3a5f] shrink-0" />
        <span className="text-[13px] font-semibold text-[#1a1f36]">채팅창</span>
        {chatRooms.some(r => r.unreadCount > 0) && (
          <span className="text-[11px] bg-[#dc2626] text-white rounded-full px-1.5 py-0.5 font-bold">
            {chatRooms.reduce((s, r) => s + r.unreadCount, 0)}
          </span>
        )}
      </div>

      {/* Search */}
      <div className="px-3 py-2 border-b border-[#e5e7eb] shrink-0">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-[#f5f7fa] border border-[#e5e7eb] rounded-lg focus-within:border-[#1e3a5f] transition-all">
          <Search size={11} className="text-[#6b7280]" />
          <input
            type="text"
            placeholder="채팅방 검색..."
            className="flex-1 text-[11.5px] text-[#1a1f36] bg-transparent outline-none placeholder-[#9ca3af]"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Room list */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#e5e7eb]">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-24 gap-2 text-[#9ca3af]">
            <MessageSquare size={20} className="opacity-40" />
            <span className="text-[11.5px]">검색 결과가 없습니다.</span>
          </div>
        ) : (
          filtered.map(room => {
            const color = getAvatarColor(room.projectName);
            return (
              <div
                key={room.id}
                className={`flex items-start gap-2.5 px-3 py-2.5 cursor-pointer hover:bg-[#fafbfc] transition-colors ${
                  selectedRoomId === room.id ? 'bg-[#f5f7fa]' : ''
                }`}
                onClick={() => handleClick(room)}
              >
                {/* Avatar */}
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 text-white text-[11.5px] font-bold shadow-sm"
                  style={{ background: color }}
                >
                  {room.projectName.slice(0, 1)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-[11.5px] font-semibold text-[#1a1f36] truncate">{room.requestName}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {room.unreadCount > 0 && (
                        <span className="bg-[#1e3a5f] text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold min-w-[16px] text-center">
                          {room.unreadCount}
                        </span>
                      )}
                      <span className="text-[11px] text-[#9ca3af]">{room.daysAgo}일 전</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[11px] text-[#6b7280] truncate flex-1">{room.lastMessage}</p>
                    <button
                      onClick={e => { e.stopPropagation(); onTogglePin(room.id); }}
                      className="shrink-0 hover:opacity-100 transition-opacity"
                      title="고정"
                    >
                      <img
                        src={img}
                        alt="pin"
                        className="w-3 h-3 object-contain"
                        style={{ opacity: room.pinned ? 0.9 : 0.25 }}
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
