import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Friendship, Profile } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';

export type FriendshipStatus = 'none' | 'pending_sent' | 'pending_received' | 'accepted';

export interface FriendWithProfile extends Friendship {
  profile: Profile;
}

export function useFriendship(targetUserId: string | undefined) {
  const { user } = useAuth();
  const [friendship, setFriendship] = useState<Friendship | null>(null);
  const [status, setStatus] = useState<FriendshipStatus>('none');
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user || !targetUserId || user.id === targetUserId) { setLoading(false); return; }
    const { data } = await supabase
      .from('friendships')
      .select('*')
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${targetUserId}),and(requester_id.eq.${targetUserId},addressee_id.eq.${user.id})`)
      .maybeSingle();
    setFriendship(data);
    if (!data) { setStatus('none'); }
    else if (data.status === 'accepted') { setStatus('accepted'); }
    else if (data.requester_id === user.id) { setStatus('pending_sent'); }
    else { setStatus('pending_received'); }
    setLoading(false);
  }

  useEffect(() => { load(); }, [user, targetUserId]);

  async function sendRequest() {
    if (!user || !targetUserId) return;
    const { data } = await supabase.from('friendships').insert({
      requester_id: user.id, addressee_id: targetUserId,
    }).select().maybeSingle();
    if (data) { setFriendship(data); setStatus('pending_sent'); }
    // Create notification
    if (data) {
      await supabase.from('notifications').insert({
        user_id: targetUserId, actor_id: user.id,
        type: 'friend_request', target_id: data.id, target_type: 'friendship',
      });
    }
  }

  async function acceptRequest() {
    if (!friendship) return;
    const { data } = await supabase.from('friendships')
      .update({ status: 'accepted', updated_at: new Date().toISOString() })
      .eq('id', friendship.id)
      .select().maybeSingle();
    if (data) { setFriendship(data); setStatus('accepted'); }
    if (user && friendship) {
      await supabase.from('notifications').insert({
        user_id: friendship.requester_id, actor_id: user.id,
        type: 'friend_accept', target_id: friendship.id, target_type: 'friendship',
      });
    }
  }

  async function declineRequest() {
    if (!friendship) return;
    await supabase.from('friendships').update({ status: 'declined', updated_at: new Date().toISOString() }).eq('id', friendship.id);
    setFriendship(null); setStatus('none');
  }

  async function cancelRequest() {
    if (!friendship) return;
    await supabase.from('friendships').delete().eq('id', friendship.id);
    setFriendship(null); setStatus('none');
  }

  return { friendship, status, loading, sendRequest, acceptRequest, declineRequest, cancelRequest, reload: load };
}

export function useFriends() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<FriendWithProfile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendWithProfile[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    const { data } = await supabase
      .from('friendships')
      .select('*, profile:profiles!addressee_id(*)')
      .eq('requester_id', user.id)
      .eq('status', 'accepted');
    const { data: data2 } = await supabase
      .from('friendships')
      .select('*, profile:profiles!requester_id(*)')
      .eq('addressee_id', user.id)
      .eq('status', 'accepted');
    const { data: pending } = await supabase
      .from('friendships')
      .select('*, profile:profiles!requester_id(*)')
      .eq('addressee_id', user.id)
      .eq('status', 'pending');

    const allFriends = [...(data || []), ...(data2 || [])] as FriendWithProfile[];
    setFriends(allFriends);
    setPendingRequests((pending || []) as FriendWithProfile[]);
    setLoading(false);
  }

  useEffect(() => { load(); }, [user]);

  return { friends, pendingRequests, loading, reload: load };
}
