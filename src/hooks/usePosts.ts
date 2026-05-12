import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { EnrichedPost, ReactionType } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';

const PAGE_SIZE = 10;

function mapReactions(reactions: { reaction_type: string }[]) {
  const counts: Record<ReactionType, number> = { like: 0, love: 0, haha: 0, wow: 0, sad: 0, angry: 0 };
  let total = 0;
  for (const r of reactions) {
    counts[r.reaction_type as ReactionType] = (counts[r.reaction_type as ReactionType] || 0) + 1;
    total++;
  }
  return { counts, total };
}

export async function fetchEnrichedPost(postId: string, userId: string): Promise<EnrichedPost | null> {
  const { data: post } = await supabase
    .from('posts')
    .select('*, profile:profiles(*), media(*), reactions(*), comments(id)')
    .eq('id', postId)
    .maybeSingle();
  if (!post) return null;
  const { counts, total } = mapReactions(post.reactions || []);
  const userReaction = (post.reactions || []).find((r: { user_id: string; reaction_type: string }) => r.user_id === userId);
  return {
    ...post,
    reaction_counts: counts,
    total_reactions: total,
    comment_count: (post.comments || []).length,
    user_reaction: userReaction?.reaction_type ?? null,
  } as EnrichedPost;
}

export function useFeed(profileId?: string) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<EnrichedPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  const loadPosts = useCallback(async (pageNum: number, replace = false) => {
    if (!user) return;
    setLoading(true);
    let query = supabase
      .from('posts')
      .select('*, profile:profiles(*), media(*), reactions(*), comments(id), shared_post:shared_from_id(*, profile:profiles(*), media(*))')
      .order('created_at', { ascending: false })
      .range(pageNum * PAGE_SIZE, (pageNum + 1) * PAGE_SIZE - 1);

    if (profileId) {
      query = query.eq('user_id', profileId);
    }

    const { data } = await query;
    if (!data) { setLoading(false); return; }

    const enriched: EnrichedPost[] = data.map(post => {
      const { counts, total } = mapReactions(post.reactions || []);
      const userReaction = (post.reactions || []).find((r: { user_id: string; reaction_type: string }) => r.user_id === user.id);
      return {
        ...post,
        reaction_counts: counts,
        total_reactions: total,
        comment_count: (post.comments || []).length,
        user_reaction: userReaction?.reaction_type ?? null,
      } as EnrichedPost;
    });

    setPosts(prev => replace ? enriched : [...prev, ...enriched]);
    setHasMore(data.length === PAGE_SIZE);
    setLoading(false);
  }, [user, profileId]);

  useEffect(() => {
    setPage(0);
    setPosts([]);
    loadPosts(0, true);
  }, [loadPosts]);

  function loadMore() {
    const next = page + 1;
    setPage(next);
    loadPosts(next);
  }

  function refresh() {
    setPage(0);
    loadPosts(0, true);
  }

  return { posts, loading, hasMore, loadMore, refresh, setPosts };
}
