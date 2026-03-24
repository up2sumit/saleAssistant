'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Admin {
  id: string; email: string; name: string; role: string; active: boolean; createdAt: string;
}

export default function TeamPage() {
  const { toast } = useToast();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [me, setMe] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [confirmDeactivate, setConfirmDeactivate] = useState<Admin | null>(null);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteForm, setInviteForm] = useState({ name: '', email: '', password: '', role: 'ADMIN' });
  const [inviteError, setInviteError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    try {
      const [adminsRes, meRes] = await Promise.all([
        api.get<{ success: boolean; data: Admin[] }>('/admins'),
        api.get<{ success: boolean; data: Admin }>('/auth/me'),
      ]);
      if (adminsRes.success) setAdmins(adminsRes.data);
      if (meRes.success) setMe(meRes.data);
    } catch {
      setLoadError('Failed to load team data. Please refresh.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setInviteError('');
    try {
      const res = await api.post('/admins', inviteForm);
      if (res.success) {
        setShowInviteModal(false);
        setInviteForm({ name: '', email: '', password: '', role: 'ADMIN' });
        loadData();
      }
    } catch (err: unknown) {
      setInviteError(err instanceof Error ? err.message : 'Failed to invite admin');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleStatus = async (admin: Admin) => {
    if (admin.id === me?.id) return;
    try {
      if (admin.active) {
        await api.delete(`/admins/${admin.id}`);
      } else {
        await api.patch(`/admins/${admin.id}`, { active: true });
      }
      loadData();
    } catch {
      toast('Failed to update admin status. Please try again.', 'error');
    }
  };

  const isSuper = me?.role === 'SUPER_ADMIN';

  if (loading) return <div className="p-8 text-center text-sm" style={{ color: 'var(--color-text-muted)' }}>Loading team...</div>;
  if (loadError) return <div role="alert" className="p-8 text-center text-sm" style={{ color: 'var(--color-danger)' }}>{loadError}</div>;

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 mb-2">
        <a href="/dashboard/settings" className="text-sm hover:underline" style={{ color: 'var(--color-text-muted)' }}>Settings</a>
        <span className="text-sm" style={{ color: 'var(--color-text-muted)' }}>/</span>
        <span className="text-sm font-medium" style={{ color: 'var(--color-text-primary)' }}>Team Management</span>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>Team Members</h2>
          <p className="text-sm mt-1" style={{ color: 'var(--color-text-muted)' }}>
            Manage administrative access and roles for your organization
          </p>
        </div>
        {isSuper && (
          <button onClick={() => setShowInviteModal(true)} className="btn-primary flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Invite Admin
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header text-left">Name</th>
              <th className="table-header text-left">Email</th>
              <th className="table-header text-center">Role</th>
              <th className="table-header text-center">Status</th>
              <th className="table-header text-left">Joined</th>
              {isSuper && <th className="table-header text-center">Actions</th>}
            </tr>
          </thead>
          <tbody>
            {admins.map(admin => (
              <tr key={admin.id} className="table-row">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center text-accent font-semibold text-xs">
                      {admin.name.charAt(0)}
                    </div>
                    <span className="font-medium" style={{ color: 'var(--color-text-primary)' }}>
                      {admin.name} {admin.id === me?.id && <span className="text-[10px] ml-1 px-1.5 py-0.5 rounded-full bg-accent-light text-accent border border-accent/20">YOU</span>}
                    </span>
                  </div>
                </td>
                <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{admin.email}</td>
                <td className="table-cell text-center">
                  <span className={`badge ${admin.role === 'SUPER_ADMIN' ? 'badge-purple' : 'badge-gray'}`}>
                    {admin.role.replace('_', ' ')}
                  </span>
                </td>
                <td className="table-cell text-center">
                  <span className={`badge ${admin.active ? 'badge-green' : 'badge-red'}`}>
                    {admin.active ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </td>
                <td className="table-cell text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  {new Date(admin.createdAt).toLocaleDateString()}
                </td>
                {isSuper && (
                  <td className="table-cell text-center">
                    <div className="flex items-center justify-center gap-2">
                      {admin.id !== me?.id && (
                        <button
                          onClick={() => admin.active ? setConfirmDeactivate(admin) : toggleStatus(admin)}
                          className="btn-ghost text-xs px-3 py-1.5"
                          style={{ color: admin.active ? 'var(--color-danger)' : 'var(--color-success)' }}
                        >
                          {admin.active ? 'Deactivate' : 'Activate'}
                        </button>
                      )}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Invite Modal */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" style={{ background: 'rgba(28,26,24,0.4)' }}>
          <div className="w-full max-w-md bg-white rounded-lg shadow-xl overflow-hidden border border-slate-200">
            <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
              <h3 className="text-sm font-semibold text-slate-900">Invite New Admin</h3>
              <button onClick={() => setShowInviteModal(false)} className="p-1.5 rounded-md text-slate-400 hover:bg-slate-50 hover:text-slate-600">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <form onSubmit={handleInvite} className="p-6 space-y-4">
              {inviteError && (
                <div className="px-4 py-3 rounded-md text-sm bg-red-50 border border-red-100 text-red-600">
                  {inviteError}
                </div>
              )}

              <div>
                <label htmlFor="invite-name" className="block text-sm font-medium text-slate-700 mb-1.5">Full Name</label>
                <input
                  id="invite-name"
                  value={inviteForm.name}
                  onChange={e => setInviteForm({ ...inviteForm, name: e.target.value })}
                  className="input-field"
                  placeholder="e.g. John Doe"
                  required
                />
              </div>
              <div>
                <label htmlFor="invite-email" className="block text-sm font-medium text-slate-700 mb-1.5">Email Address</label>
                <input
                  id="invite-email"
                  type="email"
                  value={inviteForm.email}
                  onChange={e => setInviteForm({ ...inviteForm, email: e.target.value })}
                  className="input-field"
                  placeholder="name@company.com"
                  required
                />
              </div>
              <div>
                <label htmlFor="invite-password" className="block text-sm font-medium text-slate-700 mb-1.5">Initial Password</label>
                <input
                  id="invite-password"
                  type="password"
                  value={inviteForm.password}
                  onChange={e => setInviteForm({ ...inviteForm, password: e.target.value })}
                  className="input-field"
                  required
                  autoComplete="new-password"
                />
              </div>
              <div>
                <label htmlFor="invite-role" className="block text-sm font-medium text-slate-700 mb-1.5">Role</label>
                <select
                  id="invite-role"
                  value={inviteForm.role}
                  onChange={e => setInviteForm({ ...inviteForm, role: e.target.value })}
                  className="select-field"
                >
                  <option value="ADMIN">Admin</option>
                  <option value="SUPER_ADMIN">Super Admin</option>
                </select>
                <p className="text-[11px] mt-1.5 text-slate-500">
                  Super Admins can manage other team members and deactive accounts.
                </p>
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-100 mt-6">
                <button type="button" onClick={() => setShowInviteModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="btn-primary">
                  {submitting ? 'Creating...' : 'Create Admin'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={!!confirmDeactivate}
        title="Deactivate Admin"
        message={`Deactivate ${confirmDeactivate?.name}? They will lose access to the dashboard immediately.`}
        confirmLabel="Deactivate"
        onConfirm={() => {
          if (confirmDeactivate) toggleStatus(confirmDeactivate);
          setConfirmDeactivate(null);
        }}
        onCancel={() => setConfirmDeactivate(null)}
        variant="danger"
      />
    </div>
  );
}
