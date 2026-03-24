'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

export default function ProfilePage() {
  const [profile, setProfile] = useState({ name: '', email: '', role: '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadProfile = async () => {
    try {
      const res = await api.get<{ success: boolean; data: { name: string; email: string; role: string } }>('/auth/me');
      if (res.success) setProfile(res.data);
    } catch (err) {
      setError('Failed to load profile');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProfile(); }, []);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setMessage('');
    setError('');
    try {
      const res = await api.patch('/auth/me', { name: profile.name, email: profile.email });
      if (res.success) {
        setMessage('Profile updated successfully');
        // Trigger a page reload or state update for the header if needed
        window.location.reload(); 
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setError('New passwords do not match');
      return;
    }
    setSavingPwd(true);
    setMessage('');
    setError('');
    try {
      const res = await api.patch('/auth/me/password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      if (res.success) {
        setMessage('Password changed successfully');
        setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to change password');
    } finally {
      setSavingPwd(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>Loading profile...</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center gap-2 mb-2">
        <a href="/dashboard/settings" className="text-sm hover:underline" style={{ color: 'var(--color-text-muted)' }}>Settings</a>
        <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>/</span>
        <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>My Profile</span>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        {/* Profile Card */}
        <div className="flex-1 space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text-primary)' }}>Personal Information</h3>
            
            {message && (
              <div className="mb-4 px-4 py-3 rounded-md text-sm" style={{ background: 'var(--color-success-bg)', border: '1px solid var(--color-success-border)', color: 'var(--color-success)' }}>
                {message}
              </div>
            )}
            {error && (
              <div className="mb-4 px-4 py-3 rounded-md text-sm" style={{ background: 'var(--color-danger-bg)', border: '1px solid var(--color-danger-border)', color: 'var(--color-danger)' }}>
                {error}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label htmlFor="profile-name" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Full Name</label>
                <input
                  id="profile-name"
                  value={profile.name}
                  onChange={e => setProfile({ ...profile, name: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label htmlFor="profile-email" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Email Address</label>
                <input
                  id="profile-email"
                  type="email"
                  value={profile.email}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label htmlFor="profile-role" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Role</label>
                <input
                  id="profile-role"
                  value={profile.role}
                  className="input-field opacity-60 cursor-not-allowed"
                  disabled
                />
                <p className="text-[11px] mt-1" style={{ color: 'var(--color-text-muted)' }}>Roles can only be changed by a Super Admin.</p>
              </div>
              <div className="pt-2">
                <button type="submit" disabled={savingProfile} className="btn-primary px-6">
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Password Card */}
        <div className="w-full md:w-80 space-y-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-6" style={{ color: 'var(--color-text-primary)' }}>Security</h3>
            <p className="text-xs mb-4" style={{ color: 'var(--color-text-muted)' }}>Change your password regularly to keep your account secure.</p>
            
            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label htmlFor="current-password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Current Password</label>
                <input
                  id="current-password"
                  type="password"
                  value={pwdForm.currentPassword}
                  onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div style={{ borderTop: '1px solid var(--color-border)', margin: '1.5rem 0', paddingTop: '1.5rem' }}>
                <label htmlFor="new-password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>New Password</label>
                <input
                  id="new-password"
                  type="password"
                  value={pwdForm.newPassword}
                  onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label htmlFor="confirm-password" className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>Confirm New Password</label>
                <input
                  id="confirm-password"
                  type="password"
                  value={pwdForm.confirmPassword}
                  onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div className="pt-2">
                <button type="submit" disabled={savingPwd} className="btn-secondary w-full">
                  {savingPwd ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
