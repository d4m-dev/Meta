import { useState, useRef } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { ReactionType } from '../lib/database.types';

const REACTIONS: { type: ReactionType; emoji: string; label: string; color: string }[] = [
  { type: 'like', emoji: '👍', label: 'Like', color: 'text-blue-400' },
  { type: 'love', emoji: '❤️', label: 'Love', color: 'text-red-400' },
  { type: 'haha', emoji: '😂', label: 'Haha', color: 'text-yellow-400' },
  { type: 'wow', emoji: '😮', label: 'Wow', color: 'text-yellow-400' },
  { type: 'sad', emoji: '😢', label: 'Sad', color: 'text-yellow-400' },
  { type: 'angry', emoji: '😡', label: 'Angry', color: 'text-orange-400' },
];

interface Props {
  targetId: string;
  targetType: 'post' | 'comment';
  userReaction: ReactionType | null;
  totalReactions: number;
  reactionCounts: Record<ReactionType, number>;
  targetOwnerId?: string;
  onReactionChange: (type: ReactionType | null, delta: number) => void;
}

export default function ReactionButton({
  targetId, targetType, userReaction, totalReactions, reactionCounts, targetOwnerId, onReactionChange,
}: Props) {
  const { user } = useAuth();
  const [showPicker, setShowPicker] = useState(false);
  const [loading, setLoading] = useState(false);
  const hoverTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const current = REACTIONS.find(r => r.type === userReaction);

  async function react(type: ReactionType) {
    if (!user || loading) return;
    setLoading(true);
    setShowPicker(false);

    if (userReaction === type) {
      // Remove reaction
      await supabase.from('reactions').delete()
        .eq('user_id', user.id).eq('target_id', targetId).eq('target_type', targetType);
      onReactionChange(null, -1);
    } else if (userReaction) {
      // Change reaction
      await supabase.from('reactions').update({ reaction_type: type })
        .eq('user_id', user.id).eq('target_id', targetId).eq('target_type', targetType);
      onReactionChange(type, 0);
    } else {
      // New reaction
      await supabase.from('reactions').insert({
        user_id: user.id, target_id: targetId, target_type: targetType, reaction_type: type,
      });
      onReactionChange(type, 1);
      // Notify post owner
      if (targetOwnerId && targetOwnerId !== user.id && targetType === 'post') {
        await supabase.from('notifications').insert({
          user_id: targetOwnerId, actor_id: user.id,
          type: 'reaction', target_id: targetId, target_type: 'post',
        });
      }
    }
    setLoading(false);
  }

  function onMouseEnter() {
    hoverTimeout.current = setTimeout(() => setShowPicker(true), 400);
  }
  function onMouseLeave() {
    if (hoverTimeout.current) clearTimeout(hoverTimeout.current);
    hoverTimeout.current = setTimeout(() => setShowPicker(false), 300);
  }

  // Top reactions to display
  const topReactions = REACTIONS.filter(r => reactionCounts[r.type] > 0)
    .sort((a, b) => reactionCounts[b.type] - reactionCounts[a.type])
    .slice(0, 3);

  return (
    <div className="relative flex items-center gap-1">
      {/* Reaction picker */}
      {showPicker && (
        <div
          className="absolute bottom-full left-0 mb-2 flex items-center gap-1 bg-slate-800 border border-slate-700 rounded-2xl px-2 py-1.5 shadow-2xl z-10"
          onMouseEnter={() => { if (hoverTimeout.current) clearTimeout(hoverTimeout.current); }}
          onMouseLeave={onMouseLeave}
        >
          {REACTIONS.map(r => (
            <button
              key={r.type}
              onClick={() => react(r.type)}
              title={r.label}
              className={`text-xl hover:scale-125 transition-transform duration-150 px-0.5 ${userReaction === r.type ? 'scale-125' : ''}`}
            >
              {r.emoji}
            </button>
          ))}
        </div>
      )}

      <button
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        onClick={() => react(userReaction ? userReaction : 'like')}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
          userReaction
            ? `${current?.color ?? 'text-blue-400'} bg-blue-400/10`
            : 'text-slate-400 hover:bg-slate-700/50'
        }`}
      >
        <span className="text-base">{current ? current.emoji : '👍'}</span>
        <span>{current ? current.label : 'Like'}</span>
      </button>

      {totalReactions > 0 && (
        <div className="flex items-center gap-0.5">
          <div className="flex -space-x-0.5">
            {topReactions.map(r => (
              <span key={r.type} className="text-sm">{r.emoji}</span>
            ))}
          </div>
          <span className="text-xs text-slate-500 ml-1">{totalReactions}</span>
        </div>
      )}
    </div>
  );
}
