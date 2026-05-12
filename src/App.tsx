import { useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import AuthPage from './pages/AuthPage';
import FeedPage from './pages/FeedPage';
import ProfilePage from './pages/ProfilePage';
import FriendsPage from './pages/FriendsPage';
import SettingsPage from './pages/SettingsPage';
import Navbar from './components/Navbar';
import MessengerPanel from './components/MessengerPanel';

interface NavState {
  page: string;
  params?: Record<string, string>;
}

function AppInner() {
  const { user, loading } = useAuth();
  const [nav, setNav] = useState<NavState>({ page: 'home' });
  const [messengerOpen, setMessengerOpen] = useState(false);
  const [messengerPartnerId, setMessengerPartnerId] = useState<string | null>(null);

  function navigate(page: string, params?: Record<string, string>) {
    setNav({ page, params });
  }

  function openMessenger(partnerId?: string) {
    setMessengerPartnerId(partnerId ?? null);
    setMessengerOpen(true);
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-2 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <p className="text-slate-500 text-sm">Loading Social Hub...</p>
        </div>
      </div>
    );
  }

  if (!user) return <AuthPage />;

  return (
    <div className="min-h-screen bg-slate-900">
      <Navbar
        onNavigate={navigate}
        currentPage={nav.page}
        onOpenMessenger={() => openMessenger()}
      />
      <main className="pt-20 pb-8 px-4 max-w-7xl mx-auto">
        {nav.page === 'home' && <FeedPage onNavigate={navigate} />}
        {nav.page === 'profile' && nav.params?.userId && (
          <ProfilePage
            userId={nav.params.userId}
            onNavigate={navigate}
            onMessage={(id) => openMessenger(id)}
          />
        )}
        {nav.page === 'friends' && <FriendsPage onNavigate={navigate} />}
        {nav.page === 'settings' && <SettingsPage />}
      </main>

      {messengerOpen && (
        <MessengerPanel
          onClose={() => setMessengerOpen(false)}
          initialPartnerId={messengerPartnerId}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppInner />
    </AuthProvider>
  );
}
