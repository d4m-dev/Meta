import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { Notification, Profile } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';

export interface EnrichedNotification extends Notification {
  actor: Profile;
}

export function useNotifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<EnrichedNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  async function load() {
    if (!user) return;
    const { data } = await supabase
      .from('notifications')
      .select('*, actor:profiles!actor_id(*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);
    const enriched = (data || []) as EnrichedNotification[];
    setNotifications(enriched);
    setUnreadCount(enriched.filter(n => !n.is_read).length);
  }

  async function markAllRead() {
    if (!user) return;
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', user.id).eq('is_read', false);
    setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }

  async function markRead(id: string) {
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    setUnreadCount(prev => Math.max(0, prev - 1));
  }

  useEffect(() => {
    load();
    if (!user) return;
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${user.id}`,
      }, () => { load(); })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  return { notifications, unreadCount, markAllRead, markRead, reload: load };
}
