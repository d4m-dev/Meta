import { useState, useEffect } from 'react';
import { Users, UserCheck, UserX, UserPlus, Search } from 'lucide-react';
import { useFriends } from '../hooks/useFriendships';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import Avatar from '../components/Avatar';
import type { Profile } from '../lib/database.types';

interface Props {
  onNavigate: (page: string, params?: Record<string, string>) => void;
}

export default function FriendsPage({ onNavigate }: Props) {
  const { user } = useAuth();
  const { friends, pendingRequests, loading, reload } = useFriends();
  const [tab, setTab] = useState<'friends' | 'requests' | 'suggestions'>('friends');
  const [suggestions, setSuggestions] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [processing, setProcessing] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (tab === 'suggestions') loadSuggestions();
  }, [tab]);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (searchQuery.length < 2) { setSearchResults([]); return; }
      const { data } = await supabase.from('profiles').select('*')
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .neq('id', user?.id ?? '').limit(12);
      setSearchResults(data || []);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery, user]);

  async function loadSuggestions() {
    if (!user) return;
    const friendIds = friends.map(f =>
      f.requester_id === user.id ? f.addressee_id : f.requester_id
    );
    const excludeIds = [user.id, ...friendIds];
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .not('id', 'in', `(${excludeIds.join(',')})`)
      .limit(20);
    setSuggestions(data || []);
  }

  async function acceptRequest(friendshipId: string) {
    setProcessing(p => ({ ...p, [friendshipId]: true }));
    await supabase.from('friendships').update({ status: 'accepted', updated_at: new Date().toISOString() }).eq('id', friendshipId);
    reload();
    setProcessing(p => ({ ...p, [friendshipId]: false }));
  }

  async function declineRequest(friendshipId: string) {
    setProcessing(p => ({ ...p, [friendshipId]: true }));
    await supabase.from('friendships').update({ status: 'declined', updated_at: new Date().toISOString() }).eq('id', friendshipId);
    reload();
    setProcessing(p => ({ ...p, [friendshipId]: false }));
  }

  async function sendRequest(targetId: string) {
    if (!user) return;
    setProcessing(p => ({ ...p, [targetId]: true }));
    await supabase.from('friendships').insert({ requester_id: user.id, addressee_id: targetId });
    await supabase.from('notifications').insert({ user_id: targetId, actor_id: user.id, type: 'friend_request', target_type: 'friendship' });
    loadSuggestions();
    setProcessing(p => ({ ...p, [targetId]: false }));
  }

  const tabs = [
    { id: 'friends' as const, label: 'Friends', count: friends.length },
    { id: 'requests' as const, label: 'Requests', count: pendingRequests.length },
    { id: 'suggestions' as const, label: 'Suggestions', count: null },
  ];

  const displayItems = searchQuery.length >= 2 ? searchResults : (
    tab === 'friends' ? friends.map(f => f.profile) :
    tab === 'requests' ? null :
    suggestions
  );

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-5">
        <h1 className="text-xl font-bold text-slate-100 mb-4 flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" /> Friends
        </h1>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search people..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900/50 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50"
          />
        </div>

        {/* Tabs */}
        {searchQuery.length < 2 && (
          <div className="flex gap-1 mb-4">
            {tabs.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  tab === t.id
                    ? 'bg-blue-600/20 text-blue-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'
                }`}
              >
                {t.label}
                {t.count !== null && t.count > 0 && (
                  <span className={`px-1.5 py-0.5 rounded-full text-xs ${t.id === 'requests' ? 'bg-red-500/20 text-red-400' : 'bg-slate-700 text-slate-400'}`}>
                    {t.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Requests tab */}
        {tab === 'requests' && searchQuery.length < 2 && (
          <div className="space-y-3">
            {loading ? (
              <p className="text-slate-500 text-sm">Loading...</p>
            ) : pendingRequests.length === 0 ? (
              <p className="text-slate-500 text-sm text-center py-8">No pending requests</p>
            ) : (
              pendingRequests.map(req => (
                <div key={req.id} className="flex items-center gap-3 p-3 bg-slate-700/30 rounded-xl">
                  <button onClick={() => onNavigate('profile', { userId: req.profile.id })}>
                    <Avatar profile={req.profile} size="lg" />
                  </button>
                  <div className="flex-1 min-w-0">
                    <button onClick={() => onNavigate('profile', { userId: req.profile.id })} className="hover:opacity-80 transition-opacity text-left">
                      <p className="font-semibold text-slate-200 text-sm">{req.profile.full_name || req.profile.username}</p>
                      <p className="text-slate-500 text-xs">@{req.profile.username}</p>
                    </button>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => acceptRequest(req.id)}
                      disabled={processing[req.id]}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition-all disabled:opacity-50"
                    >
                      <UserCheck className="w-3.5 h-3.5" /> Accept
                    </button>
                    <button
                      onClick={() => declineRequest(req.id)}
                      disabled={processing[req.id]}
                      className="flex items-center gap-1 px-3 py-1.5 bg-slate-600 hover:bg-slate-500 text-slate-200 text-xs font-medium rounded-lg transition-all disabled:opacity-50"
                    >
                      <UserX className="w-3.5 h-3.5" /> Decline
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* People grid */}
        {(tab !== 'requests' || searchQuery.length >= 2) && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {(displayItems as Profile[] | null)?.map(profile => (
              <div key={profile.id} className="bg-slate-700/30 rounded-xl p-3 flex flex-col items-center gap-2 text-center">
                <button onClick={() => onNavigate('profile', { userId: profile.id })}>
                  <Avatar profile={profile} size="lg" />
                </button>
                <div className="min-w-0 w-full">
                  <p className="text-sm font-semibold text-slate-200 truncate">{profile.full_name || profile.username}</p>
                  <p className="text-xs text-slate-500 truncate">@{profile.username}</p>
                </div>
                {tab === 'suggestions' && searchQuery.length < 2 && (
                  <button
                    onClick={() => sendRequest(profile.id)}
                    disabled={processing[profile.id]}
                    className="w-full flex items-center justify-center gap-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium rounded-lg transition-all disabled:opacity-50"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Add Friend
                  </button>
                )}
              </div>
            ))}
            {displayItems?.length === 0 && (
              <div className="col-span-full text-center py-8 text-slate-500 text-sm">
                {tab === 'friends' ? 'No friends yet' : 'No suggestions found'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
