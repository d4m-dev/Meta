import { useState, useRef, useEffect } from 'react';
import { Users, Bell, MessageCircle, Search, LogOut, User, Settings, Menu, X, Home } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useNotifications } from '../hooks/useNotifications';
import Avatar from './Avatar';
import NotificationsPanel from './NotificationsPanel';
import type { Profile } from '../lib/database.types';
import { supabase } from '../lib/supabase';

interface NavbarProps {
  onNavigate: (page: string, params?: Record<string, string>) => void;
  currentPage: string;
  onOpenMessenger: () => void;
}

export default function Navbar({ onNavigate, currentPage, onOpenMessenger }: NavbarProps) {
  const { profile, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const [showNotif, setShowNotif] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Profile[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setShowNotif(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setShowMenu(false);
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) { setShowSearch(false); setSearchResults([]); }
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  useEffect(() => {
    const t = setTimeout(async () => {
      if (searchQuery.length < 2) { setSearchResults([]); return; }
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .or(`username.ilike.%${searchQuery}%,full_name.ilike.%${searchQuery}%`)
        .limit(8);
      setSearchResults(data || []);
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const navItems = [
    { id: 'home', icon: <Home className="w-5 h-5" />, label: 'Home' },
    { id: 'friends', icon: <Users className="w-5 h-5" />, label: 'Friends' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/95 backdrop-blur-md border-b border-slate-800/50 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center gap-3">
        {/* Logo */}
        <button onClick={() => onNavigate('home')} className="flex items-center gap-2 mr-4">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-600/30">
            <Users className="w-4 h-4 text-white" />
          </div>
          <span className="font-bold text-white text-lg hidden sm:block">Social Hub</span>
        </button>

        {/* Search */}
        <div className="flex-1 max-w-sm relative" ref={searchRef}>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search people..."
              value={searchQuery}
              onChange={e => { setSearchQuery(e.target.value); setShowSearch(true); }}
              onFocus={() => setShowSearch(true)}
              className="w-full bg-slate-800/80 border border-slate-700/50 rounded-xl pl-9 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
          </div>
          {showSearch && searchResults.length > 0 && (
            <div className="absolute top-full mt-2 w-full bg-slate-800 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-50">
              {searchResults.map(p => (
                <button
                  key={p.id}
                  onClick={() => { onNavigate('profile', { userId: p.id }); setShowSearch(false); setSearchQuery(''); setSearchResults([]); }}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/50 transition-colors"
                >
                  <Avatar profile={p} size="sm" />
                  <div className="text-left">
                    <p className="text-sm font-medium text-slate-200">{p.full_name}</p>
                    <p className="text-xs text-slate-500">@{p.username}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Nav items - desktop */}
        <div className="hidden md:flex items-center gap-1 mx-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                currentPage === item.id
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 ml-auto">
          {/* Messenger */}
          <button
            onClick={onOpenMessenger}
            className="relative p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all"
          >
            <MessageCircle className="w-5 h-5" />
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotif(s => !s)}
              className={`relative p-2 rounded-lg transition-all ${showNotif ? 'bg-slate-700 text-blue-400' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'}`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 rounded-full text-xs text-white flex items-center justify-center font-bold leading-none">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
            {showNotif && (
              <div className="absolute right-0 top-full mt-2 z-50">
                <NotificationsPanel onClose={() => setShowNotif(false)} onNavigate={onNavigate} />
              </div>
            )}
          </div>

          {/* Profile menu */}
          {profile && (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setShowMenu(s => !s)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-slate-800 transition-all"
              >
                <Avatar profile={profile} size="sm" />
              </button>
              {showMenu && (
                <div className="absolute right-0 top-full mt-2 w-56 bg-slate-800 border border-slate-700 rounded-xl shadow-xl overflow-hidden z-50">
                  <div className="px-4 py-3 border-b border-slate-700">
                    <p className="font-semibold text-slate-200 text-sm">{profile.full_name}</p>
                    <p className="text-xs text-slate-500">@{profile.username}</p>
                  </div>
                  <div className="p-1">
                    <button onClick={() => { onNavigate('profile', { userId: profile.id }); setShowMenu(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-700 transition-colors">
                      <User className="w-4 h-4" /> My Profile
                    </button>
                    <button onClick={() => { onNavigate('settings'); setShowMenu(false); }}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-slate-300 hover:bg-slate-700 transition-colors">
                      <Settings className="w-4 h-4" /> Settings
                    </button>
                    <div className="border-t border-slate-700 my-1" />
                    <button onClick={signOut}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-red-400 hover:bg-red-400/10 transition-colors">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mobile menu toggle */}
          <button
            onClick={() => setMobileMenuOpen(s => !s)}
            className="md:hidden p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-all"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile nav */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-900 px-4 py-2 flex gap-2">
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => { onNavigate(item.id); setMobileMenuOpen(false); }}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                currentPage === item.id
                  ? 'bg-blue-600/20 text-blue-400'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </nav>
  );
}
