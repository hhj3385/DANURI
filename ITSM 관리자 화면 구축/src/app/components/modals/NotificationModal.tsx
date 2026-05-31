import React from 'react';
import { X, Bell, AlertTriangle, CheckCircle, MessageSquare } from 'lucide-react';
import { Notification } from '../../data/mockData';

interface NotificationModalProps {
  notifications: Notification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

const typeIcons = {
  task: <CheckCircle size={14} className="text-[#1e3a5f]" />,
  system: <AlertTriangle size={14} className="text-[#6b7280]" />,
  chat: <MessageSquare size={14} className="text-[#1e3a5f]" />,
};

export function NotificationModal({ notifications, onClose, onMarkRead, onMarkAllRead }: NotificationModalProps) {
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end pt-16 pr-4" onClick={onClose}>
      <div
        className="relative bg-white rounded-2xl shadow-2xl w-96 max-h-[70vh] flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-[#1e3a5f]" />
            <h3 className="text-sm font-semibold text-[#444]">알림</h3>
            {unreadCount > 0 && (
              <span className="bg-[#dc2626] text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button onClick={onMarkAllRead} className="text-xs text-[#1e3a5f] hover:text-[#1e3a5f]">
                모두 읽음
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-gray-100 transition-colors">
              <X size={15} className="text-gray-400" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-gray-50">
          {notifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-[#adadad]">
              <Bell size={28} className="mb-2 opacity-40" />
              <p className="text-sm">알림이 없습니다.</p>
            </div>
          ) : (
            notifications.map(n => (
              <div
                key={n.id}
                className={`px-5 py-3.5 cursor-pointer hover:bg-[#fafbfc] transition-colors ${!n.read ? 'bg-[#f5f7fa]' : ''}`}
                onClick={() => onMarkRead(n.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5">{typeIcons[n.type]}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-[#444] truncate">{n.title}</span>
                      {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-[#1e3a5f] flex-shrink-0" />}
                    </div>
                    <p className="text-xs text-[#727272] mt-0.5 leading-relaxed">{n.content}</p>
                    <span className="text-xs text-[#adadad] mt-1 block">{n.time}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
