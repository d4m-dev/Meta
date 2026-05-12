import { formatDistanceToNow } from '../lib/utils';
import { useNotifications } from '../hooks/useNotifications';
import Avatar from './Avatar';
import { Bell, CheckCheck } from 'lucide-react';
import type { EnrichedNotification } from '../hooks/useNotifications';

const TYPE_LABELS: Record<string, string> = {
  friend_request: 'sent you a friend request',
  friend_accept: 'accepted your friend request',
  reaction: 'reacted to your post',
  comment: 'commented on your post',
  mention: 'mentioned you',
  share: 'shared your post',
};

interface Props {
  onClose: () => void;
  onNavigate: (page: string, params?: Record<string, string>) => void;
}

export default function NotificationsPanel({ onClose, onNavigate }: Props) {
  const { notifications, markAllRead, markRead } = useNotifications();

  function handleClick(n: EnrichedNotification) {
    markRead(n.id);
    if (n.target_type === 'post' && n.target_id) {
      onNavigate('post', { postId: n.target_id });
    } else if (n.type === 'friend_request' || n.type === 'friend_accept') {
      onNavigate('profile', { userId: n.actor_id });
    }
    onClose();
  }

  return (
    <div className="w-80 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700">
        <h3 className="font-semibold text-slate-200 flex items-center gap-2">
          <Bell className="w-4 h-4" /> Notifications
        </h3>
        <button
          onClick={markAllRead}
          className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
        >
          <CheckCheck className="w-3.5 h-3.5" /> Mark all read
        </button>
      </div>
      <div className="max-h-96 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="px-4 py-8 text-center text-slate-500 text-sm">No notifications yet</div>
        ) : (
          notifications.map(n => (
            <button
              key={n.id}
              onClick={() => handleClick(n)}
              className={`w-full flex items-start gap-3 px-4 py-3 hover:bg-slate-700/50 transition-colors border-b border-slate-700/50 last:border-0 ${!n.is_read ? 'bg-blue-600/5' : ''}`}
            >
              <Avatar profile={n.actor} size="sm" className="mt-0.5 flex-shrink-0" />
              <div className="flex-1 text-left min-w-0">
                <p className="text-sm text-slate-300">
                  <span className="font-medium text-slate-200">{n.actor.full_name || n.actor.username}</span>
                  {' '}{TYPE_LABELS[n.type] || n.type}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">{formatDistanceToNow(n.created_at)}</p>
              </div>
              {!n.is_read && <div className="w-2 h-2 bg-blue-500 rounded-full mt-2 flex-shrink-0" />}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
