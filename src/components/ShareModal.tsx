import { useState } from 'react';
import { X, Send, Globe, Users, Lock } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { EnrichedPost, PrivacyType } from '../lib/database.types';
import Avatar from './Avatar';

interface Props {
  post: EnrichedPost;
  onClose: () => void;
  onShared: () => void;
}

export default function ShareModal({ post, onClose, onShared }: Props) {
  const { user, profile } = useAuth();
  const [caption, setCaption] = useState('');
  const [privacy, setPrivacy] = useState<PrivacyType>('public');
  const [loading, setLoading] = useState(false);

  async function share() {
    if (!user) return;
    setLoading(true);
    const { data: newPost } = await supabase.from('posts').insert({
      user_id: user.id,
      content: caption,
      privacy,
      shared_from_id: post.id,
    }).select().maybeSingle();

    if (newPost && post.user_id !== user.id) {
      await supabase.from('notifications').insert({
        user_id: post.user_id, actor_id: user.id,
        type: 'share', target_id: post.id, target_type: 'post',
      });
    }
    setLoading(false);
    onShared();
    onClose();
  }

  if (!profile) return null;

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700">
          <h2 className="font-semibold text-slate-200">Share Post</h2>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-4">
          <div className="flex gap-3">
            <Avatar profile={profile} size="md" />
            <div className="flex-1">
              <p className="text-sm font-medium text-slate-200">{profile.full_name}</p>
              <select
                value={privacy}
                onChange={e => setPrivacy(e.target.value as PrivacyType)}
                className="mt-1 bg-slate-700 border border-slate-600 rounded-lg px-2 py-1 text-slate-300 text-xs focus:outline-none"
              >
                <option value="public">Public</option>
                <option value="friends">Friends</option>
                <option value="private">Only me</option>
              </select>
            </div>
          </div>
          <textarea
            placeholder="Say something about this..."
            value={caption}
            onChange={e => setCaption(e.target.value)}
            rows={3}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none"
          />
          <div className="border border-slate-600/50 rounded-xl p-3 bg-slate-900/30">
            <div className="flex items-center gap-2 mb-1">
              <Avatar profile={post.profile} size="xs" />
              <span className="text-xs text-slate-400 font-medium">{post.profile.full_name}</span>
            </div>
            <p className="text-slate-400 text-sm line-clamp-2">{post.content || '[No text]'}</p>
          </div>
          <button
            onClick={share}
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl transition-all"
          >
            {loading ? <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-4 h-4" />}
            Share Now
          </button>
        </div>
      </div>
    </div>
  );
}
