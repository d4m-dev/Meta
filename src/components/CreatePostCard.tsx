import { useState, useRef } from 'react';
import { Image, Video, Globe, Users, Lock, X, Send } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import Avatar from './Avatar';
import type { PrivacyType } from '../lib/database.types';

interface Props {
  onPostCreated: () => void;
}

const PRIVACY_OPTIONS: { value: PrivacyType; label: string; icon: React.ReactNode }[] = [
  { value: 'public', label: 'Public', icon: <Globe className="w-3.5 h-3.5" /> },
  { value: 'friends', label: 'Friends', icon: <Users className="w-3.5 h-3.5" /> },
  { value: 'private', label: 'Only me', icon: <Lock className="w-3.5 h-3.5" /> },
];

const PLACEHOLDER_IMAGES = [
  'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=800',
  'https://images.pexels.com/photos/1181686/pexels-photo-1181686.jpeg?auto=compress&cs=tinysrgb&w=800',
];

export default function CreatePostCard({ onPostCreated }: Props) {
  const { user, profile } = useAuth();
  const [content, setContent] = useState('');
  const [privacy, setPrivacy] = useState<PrivacyType>('public');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [showMediaInput, setShowMediaInput] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const textRef = useRef<HTMLTextAreaElement>(null);

  if (!profile || !user) return null;

  async function submit() {
    if (!content.trim() && !mediaUrl.trim()) return;
    setLoading(true);
    const { data: post, error } = await supabase.from('posts').insert({
      user_id: user!.id,
      content: content.trim(),
      privacy,
    }).select().maybeSingle();

    if (!error && post && mediaUrl.trim()) {
      await supabase.from('media').insert({ post_id: post.id, type: mediaType, url: mediaUrl.trim() });
    }

    setContent('');
    setMediaUrl('');
    setShowMediaInput(false);
    setExpanded(false);
    setLoading(false);
    onPostCreated();
  }

  const currentPrivacy = PRIVACY_OPTIONS.find(p => p.value === privacy)!;

  return (
    <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-4 shadow-sm">
      <div className="flex gap-3">
        <Avatar profile={profile} size="md" className="mt-0.5 flex-shrink-0" />
        <div className="flex-1">
          <textarea
            ref={textRef}
            placeholder={`What's on your mind, ${profile.full_name || profile.username}?`}
            value={content}
            onChange={e => setContent(e.target.value)}
            onFocus={() => setExpanded(true)}
            rows={expanded ? 3 : 1}
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-3 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50 resize-none text-sm transition-all"
          />

          {expanded && (
            <>
              {showMediaInput && (
                <div className="mt-2 flex gap-2">
                  <select
                    value={mediaType}
                    onChange={e => setMediaType(e.target.value as 'image' | 'video')}
                    className="bg-slate-900/50 border border-slate-700 rounded-lg px-2 py-2 text-slate-300 text-xs focus:outline-none"
                  >
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                  </select>
                  <input
                    type="url"
                    placeholder="Paste media URL..."
                    value={mediaUrl}
                    onChange={e => setMediaUrl(e.target.value)}
                    className="flex-1 bg-slate-900/50 border border-slate-700 rounded-lg px-3 py-2 text-slate-200 placeholder-slate-500 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500/50"
                  />
                  <button onClick={() => setShowMediaInput(false)} className="text-slate-500 hover:text-slate-300 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Sample images */}
              {showMediaInput && mediaType === 'image' && (
                <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
                  {PLACEHOLDER_IMAGES.map((url, i) => (
                    <button
                      key={i}
                      onClick={() => setMediaUrl(url)}
                      className={`flex-shrink-0 w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${mediaUrl === url ? 'border-blue-500' : 'border-transparent'}`}
                    >
                      <img src={url} alt="" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}

              {mediaUrl && mediaType === 'image' && (
                <div className="mt-2 relative rounded-xl overflow-hidden">
                  <img src={mediaUrl} alt="Preview" className="w-full max-h-48 object-cover" />
                  <button onClick={() => setMediaUrl('')} className="absolute top-2 right-2 bg-slate-900/80 text-white rounded-full p-1">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between mt-3">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setShowMediaInput(s => !s); setMediaType('image'); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-blue-400/10 text-xs font-medium transition-all"
                  >
                    <Image className="w-4 h-4" /> Photo
                  </button>
                  <button
                    onClick={() => { setShowMediaInput(s => !s); setMediaType('video'); }}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-slate-400 hover:text-green-400 hover:bg-green-400/10 text-xs font-medium transition-all"
                  >
                    <Video className="w-4 h-4" /> Video
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {/* Privacy toggle */}
                  <select
                    value={privacy}
                    onChange={e => setPrivacy(e.target.value as PrivacyType)}
                    className="bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-slate-300 text-xs focus:outline-none"
                  >
                    {PRIVACY_OPTIONS.map(o => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                  <button
                    onClick={submit}
                    disabled={loading || (!content.trim() && !mediaUrl.trim())}
                    className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white rounded-lg text-xs font-medium transition-all"
                  >
                    {loading ? <span className="w-3 h-3 border border-white/30 border-t-white rounded-full animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                    Post
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {!expanded && (
        <div className="mt-3 pt-3 border-t border-slate-700/50 flex gap-2">
          {[
            { icon: <Image className="w-4 h-4" />, label: 'Photo/Video', color: 'text-blue-400' },
            { icon: <Globe className="w-4 h-4" />, label: 'Activity', color: 'text-green-400' },
          ].map(item => (
            <button
              key={item.label}
              onClick={() => { setExpanded(true); textRef.current?.focus(); }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg ${item.color} hover:bg-slate-700/50 text-xs font-medium transition-all`}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
