import React, { useState, useRef, useEffect } from 'react';
import { X, Send, Paperclip, Search } from 'lucide-react';
import { ChatRoom, ChatMessage } from '../../data/mockData';
import { chatApi } from '../../../lib/api';
import { chatMessageItemToChatMessage } from '../../../lib/adapters';

interface ChatRoomModalProps {
  room: ChatRoom;
  onClose: () => void;
}

export function ChatRoomModal({ room, onClose }: ChatRoomModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatApi.messages(room.id).then(r => {
      if (r.data) setMessages(r.data.map(chatMessageItemToChatMessage));
    });
    chatApi.markRead(room.id).catch(() => {});
  }, [room.id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;
    const content = newMessage;
    setNewMessage('');
    const res = await chatApi.send(room.id, content);
    if (res.data) setMessages(prev => [...prev, chatMessageItemToChatMessage(res.data!)]);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col"
        style={{ height: '75vh', maxHeight: 600 }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#ceeaff] flex items-center justify-center text-[#0f2440] text-sm font-bold">
              {room.projectName[0]}
            </div>
            <div>
              <div className="text-sm font-semibold text-[#444]">{room.requestName}</div>
              <div className="text-xs text-[#727272]">{room.projectName}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <Search size={15} className="text-[#1e3a5f]" />
            </button>
            <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={16} className="text-gray-400" />
            </button>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3 bg-[#fafbfc]">
          {messages.map(msg => (
            <div key={msg.id}>
              {msg.isSystem ? (
                <div className="flex justify-center">
                  <span className="text-xs text-[#adadad] bg-white rounded-full px-3 py-1 shadow-sm">{msg.content}</span>
                </div>
              ) : msg.isMe ? (
                <div className="flex flex-col items-end gap-1">
                  <div className="max-w-[75%] bg-[#1e3a5f] text-white text-sm rounded-2xl rounded-tr-sm px-4 py-2.5 shadow-sm">
                    {msg.content}
                  </div>
                  <span className="text-xs text-[#adadad]">{msg.time}</span>
                </div>
              ) : (
                <div className="flex items-start gap-2">
                  <div className="w-7 h-7 rounded-full bg-[#dee5ef] flex items-center justify-center text-xs font-semibold text-[#1e3a5f] flex-shrink-0 mt-0.5">
                    {msg.sender[0]}
                  </div>
                  <div>
                    <div className="text-xs text-[#727272] mb-1">{msg.sender}</div>
                    <div className="max-w-[75%] bg-white text-[#444] text-sm rounded-2xl rounded-tl-sm px-4 py-2.5 shadow-sm">
                      {msg.content}
                    </div>
                    <span className="text-xs text-[#adadad] mt-1 block">{msg.time}</span>
                  </div>
                </div>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 border-t border-gray-100 bg-white rounded-b-2xl">
          <div className="flex items-center gap-2 bg-[#fafbfc] rounded-xl px-3 py-2 border border-[#e2e2e2] focus-within:border-[#1e3a5f] transition-colors">
            <button className="p-1 hover:text-[#1e3a5f] transition-colors text-[#adadad]">
              <Paperclip size={15} />
            </button>
            <input
              type="text"
              placeholder="메시지를 입력하세요..."
              className="flex-1 text-sm text-[#444] bg-transparent outline-none placeholder-[#adadad]"
              value={newMessage}
              onChange={e => setNewMessage(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
            />
            <button
              onClick={handleSend}
              disabled={!newMessage.trim()}
              className="p-1.5 bg-[#1e3a5f] text-white rounded-lg hover:bg-[#1e3a5f] transition-colors disabled:opacity-40"
            >
              <Send size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
