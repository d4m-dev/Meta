import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import type { Message, Profile, Conversation } from '../lib/database.types';
import { useAuth } from '../contexts/AuthContext';

export function useConversations() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    if (!user) return;
    // Get all message partners
    const { data: sent } = await supabase
      .from('messages')
      .select('receiver_id')
      .eq('sender_id', user.id);
    const { data: received } = await supabase
      .from('messages')
      .select('sender_id')
      .eq('receiver_id', user.id);

    const partnerIds = new Set<string>();
    (sent || []).forEach(m => partnerIds.add(m.receiver_id));
    (received || []).forEach(m => partnerIds.add(m.sender_id));

    const convos: Conversation[] = [];
    for (const partnerId of partnerIds) {
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', partnerId).maybeSingle();
      const { data: lastMsgs } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: false })
        .limit(1);
      const { count } = await supabase
        .from('messages')
        .select('*', { count: 'exact', head: true })
        .eq('sender_id', partnerId)
        .eq('receiver_id', user.id)
        .eq('is_read', false);
      if (profile) {
        convos.push({ partner: profile, last_message: lastMsgs?.[0] ?? null, unread_count: count ?? 0 });
      }
    }
    convos.sort((a, b) => {
      const at = a.last_message?.created_at ?? '';
      const bt = b.last_message?.created_at ?? '';
      return bt.localeCompare(at);
    });
    setConversations(convos);
    setLoading(false);
  }

  useEffect(() => { load(); }, [user]);

  return { conversations, loading, reload: load };
}

export function useChat(partnerId: string | null) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [partner, setPartner] = useState<Profile | null>(null);

  const load = useCallback(async () => {
    if (!user || !partnerId) return;
    setLoading(true);
    const [{ data: msgs }, { data: prof }] = await Promise.all([
      supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${partnerId}),and(sender_id.eq.${partnerId},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true }),
      supabase.from('profiles').select('*').eq('id', partnerId).maybeSingle(),
    ]);
    setMessages(msgs || []);
    setPartner(prof);
    setLoading(false);
    // Mark received as read
    if (msgs) {
      const unread = msgs.filter(m => m.receiver_id === user.id && !m.is_read).map(m => m.id);
      if (unread.length) {
        await supabase.from('messages').update({ is_read: true }).in('id', unread);
      }
    }
  }, [user, partnerId]);

  useEffect(() => {
    load();
    if (!user || !partnerId) return;
    const channel = supabase
      .channel(`chat:${[user.id, partnerId].sort().join(':')}`)
      .on('postgres_changes', {
        event: 'INSERT', schema: 'public', table: 'messages',
      }, payload => {
        const msg = payload.new as Message;
        if (
          (msg.sender_id === user.id && msg.receiver_id === partnerId) ||
          (msg.sender_id === partnerId && msg.receiver_id === user.id)
        ) {
          setMessages(prev => [...prev, msg]);
          if (msg.receiver_id === user.id) {
            supabase.from('messages').update({ is_read: true }).eq('id', msg.id);
          }
        }
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, partnerId, load]);

  async function sendMessage(content: string) {
    if (!user || !partnerId || !content.trim()) return;
    await supabase.from('messages').insert({
      sender_id: user.id, receiver_id: partnerId, content: content.trim(),
    });
  }

  return { messages, loading, partner, sendMessage, reload: load };
}
