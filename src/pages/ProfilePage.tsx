import { useState, useEffect } from 'react';
import { MapPin, Link as LinkIcon, Calendar, UserPlus, UserCheck, UserX, MessageCircle, Edit3, Camera, X, Check, Loader2 } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useFriendship } from '../hooks/useFriendships';
import { useFeed } from '../hooks/usePosts';
import type { Profile, EnrichedPost } from '../lib/database.types';
import Avatar from '../components/Avatar';
import PostCard from '../components/PostCard';
import ShareModal from '../components/ShareModal';

interface Props {
  userId: string;
  onNavigate: (page: string, params?: Record<string, string>) => void;
  onMessage: (userId: string) => void;
}

export default function ProfilePage({ userId, onNavigate, onMessage }: Props) {
  const { user, profile: myProfile, refreshProfile } = useAuth();
  const [targetProfile, setTargetProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: '', bio: '', location: '', website: '', avatar_url: '', cover_url: '' });
  const [saving, setSaving] = useState(false);
  const [friendCount, setFriendCount] = useState(0);
  const [sharePost, setSharePost] = useState<EnrichedPost | null>(null);

  const isMe = user?.id === userId;
  const { status, loading: fLoading, sendRequest, acceptRequest, declineRequest, cancelRequest } = useFriendship(isMe ? undefined : userId);
  const { posts, loading: postsLoading, hasMore, loadMore, refresh: refreshPosts, setPosts } = useFeed(userId);

  async function loadProfile() {
    const { data } = await supabase.from('profiles').select('*').eq('id', userId).maybeSingle();
    setTargetProfile(data);
    if (data) setEditForm({
      full_name: data.full_name,
      bio: data.bio,
      location: data.location,
      website: data.website,
      avatar_url: data.avatar_url,
      cover_url: data.cover_url,
    });

    // Count friends
    const { count } = await supabase
      .from('friendships')
      .select('*', { count: 'exact', head: true })
      .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      .eq('status', 'accepted');
    setFriendCount(count ?? 0);
    setLoading(false);
  }

  useEffect(() => { loadProfile(); }, [userId]);

  async function saveProfile() {
    if (!user) return;
    setSaving(true);
    const { data } = await supabase.from('profiles')
      .update(editForm)
      .eq('id', user.id)
      .select().maybeSingle();
    if (data) {
      setTargetProfile(data);
      await refreshProfile();
    }
    setSaving(false);
    setEditing(false);
  }

  if (loading) return (
    <div className="flex items-center justify-center py-16">
      <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
    </div>
  );

  if (!targetProfile) return (
    <div className="text-center py-16 text-slate-400">User not found.</div>
  );

  const coverUrl = targetProfile.cover_url || 'https://images.pexels.com/photos/1563356/pexels-photo-1563356.jpeg?auto=compress&cs=tinysrgb&w=1200';

  return (
    <div className="max-w-4xl mx-auto">
      {/* Cover photo */}
      <div className="relative rounded-2xl overflow-hidden mb-0 h-52 bg-slate-700">
        <img src={coverUrl} alt="Cover" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
        {isMe && (
          <button
            onClick={() => setEditing(true)}
            className="absolute top-3 right-3 flex items-center gap-1.5 px-3 py-1.5 bg-slate-900/70 backdrop-blur text-slate-200 text-xs rounded-lg hover:bg-slate-900 transition-all"
          >
            <Camera className="w-3.5 h-3.5" /> Edit cover
          </button>
        )}
      </div>

      {/* Profile info card */}
      <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-b-2xl px-6 pb-5 -mt-1 border-t-0">
        <div className="flex flex-wrap items-end justify-between gap-4 pt-0">
          <div className="flex items-end gap-4 -mt-10 relative z-10">
            <div className="relative">
              <Avatar profile={targetProfile} size="xl" className="ring-4 ring-slate-800 shadow-xl" />
            </div>
            <div className="pb-1">
              {editing ? (
                <input
                  value={editForm.full_name}
                  onChange={e => setEditForm(f => ({ ...f, full_name: e.target.value }))}
                  className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-1 text-slate-200 text-lg font-bold focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                />
              ) : (
                <h1 className="text-xl font-bold text-slate-100">{targetProfile.full_name || targetProfile.username}</h1>
              )}
              <p className="text-slate-500 text-sm">@{targetProfile.username}</p>
              <p className="text-slate-400 text-xs mt-0.5">{friendCount} friends</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 pb-1">
            {isMe ? (
              editing ? (
                <div className="flex gap-2">
                  <button
                    onClick={saveProfile}
                    disabled={saving}
                    className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all"
                  >
                    {saving ? <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                    Save
                  </button>
                  <button onClick={() => setEditing(false)} className="flex items-center gap-1.5 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-all">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-all"
                >
                  <Edit3 className="w-3.5 h-3.5" /> Edit Profile
                </button>
              )
            ) : (
              <>
                {!fLoading && (
                  <>
                    {status === 'none' && (
                      <button onClick={sendRequest} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all">
                        <UserPlus className="w-3.5 h-3.5" /> Add Friend
                      </button>
                    )}
                    {status === 'pending_sent' && (
                      <button onClick={cancelRequest} className="flex items-center gap-1.5 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-all">
                        <X className="w-3.5 h-3.5" /> Cancel Request
                      </button>
                    )}
                    {status === 'pending_received' && (
                      <div className="flex gap-2">
                        <button onClick={acceptRequest} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all">
                          <UserCheck className="w-3.5 h-3.5" /> Accept
                        </button>
                        <button onClick={declineRequest} className="flex items-center gap-1.5 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm font-medium rounded-xl transition-all">
                          <UserX className="w-3.5 h-3.5" /> Decline
                        </button>
                      </div>
                    )}
                    {status === 'accepted' && (
                      <button className="flex items-center gap-1.5 px-4 py-2 bg-green-600/20 border border-green-600/30 text-green-400 text-sm font-medium rounded-xl cursor-default">
                        <UserCheck className="w-3.5 h-3.5" /> Friends
                      </button>
                    )}
                  </>
                )}
                <button
                  onClick={() => onMessage(userId)}
                  className="flex items-center gap-1.5 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 text-sm font-medium rounded-xl transition-all"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Message
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bio & details */}
        {editing ? (
          <div className="mt-4 space-y-3">
            <textarea
              placeholder="Bio..."
              value={editForm.bio}
              onChange={e => setEditForm(f => ({ ...f, bio: e.target.value }))}
              rows={3}
              className="w-full bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none placeholder-slate-500"
            />
            <div className="grid grid-cols-2 gap-3">
              <input placeholder="Location" value={editForm.location} onChange={e => setEditForm(f => ({ ...f, location: e.target.value }))}
                className="bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 placeholder-slate-500" />
              <input placeholder="Website" value={editForm.website} onChange={e => setEditForm(f => ({ ...f, website: e.target.value }))}
                className="bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 placeholder-slate-500" />
              <input placeholder="Avatar URL" value={editForm.avatar_url} onChange={e => setEditForm(f => ({ ...f, avatar_url: e.target.value }))}
                className="bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 placeholder-slate-500" />
              <input placeholder="Cover photo URL" value={editForm.cover_url} onChange={e => setEditForm(f => ({ ...f, cover_url: e.target.value }))}
                className="bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-slate-200 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50 placeholder-slate-500" />
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-1">
            {targetProfile.bio && <p className="text-slate-300 text-sm">{targetProfile.bio}</p>}
            <div className="flex flex-wrap gap-4 mt-2">
              {targetProfile.location && (
                <span className="flex items-center gap-1 text-slate-500 text-xs">
                  <MapPin className="w-3.5 h-3.5" /> {targetProfile.location}
                </span>
              )}
              {targetProfile.website && (
                <a href={targetProfile.website} target="_blank" rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-400 text-xs hover:text-blue-300 transition-colors">
                  <LinkIcon className="w-3.5 h-3.5" /> {targetProfile.website}
                </a>
              )}
              <span className="flex items-center gap-1 text-slate-500 text-xs">
                <Calendar className="w-3.5 h-3.5" /> Joined {new Date(targetProfile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Posts */}
      <div className="mt-6 space-y-4">
        {postsLoading && posts.length === 0 ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-6 h-6 text-blue-400 animate-spin" />
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-8 text-center text-slate-500 text-sm">
            No posts yet
          </div>
        ) : (
          <>
            {posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                onDelete={id => setPosts(prev => prev.filter(p => p.id !== id))}
                onUpdate={(id, updates) => setPosts(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p))}
                onNavigate={onNavigate}
                onShare={setSharePost}
              />
            ))}
            {hasMore && (
              <button
                onClick={loadMore}
                className="w-full py-3 bg-slate-800/60 border border-slate-700/50 rounded-2xl text-slate-400 hover:text-slate-200 hover:bg-slate-700/60 text-sm font-medium transition-all"
              >
                Load more
              </button>
            )}
          </>
        )}
      </div>

      {sharePost && (
        <ShareModal post={sharePost} onClose={() => setSharePost(null)} onShared={refreshPosts} />
      )}
    </div>
  );
}
