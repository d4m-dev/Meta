import { useState } from 'react';
import { Globe, Users, Lock, MessageCircle, Share2, MoreHorizontal, Trash2, Edit3, X, Check } from 'lucide-react';
import type { EnrichedPost, ReactionType } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Avatar from './Avatar';
import ReactionButton from './ReactionButton';
import CommentsSection from './CommentsSection';
import { formatDistanceToNow } from '../lib/utils';

const PRIVACY_ICONS: Record<string, React.ReactNode> = {
  public: <Globe className="w-3 h-3" />,
  friends: <Users className="w-3 h-3" />,
  private: <Lock className="w-3 h-3" />,
};

interface Props {
  post: EnrichedPost;
  onDelete: (postId: string) => void;
  onUpdate: (postId: string, updates: Partial<EnrichedPost>) => void;
  onNavigate: (page: string, params?: Record<string, string>) => void;
  onShare: (post: EnrichedPost) => void;
}

export default function PostCard({ post, onDelete, onUpdate, onNavigate, onShare }: Props) {
  const { user } = useAuth();
  const [showComments, setShowComments] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editContent, setEditContent] = useState(post.content);
  const [localPost, setLocalPost] = useState(post);

  const isOwner = user?.id === post.user_id;

  async function handleDelete() {
    await supabase.from('posts').delete().eq('id', post.id);
    onDelete(post.id);
  }

  async function handleEdit() {
    if (!editContent.trim()) return;
    const { data } = await supabase.from('posts')
      .update({ content: editContent, updated_at: new Date().toISOString() })
      .eq('id', post.id).select().maybeSingle();
    if (data) {
      onUpdate(post.id, { content: editContent });
      setLocalPost(p => ({ ...p, content: editContent }));
    }
    setEditing(false);
  }

  function handleReactionChange(type: ReactionType | null, delta: number) {
    const prev = localPost;
    const newCounts = { ...prev.reaction_counts };
    if (type && prev.user_reaction && type !== prev.user_reaction) {
      newCounts[prev.user_reaction] = Math.max(0, newCounts[prev.user_reaction] - 1);
      newCounts[type] = (newCounts[type] || 0) + 1;
    } else if (type) {
      newCounts[type] = (newCounts[type] || 0) + 1;
    } else if (prev.user_reaction) {
      newCounts[prev.user_reaction] = Math.max(0, newCounts[prev.user_reaction] - 1);
    }
    setLocalPost(p => ({
      ...p,
      user_reaction: type,
      reaction_counts: newCounts,
      total_reactions: p.total_reactions + delta,
    }));
  }

  async function handleShare() {
    if (!user) return;
    onShare(localPost);
  }

  return (
    <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-md hover:border-slate-600/50 transition-all">
      {/* Header */}
      <div className="flex items-start justify-between px-4 pt-4 pb-2">
        <button
          onClick={() => onNavigate('profile', { userId: post.profile.id })}
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
        >
          <Avatar profile={post.profile} size="md" />
          <div className="text-left">
            <p className="font-semibold text-slate-200 text-sm leading-tight">{post.profile.full_name || post.profile.username}</p>
            <div className="flex items-center gap-1 text-slate-500 text-xs mt-0.5">
              <span>{formatDistanceToNow(post.created_at)}</span>
              <span>·</span>
              {PRIVACY_ICONS[post.privacy]}
            </div>
          </div>
        </button>

        {isOwner && (
          <div className="relative">
            <button
              onClick={() => setShowMenu(s => !s)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-slate-700/50 transition-all"
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-full mt-1 w-40 bg-slate-800 border border-slate-700 rounded-xl shadow-xl z-10 overflow-hidden">
                <button
                  onClick={() => { setEditing(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-700 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </button>
                <button
                  onClick={() => { handleDelete(); setShowMenu(false); }}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-400 hover:bg-red-400/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Shared from */}
      {post.shared_post && (
        <div className="mx-4 mb-2 border border-slate-600/50 rounded-xl p-3 bg-slate-900/30">
          <div className="flex items-center gap-2 mb-1">
            <Avatar profile={(post.shared_post as EnrichedPost).profile} size="xs" />
            <span className="text-xs text-slate-400 font-medium">{(post.shared_post as EnrichedPost).profile?.full_name}</span>
          </div>
          <p className="text-slate-400 text-sm">{post.shared_post.content}</p>
        </div>
      )}

      {/* Content */}
      <div className="px-4 pb-2">
        {editing ? (
          <div className="flex gap-2">
            <textarea
              value={editContent}
              onChange={e => setEditContent(e.target.value)}
              rows={3}
              className="flex-1 bg-slate-900/50 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none"
            />
            <div className="flex flex-col gap-1">
              <button onClick={handleEdit} className="p-1.5 text-green-400 hover:text-green-300 transition-colors">
                <Check className="w-4 h-4" />
              </button>
              <button onClick={() => setEditing(false)} className="p-1.5 text-slate-500 hover:text-slate-300 transition-colors">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          localPost.content && <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-wrap">{localPost.content}</p>
        )}
      </div>

      {/* Media */}
      {post.media && post.media.length > 0 && (
        <div className={`${post.media.length > 1 ? 'grid grid-cols-2 gap-0.5' : ''} overflow-hidden mx-0`}>
          {post.media.map(m => (
            m.type === 'image' ? (
              <img
                key={m.id}
                src={m.url}
                alt="Post media"
                className={`w-full object-cover ${post.media.length === 1 ? 'max-h-80' : 'h-40'}`}
              />
            ) : (
              <video
                key={m.id}
                src={m.url}
                controls
                className={`w-full ${post.media.length === 1 ? 'max-h-80' : 'h-40'} object-cover`}
              />
            )
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="px-4 py-2 flex items-center gap-1 border-t border-slate-700/30 mt-2">
        <ReactionButton
          targetId={post.id}
          targetType="post"
          userReaction={localPost.user_reaction}
          totalReactions={localPost.total_reactions}
          reactionCounts={localPost.reaction_counts}
          targetOwnerId={post.user_id}
          onReactionChange={handleReactionChange}
        />
        <button
          onClick={() => setShowComments(s => !s)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all ml-1"
        >
          <MessageCircle className="w-4 h-4" />
          {localPost.comment_count > 0 && <span>{localPost.comment_count}</span>}
          <span>Comment</span>
        </button>
        <button
          onClick={handleShare}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 transition-all"
        >
          <Share2 className="w-4 h-4" /> Share
        </button>
      </div>

      {/* Comments */}
      {showComments && (
        <CommentsSection
          postId={post.id}
          postOwnerId={post.user_id}
          onCountChange={delta => setLocalPost(p => ({ ...p, comment_count: p.comment_count + delta }))}
        />
      )}
    </div>
  );
}
