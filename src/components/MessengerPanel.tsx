import { useState, useEffect, useRef } from 'react';
import { X, Send, ChevronLeft, MessageCircle } from 'lucide-react';
import { useConversations, useChat } from '../hooks/useMessages';
import { useAuth } from '../contexts/AuthContext';
import Avatar from './Avatar';
import { formatTime, formatDistanceToNow } from '../lib/utils';
import type { Profile } from '../lib/database.types';
import { supabase } from '../lib/supabase';

interface Props {
  onClose: () => void;
  initialPartnerId?: string | null;
}

export default function MessengerPanel({ onClose, initialPartnerId }: Props) {
  const { user } = useAuth();
  const { conversations, loading: convoLoading, reload: reloadConvos } = useConversations();
  const [activePartnerId, setActivePartnerId] = useState<string | null>(initialPartnerId ?? null);
  const [message, setMessage] = useState('');
  const { messages, loading: chatLoading, partner, sendMessage } = useChat(activePartnerId);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (searchQuery.length < 2) { setSearchResults([]); return; }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .neq('id', user?.id ?? '')
        .limit(8);
      setSearchResults(data || []);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, user]);

  async function handleSend() {
    if (!message.trim() || !activePartnerId) return;
    await sendMessage(message);
    setMessage('');
    reloadConvos();
  }

  return (
    <div className="fixed bottom-0 right-4 w-80 bg-slate-800 border border-slate-700 rounded-t-2xl shadow-2xl z-50 flex flex-col" style={{ height: '480px' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700 flex-shrink-0">
        <div className="flex items-center gap-2">
          {activePartnerId && (
            <button onClick={() => setActivePartnerId(null)} className="text-slate-500 hover:text-slate-300 transition-colors">
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}
          <MessageCircle className="w-4 h-4 text-blue-400" />
          <h3 className="font-semibold text-slate-200 text-sm">
            {activePartnerId && partner ? partner.full_name || partner.username : 'Messages'}
          </h3>
        </div>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      {!activePartnerId ? (
        /* Conversation list */
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="px-3 py-2 flex-shrink-0">
            <input
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
          </div>
          <div className="flex-1 overflow-y-auto">
            {searchQuery.length >= 2 ? (
              searchResults.map(p => (
                <button key={p.id} onClick={() => { setActivePartnerId(p.id); setSearchQuery(''); setSearchResults([]); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-700/50 transition-colors">
                  <Avatar profile={p} size="sm" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-slate-200">{p.full_name || p.username}</p>
                    <p className="text-xs text-slate-500">@{p.username}</p>
                  </div>
                </button>
              ))
            ) : convoLoading ? (
              <div className="px-4 py-4 text-sm text-slate-500">Loading...</div>
            ) : conversations.length === 0 ? (
              <div className="px-4 py-8 text-center text-slate-500 text-sm">
                <p>No conversations yet</p>
                <p className="text-xs mt-1">Search to start a chat</p>
              </div>
            ) : (
              conversations.map(c => (
                <button key={c.partner.id} onClick={() => setActivePartnerId(c.partner.id)}
                  className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-slate-700/50 transition-colors">
                  <Avatar profile={c.partner} size="sm" />
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{c.partner.full_name || c.partner.username}</p>
                    <p className="text-xs text-slate-500 truncate">{c.last_message?.content ?? 'No messages'}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {c.last_message && <span className="text-xs text-slate-600">{formatDistanceToNow(c.last_message.created_at)}</span>}
                    {c.unread_count > 0 && (
                      <span className="w-4 h-4 bg-blue-500 rounded-full text-xs text-white flex items-center justify-center">{c.unread_count}</span>
                    )}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      ) : (
        /* Chat view */
        <div className="flex flex-col flex-1 overflow-hidden">
          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2">
            {chatLoading ? (
              <div className="text-center text-slate-500 text-sm py-4">Loading messages...</div>
            ) : messages.length === 0 ? (
              <div className="text-center text-slate-500 text-sm py-8">Start a conversation!</div>
            ) : (
              messages.map(m => {
                const isMe = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[75%] rounded-2xl px-3 py-2 text-sm ${
                      isMe
                        ? 'bg-blue-600 text-white rounded-br-sm'
                        : 'bg-slate-700 text-slate-200 rounded-bl-sm'
                    }`}>
                      <p>{m.content}</p>
                      <p className={`text-xs mt-0.5 ${isMe ? 'text-blue-200' : 'text-slate-500'}`}>
                        {formatTime(m.created_at)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>
          <div className="px-3 py-2 flex gap-2 border-t border-slate-700 flex-shrink-0">
            <input
              type="text"
              placeholder="Message..."
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
              className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
            <button
              onClick={handleSend}
              disabled={!message.trim()}
              className="p-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-xl transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
