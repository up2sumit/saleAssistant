'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Lead {
  id: string; status: string; proposedPrice: number | null; agreedPrice: number | null; summary: string | null; createdAt: string;
  customer: { name: string; phone: string | null; email: string | null; sourceChannel: string };
  product: { name: string; listedPrice: number };
  conversation: { channel: string };
}

const LEAD_STATUSES = ['NEW', 'QUALIFIED', 'DEAL_AGREED', 'OWNER_PENDING', 'CLOSED', 'REJECTED'];

const statusColors: Record<string, string> = {
  NEW: 'badge-blue', QUALIFIED: 'badge-purple', DEAL_AGREED: 'badge-green',
  OWNER_PENDING: 'badge-yellow', CLOSED: 'badge-gray', REJECTED: 'badge-red',
};

const channelColors: Record<string, string> = {
  MESSENGER: 'channel-messenger', WHATSAPP: 'channel-whatsapp', INSTAGRAM: 'channel-instagram',
};

export default function LeadsPage() {
  const { toast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filter, setFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [confirmReject, setConfirmReject] = useState<{ id: string; name: string } | null>(null);

  const loadLeads = async () => {
    try {
      const params = filter ? { status: filter } : undefined;
      const res = await api.get<{ success: boolean; data: Lead[] }>('/leads', params);
      if (res.success) setLeads(res.data);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load leads', 'error');
    }
  };

  useEffect(() => { loadLeads(); }, [filter]);

  const updateStatus = async (id: string, status: string) => {
    try {
      await api.patch(`/leads/${id}/status`, { status });
      toast(`Lead status updated to ${status.replace(/_/g, ' ')}`);
      loadLeads();
      if (selectedLead?.id === id) setSelectedLead(prev => prev ? { ...prev, status } : null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update lead status', 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Lead Pipeline</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Track customer acquisition and qualification
          </p>
        </div>
        <select value={filter} onChange={e => setFilter(e.target.value)} className="select-field w-44 text-sm">
          <option value="">All Statuses</option>
          {LEAD_STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>

      <div className="flex gap-5">
        {/* Leads Table */}
        <div className="flex-1 card p-0 overflow-hidden">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-left">Product</th>
                <th className="table-header text-left">Channel</th>
                <th className="table-header text-right">Agreed Price</th>
                <th className="table-header text-center">Status</th>
                <th className="table-header text-center">Date</th>
              </tr>
            </thead>
            <tbody>
              {leads.map(l => (
                <tr
                  key={l.id}
                  onClick={() => setSelectedLead(l)}
                  className="table-row cursor-pointer"
                  style={selectedLead?.id === l.id ? { background: 'var(--color-accent-light)' } : {}}
                >
                  <td className="table-cell font-medium" style={{ color: 'var(--color-text-primary)' }}>{l.customer.name}</td>
                  <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{l.product.name}</td>
                  <td className="table-cell"><span className={`badge ${channelColors[l.conversation.channel]}`}>{l.conversation.channel}</span></td>
                  <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                    {l.agreedPrice ? `$${l.agreedPrice}` : '—'}
                  </td>
                  <td className="table-cell text-center"><span className={`badge ${statusColors[l.status]}`}>{l.status.replace(/_/g, ' ')}</span></td>
                  <td className="table-cell text-center text-xs" style={{ color: 'var(--color-text-muted)' }}>{new Date(l.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={6} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>No leads found</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Lead Detail Panel */}
        {selectedLead && (
          <div
            className="w-72 rounded-lg p-5 flex-shrink-0 animate-fade-in"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-card)' }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>Lead Details</h3>
              <button
                onClick={() => setSelectedLead(null)}
                className="p-1 rounded"
                style={{ color: 'var(--color-text-muted)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--color-surface-raised)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Customer</p>
                <p className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{selectedLead.customer.name}</p>
              </div>
              {selectedLead.customer.phone && (
                <div>
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Phone</p>
                  <p style={{ color: 'var(--color-text-secondary)' }}>{selectedLead.customer.phone}</p>
                </div>
              )}
              {selectedLead.customer.email && (
                <div>
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Email</p>
                  <p style={{ color: 'var(--color-text-secondary)' }}>{selectedLead.customer.email}</p>
                </div>
              )}
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Product</p>
                <p style={{ color: 'var(--color-text-secondary)' }}>{selectedLead.product.name}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Listed Price</p>
                <p className="font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>${selectedLead.product.listedPrice}</p>
              </div>
              {selectedLead.proposedPrice && (
                <div>
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Proposed</p>
                  <p className="font-mono font-semibold" style={{ color: 'var(--color-danger)' }}>${selectedLead.proposedPrice}</p>
                </div>
              )}
              {selectedLead.agreedPrice && (
                <div>
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Agreed</p>
                  <p className="font-mono font-semibold" style={{ color: 'var(--color-success)' }}>${selectedLead.agreedPrice}</p>
                </div>
              )}
              {selectedLead.summary && (
                <div>
                  <p className="text-xs font-medium mb-0.5" style={{ color: 'var(--color-text-muted)' }}>Summary</p>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--color-text-secondary)' }}>{selectedLead.summary}</p>
                </div>
              )}

              <div className="pt-3" style={{ borderTop: '1px solid var(--color-border)' }}>
                <p className="text-xs font-medium mb-2" style={{ color: 'var(--color-text-secondary)' }}>Update Status</p>
                <div className="flex flex-wrap gap-1.5">
                  {LEAD_STATUSES.map(s => (
                    <button
                      key={s}
                      onClick={() =>
                        s === 'REJECTED'
                          ? setConfirmReject({ id: selectedLead.id, name: selectedLead.customer.name })
                          : updateStatus(selectedLead.id, s)
                      }
                      className="text-xs px-2.5 py-1 rounded-md border transition-colors"
                      style={selectedLead.status === s ? {
                        background: 'var(--color-accent-light)',
                        borderColor: 'var(--color-accent)',
                        color: 'var(--color-accent)',
                        fontWeight: '500',
                      } : {
                        background: 'var(--color-surface-raised)',
                        borderColor: 'var(--color-border)',
                        color: 'var(--color-text-secondary)',
                      }}
                    >
                      {s.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!confirmReject}
        title="Reject Lead"
        message={`Are you sure you want to reject the lead for ${confirmReject?.name}? This cannot be undone.`}
        confirmLabel="Reject"
        onConfirm={() => {
          if (confirmReject) updateStatus(confirmReject.id, 'REJECTED');
          setConfirmReject(null);
        }}
        onCancel={() => setConfirmReject(null)}
        variant="danger"
      />
    </div>
  );
}
