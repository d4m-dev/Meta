import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { EnrichedComment, ReactionType } from '../lib/database.types';
import Avatar from './Avatar';
import ReactionButton from './ReactionButton';
import { formatDistanceToNow } from '../lib/utils';
import { Send, CornerDownRight, Trash2 } from 'lucide-react';

interface Props {
  postId: string;
  postOwnerId: string;
  onCountChange?: (delta: number) => void;
}

export default function CommentsSection({ postId, postOwnerId, onCountChange }: Props) {
  const { user, profile } = useAuth();
  const [comments, setComments] = useState<EnrichedComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  async function load() {
    const { data } = await supabase
      .from('comments')
      .select('*, profile:profiles(*), reactions(*)')
      .eq('post_id', postId)
      .is('parent_comment_id', null)
      .order('created_at', { ascending: true });

    if (!data) { setLoading(false); return; }

    const enriched: EnrichedComment[] = await Promise.all(data.map(async c => {
      const { data: replies } = await supabase
        .from('comments')
        .select('*, profile:profiles(*), reactions(*)')
        .eq('parent_comment_id', c.id)
        .order('created_at', { ascending: true });

      const enrichReplies = (replies || []).map(r => ({
        ...r,
        reaction_counts: buildCounts(r.reactions),
        user_reaction: (r.reactions || []).find((rx: { user_id: string; reaction_type: string }) => rx.user_id === user?.id)?.reaction_type ?? null,
        replies: [],
      }));

      return {
        ...c,
        reaction_counts: buildCounts(c.reactions),
        user_reaction: (c.reactions || []).find((rx: { user_id: string; reaction_type: string }) => rx.user_id === user?.id)?.reaction_type ?? null,
        replies: enrichReplies,
      };
    }));

    setComments(enriched);
    setLoading(false);
  }

  function buildCounts(reactions: { reaction_type: string }[]) {
    const counts: Record<ReactionType, number> = { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 };
    for (const r of reactions || []) counts[r.reaction_type as ReactionType]++;
    return counts;
  }

  useEffect(() => { load(); }, [postId]);

  async function submitComment(content: string, parentId?: string) {
    if (!user || !content.trim()) return;
    setSubmitting(true);
    const { data } = await supabase.from('comments').insert({
      post_id: postId, user_id: user.id, content: content.trim(),
      parent_comment_id: parentId ?? null,
    }).select('*, profile:profiles(*)').maybeSingle();

    if (data) {
      const enriched = {
        ...data,
        reaction_counts: buildCounts([]),
        user_reaction: null,
        replies: [],
      } as EnrichedComment;

      if (parentId) {
        setComments(prev => prev.map(c => c.id === parentId
          ? { ...c, replies: [...(c.replies || []), enriched] }
          : c
        ));
        setReplyTo(null);
        setReplyText('');
      } else {
        setComments(prev => [...prev, enriched]);
        setNewComment('');
        onCountChange?.(1);
      }

      if (postOwnerId !== user.id) {
        await supabase.from('notifications').insert({
          user_id: postOwnerId, actor_id: user.id,
          type: 'comment', target_id: postId, target_type: 'post',
        });
      }
    }
    setSubmitting(false);
  }

  async function deleteComment(commentId: string, parentId?: string) {
    await supabase.from('comments').delete().eq('id', commentId);
    if (parentId) {
      setComments(prev => prev.map(c => c.id === parentId
        ? { ...c, replies: (c.replies || []).filter(r => r.id !== commentId) }
        : c
      ));
    } else {
      setComments(prev => prev.filter(c => c.id !== commentId));
      onCountChange?.(-1);
    }
  }

  if (loading) return <div className="px-4 py-3 text-slate-500 text-sm">Loading comments...</div>;

  return (
    <div className="border-t border-slate-700/50">
      {/* Comment list */}
      <div className="px-4 py-3 space-y-3">
        {comments.map(c => (
          <CommentItem
            key={c.id}
            comment={c}
            currentUserId={user?.id}
            onReply={(id) => { setReplyTo(id); setReplyText(''); }}
            replyTo={replyTo}
            replyText={replyText}
            setReplyText={setReplyText}
            onSubmitReply={(text) => submitComment(text, c.id)}
            onDelete={(id) => deleteComment(id)}
            onDeleteReply={(id) => deleteComment(id, c.id)}
            submitting={submitting}
          />
        ))}
      </div>

      {/* New comment input */}
      {profile && (
        <div className="px-4 pb-3 flex gap-2">
          <Avatar profile={profile} size="sm" className="mt-1 flex-shrink-0" />
          <div className="flex-1 flex gap-2">
            <input
              type="text"
              placeholder="Write a comment..."
              value={newComment}
              onChange={e => setNewComment(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitComment(newComment); } }}
              className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl px-3 py-2 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
            <button
              onClick={() => submitComment(newComment)}
              disabled={!newComment.trim() || submitting}
              className="p-2 text-blue-400 hover:text-blue-300 disabled:opacity-40 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommentItem({
  comment, currentUserId, onReply, replyTo, replyText, setReplyText, onSubmitReply, onDelete, onDeleteReply, submitting,
}: {
  comment: EnrichedComment;
  currentUserId?: string;
  onReply: (id: string) => void;
  replyTo: string | null;
  replyText: string;
  setReplyText: (t: string) => void;
  onSubmitReply: (text: string) => void;
  onDelete: (id: string) => void;
  onDeleteReply: (id: string) => void;
  submitting: boolean;
}) {
  const [localUserReaction, setLocalUserReaction] = useState<ReactionType | null>(comment.user_reaction);
  const [localCounts, setLocalCounts] = useState(comment.reaction_counts);
  const [localTotal, setLocalTotal] = useState(Object.values(comment.reaction_counts).reduce((a, b) => a + b, 0));

  function handleReactionChange(type: ReactionType | null, delta: number) {
    if (type && localUserReaction && type !== localUserReaction) {
      setLocalCounts(prev => ({
        ...prev,
        [localUserReaction]: Math.max(0, prev[localUserReaction] - 1),
        [type]: prev[type] + 1,
      }));
    } else if (type) {
      setLocalCounts(prev => ({ ...prev, [type]: prev[type] + 1 }));
    } else if (localUserReaction) {
      setLocalCounts(prev => ({ ...prev, [localUserReaction!]: Math.max(0, prev[localUserReaction!] - 1) }));
    }
    setLocalUserReaction(type);
    setLocalTotal(t => t + delta);
  }

  return (
    <div>
      <div className="flex gap-2">
        <Avatar profile={comment.profile} size="sm" className="mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <div className="bg-slate-700/40 rounded-xl px-3 py-2">
            <span className="font-medium text-slate-200 text-xs">{comment.profile.full_name || comment.profile.username}</span>
            <p className="text-slate-300 text-sm mt-0.5">{comment.content}</p>
          </div>
          <div className="flex items-center gap-3 mt-1 ml-1">
            <ReactionButton
              targetId={comment.id}
              targetType="comment"
              userReaction={localUserReaction}
              totalReactions={localTotal}
              reactionCounts={localCounts}
              onReactionChange={handleReactionChange}
            />
            <button onClick={() => onReply(comment.id)} className="text-xs text-slate-500 hover:text-slate-300 transition-colors">Reply</button>
            <span className="text-xs text-slate-600">{formatDistanceToNow(comment.created_at)}</span>
            {currentUserId === comment.user_id && (
              <button onClick={() => onDelete(comment.id)} className="text-xs text-slate-600 hover:text-red-400 transition-colors">
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Replies */}
          {(comment.replies || []).length > 0 && (
            <div className="mt-2 ml-2 space-y-2">
              {(comment.replies || []).map(reply => (
                <div key={reply.id} className="flex gap-2">
                  <CornerDownRight className="w-3 h-3 text-slate-600 mt-2 flex-shrink-0" />
                  <Avatar profile={reply.profile} size="xs" className="mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="bg-slate-700/30 rounded-xl px-3 py-2">
                      <span className="font-medium text-slate-200 text-xs">{reply.profile.full_name || reply.profile.username}</span>
                      <p className="text-slate-300 text-sm mt-0.5">{reply.content}</p>
                    </div>
                    <div className="flex items-center gap-3 mt-1 ml-1">
                      <span className="text-xs text-slate-600">{formatDistanceToNow(reply.created_at)}</span>
                      {currentUserId === reply.user_id && (
                        <button onClick={() => onDeleteReply(reply.id)} className="text-xs text-slate-600 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Reply input */}
          {replyTo === comment.id && (
            <div className="mt-2 ml-4 flex gap-2">
              <input
                type="text"
                placeholder="Write a reply..."
                value={replyText}
                onChange={e => setReplyText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); onSubmitReply(replyText); } }}
                autoFocus
                className="flex-1 bg-slate-900/50 border border-slate-700 rounded-xl px-3 py-1.5 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50"
              />
              <button
                onClick={() => onSubmitReply(replyText)}
                disabled={!replyText.trim() || submitting}
                className="p-1.5 text-blue-400 hover:text-blue-300 disabled:opacity-40 transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
