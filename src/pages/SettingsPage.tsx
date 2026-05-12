import { useState } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Settings, Lock, Trash2, AlertTriangle } from 'lucide-react';

export default function SettingsPage() {
  const { user, refreshProfile } = useAuth();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [pwMessage, setPwMessage] = useState('');
  const [pwError, setPwError] = useState('');

  async function changePassword() {
    if (newPassword !== confirmPassword) { setPwError('Passwords do not match'); return; }
    if (newPassword.length < 6) { setPwError('Password must be at least 6 characters'); return; }
    setPwLoading(true);
    setPwError('');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) { setPwError(error.message); } else { setPwMessage('Password updated successfully!'); setNewPassword(''); setConfirmPassword(''); setCurrentPassword(''); }
    setPwLoading(false);
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="bg-slate-800/60 backdrop-blur border border-slate-700/50 rounded-2xl p-6">
        <h1 className="text-xl font-bold text-slate-100 mb-6 flex items-center gap-2">
          <Settings className="w-5 h-5 text-blue-400" /> Settings
        </h1>

        {/* Change Password */}
        <div className="space-y-4">
          <h2 className="text-slate-300 font-semibold flex items-center gap-2">
            <Lock className="w-4 h-4" /> Change Password
          </h2>
          <div className="space-y-3">
            <input
              type="password"
              placeholder="New password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-slate-200 placeholder-slate-500 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500/50"
            />
            {pwError && <p className="text-red-400 text-sm">{pwError}</p>}
            {pwMessage && <p className="text-green-400 text-sm">{pwMessage}</p>}
            <button
              onClick={changePassword}
              disabled={pwLoading || !newPassword || !confirmPassword}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition-all"
            >
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        </div>

        <div className="border-t border-slate-700 mt-6 pt-6">
          <h2 className="text-slate-300 font-semibold flex items-center gap-2 mb-3">
            <AlertTriangle className="w-4 h-4 text-yellow-400" /> Account Info
          </h2>
          <p className="text-slate-400 text-sm">Email: <span className="text-slate-200">{user?.email}</span></p>
          <p className="text-slate-400 text-sm mt-1">User ID: <span className="text-slate-500 font-mono text-xs">{user?.id}</span></p>
        </div>
      </div>
    </div>
  );
}
