import { useState } from 'react';
import { useFeed } from '../hooks/usePosts';
import { useFriends } from '../hooks/useFriendships';
import { useAuth } from '../contexts/AuthContext';
import CreatePostCard from '../components/CreatePostCard';
import PostCard from '../components/PostCard';
import ShareModal from '../components/ShareModal';
import Avatar from '../components/Avatar';
import type { EnrichedPost } from '../lib/database.types';
import { Users, UserCheck, Loader2, RefreshCw } from 'lucide-react';

interface Props {
  onNavigate: (page: string, params?: Record<string, string>) => void;
}

export default function FeedPage({ onNavigate }: Props) {
  const { profile } = useAuth();
  const { posts, loading, hasMore, loadMore, refresh, setPosts } = useFeed();
  const { friends, pendingRequests } = useFriends();
  const [sharePost, setSharePost] = useState<EnrichedPost | null>(null);

  function handleDelete(postId: string) {
    setPosts(prev => prev.filter(p => p.id !== postId));
  }

  function handleUpdate(postId: string, updates: Partial<EnrichedPost>) {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, ...updates } : p));
  }

  return (
    <div className="flex gap-6 max-w-6xl mx-auto">
      {/* Left sidebar */}
      <aside className="hidden lg:block w-64 flex-shrink-0 sticky top-20 self-start space-y-4">
        {profile && (
          <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-4">
            <button
              onClick={() => onNavigate('profile', { userId: profile.id })}
              className="flex items-center gap-3 hover:opacity-80 transition-opacity w-full"
            >
              <Avatar profile={profile} size="lg" />
              <div className="text-left">
                <p className="font-semibold text-slate-200">{profile.full_name || profile.username}</p>
                <p className="text-xs text-slate-500">@{profile.username}</p>
              </div>
            </button>
            {profile.bio && <p className="text-slate-400 text-xs mt-3 leading-relaxed">{profile.bio}</p>}
          </div>
        )}

        <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-slate-300 text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Friends
            </h3>
            <button onClick={() => onNavigate('friends')} className="text-xs text-blue-400 hover:text-blue-300 transition-colors">
              View all
            </button>
          </div>
          {friends.slice(0, 6).map(f => (
            <button
              key={f.id}
              onClick={() => onNavigate('profile', { userId: f.profile.id })}
              className="w-full flex items-center gap-2 py-1.5 hover:opacity-80 transition-opacity"
            >
              <Avatar profile={f.profile} size="sm" />
              <span className="text-slate-300 text-xs truncate">{f.profile.full_name || f.profile.username}</span>
            </button>
          ))}
          {friends.length === 0 && (
            <p className="text-slate-600 text-xs">No friends yet. Connect with people!</p>
          )}
        </div>
      </aside>

      {/* Main feed */}
      <main className="flex-1 space-y-4 min-w-0">
        <CreatePostCard onPostCreated={refresh} />

        {/* Pending requests callout */}
        {pendingRequests.length > 0 && (
          <div
            className="bg-blue-600/10 border border-blue-600/30 rounded-2xl px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-blue-600/15 transition-colors"
            onClick={() => onNavigate('friends')}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600/20 rounded-full flex items-center justify-center">
                <UserCheck className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-blue-300">
                  {pendingRequests.length} pending friend {pendingRequests.length === 1 ? 'request' : 'requests'}
                </p>
                <p className="text-xs text-blue-400/70">Tap to review</p>
              </div>
            </div>
          </div>
        )}

        {loading && posts.length === 0 ? (
          <div className="flex flex-col items-center py-16 gap-3">
            <Loader2 className="w-8 h-8 text-blue-400 animate-spin" />
            <p className="text-slate-500 text-sm">Loading your feed...</p>
          </div>
        ) : posts.length === 0 ? (
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-2xl p-10 text-center">
            <Users className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-slate-300 font-medium">Your feed is empty</p>
            <p className="text-slate-500 text-sm mt-1">Connect with people and share posts to get started</p>
            <button
              onClick={() => onNavigate('friends')}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-xl transition-all"
            >
              Find Friends
            </button>
          </div>
        ) : (
          <>
            {posts.map(post => (
              <PostCard
                key={post.id}
                post={post}
                onDelete={handleDelete}
                onUpdate={handleUpdate}
                onNavigate={onNavigate}
                onShare={setSharePost}
              />
            ))}
            {hasMore && (
              <button
                onClick={loadMore}
                disabled={loading}
                className="w-full py-3 flex items-center justify-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-2xl text-slate-400 hover:text-slate-200 hover:bg-slate-700/60 text-sm font-medium transition-all"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                Load more
              </button>
            )}
          </>
        )}
      </main>

      {/* Right sidebar */}
      <aside className="hidden xl:block w-72 flex-shrink-0 sticky top-20 self-start space-y-4">
        <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-4">
          <h3 className="text-slate-300 text-sm font-semibold mb-3 flex items-center gap-2">
            <UserCheck className="w-4 h-4" /> People you may know
          </h3>
          <p className="text-slate-600 text-xs">Connect with others to see suggestions</p>
        </div>
      </aside>

      {/* Share modal */}
      {sharePost && (
        <ShareModal
          post={sharePost}
          onClose={() => setSharePost(null)}
          onShared={refresh}
        />
      )}
    </div>
  );
}
