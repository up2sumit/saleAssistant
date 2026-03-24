'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Escalation {
  id: string; offeredPrice: number; floorPrice: number; reason: string; status: string; createdAt: string;
  customer: { name: string }; product: { name: string; listedPrice: number }; conversation: { channel: string };
}

const statusColors: Record<string, string> = {
  PENDING: 'badge-yellow', REVIEWED: 'badge-blue', RESOLVED: 'badge-green',
};

const channelColors: Record<string, string> = {
  MESSENGER: 'channel-messenger', WHATSAPP: 'channel-whatsapp', INSTAGRAM: 'channel-instagram',
};

export default function EscalationsPage() {
  const { toast } = useToast();
  const [escalations, setEscalations] = useState<Escalation[]>([]);
  const [filter, setFilter] = useState('');
  const [confirmResolve, setConfirmResolve] = useState<string | null>(null);

  const load = async () => {
    try {
      const params = filter ? { status: filter } : undefined;
      const res = await api.get<{ success: boolean; data: Escalation[] }>('/escalations', params);
      if (res.success) setEscalations(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load escalations', 'error');
    }
  };

  useEffect(() => { load(); }, [filter]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/escalations/${id}/status`, { status });
      toast(`Escalation marked as ${status.toLowerCase()}`);
      load();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update escalation', 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Escalations</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Review pricing exceptions that require manual intervention
          </p>
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="select-field w-40 text-sm">
          <option value="">All Statuses</option>
          <option value="PENDING">Pending</option>
          <option value="REVIEWED">Reviewed</option>
          <option value="RESOLVED">Resolved</option>
        </select>
      </div>

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header text-left">Customer</th>
              <th className="table-header text-left">Product</th>
              <th className="table-header text-left">Channel</th>
              <th className="table-header text-right">Offered</th>
              <th className="table-header text-right">Floor</th>
              <th className="table-header text-right">Listed</th>
              <th className="table-header text-left">Reason</th>
              <th className="table-header text-center">Status</th>
              <th className="table-header text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {escalations.map(e => (
              <tr key={e.id} className="table-row">
                <td className="table-cell font-medium" style={{ color: 'var(--color-text-primary)' }}>{e.customer.name}</td>
                <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{e.product.name}</td>
                <td className="table-cell"><span className={`badge ${channelColors[e.conversation.channel]}`}>{e.conversation.channel}</span></td>
                <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-danger)' }}>${e.offeredPrice}</td>
                <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>${e.floorPrice}</td>
                <td className="table-cell text-right font-mono" style={{ color: 'var(--color-text-secondary)' }}>${e.product.listedPrice}</td>
                <td className="table-cell">
                  <span className="badge badge-red">{e.reason.replace(/_/g, ' ')}</span>
                </td>
                <td className="table-cell text-center"><span className={`badge ${statusColors[e.status]}`}>{e.status}</span></td>
                <td className="table-cell text-center">
                  <div className="flex items-center justify-center gap-1">
                    {e.status === 'PENDING' && (
                      <button
                        onClick={() => updateStatus(e.id, 'REVIEWED')}
                        className="btn-ghost text-xs px-2.5 py-1"
                        style={{ color: 'var(--color-info)' }}
                      >
                        Review
                      </button>
                    )}
                    {e.status !== 'RESOLVED' && (
                      <button
                        onClick={() => setConfirmResolve(e.id)}
                        className="btn-ghost text-xs px-2.5 py-1"
                        style={{ color: 'var(--color-success)' }}
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {escalations.length === 0 && (
              <tr>
                <td colSpan={9} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  No escalations found
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <ConfirmDialog
        isOpen={!!confirmResolve}
        title="Resolve Escalation"
        message="Mark this escalation as resolved? This action closes the escalation case."
        confirmLabel="Resolve"
        onConfirm={() => {
          if (confirmResolve) updateStatus(confirmResolve, 'RESOLVED');
          setConfirmResolve(null);
        }}
        onCancel={() => setConfirmResolve(null)}
      />
    </div>
  );
}
