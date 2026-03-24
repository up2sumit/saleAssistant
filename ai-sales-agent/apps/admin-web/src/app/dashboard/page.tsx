'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import Link from 'next/link';

interface Summary {
  chatsToday: number;
  dealsToday: number;
  escalationsToday: number;
  pendingFollowUp: number;
  totalActiveLeads: number;
}

interface RecentActivity {
  recentConversations: Array<{ id: string; channel: string; status: string; updatedAt: string; customer: { name: string }; product: { name: string } | null }>;
  recentLeads: Array<{ id: string; status: string; agreedPrice: number | null; createdAt: string; customer: { name: string }; product: { name: string } }>;
  recentEscalations: Array<{ id: string; status: string; offeredPrice: number; floorPrice: number; reason: string; createdAt: string; customer: { name: string }; product: { name: string } }>;
}

const channelBadge = (ch: string) => {
  const map: Record<string, string> = {
    MESSENGER: 'channel-messenger',
    WHATSAPP: 'channel-whatsapp',
    INSTAGRAM: 'channel-instagram',
  };
  return `badge ${map[ch] || 'badge-gray'}`;
};

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    NEW_INQUIRY: 'badge-blue', PRODUCT_DISCUSSION: 'badge-blue',
    NEGOTIATION_IN_PROGRESS: 'badge-yellow', AWAITING_CUSTOMER_DETAILS: 'badge-purple',
    DEAL_AGREED: 'badge-green', ESCALATED: 'badge-red', CLOSED: 'badge-gray',
    NEW: 'badge-blue', QUALIFIED: 'badge-purple', OWNER_PENDING: 'badge-yellow',
    REJECTED: 'badge-red', PENDING: 'badge-yellow', REVIEWED: 'badge-blue', RESOLVED: 'badge-green',
  };
  return `badge ${map[status] || 'badge-gray'}`;
};

// Stat card left-border accent colors for visual distinction
const statColors = [
  '#3D7A5F', // green — chats
  '#2A6BB5', // blue  — deals
  '#B83232', // red   — escalations
  '#B5871A', // amber — follow-up
  '#6250A6', // purple— leads
];

export default function DashboardPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [activity, setActivity] = useState<RecentActivity | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const [sumRes, actRes] = await Promise.all([
          api.get<{ success: boolean; data: Summary }>('/dashboard/summary'),
          api.get<{ success: boolean; data: RecentActivity }>('/dashboard/recent-activity'),
        ]);
        if (sumRes.success) setSummary(sumRes.data);
        if (actRes.success) setActivity(actRes.data);
      } catch {
        setLoadError('Failed to load dashboard data. Please refresh the page.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const statCards = [
    { label: 'Chats Today',         value: summary?.chatsToday ?? '—',         icon: '💬' },
    { label: 'Deals Agreed',         value: summary?.dealsToday ?? '—',         icon: '🤝' },
    { label: 'Escalations Today',   value: summary?.escalationsToday ?? '—',   icon: '⚠️' },
    { label: 'Pending Follow-up',   value: summary?.pendingFollowUp ?? '—',    icon: '📋' },
    { label: 'Total Active Leads',  value: summary?.totalActiveLeads ?? '—',   icon: '🎯' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">

      {/* ── Load error banner ───────────────────────────────── */}
      {loadError && (
        <div
          role="alert"
          className="px-4 py-3 rounded-md text-sm"
          style={{
            background: 'var(--color-danger-bg)',
            border: '1px solid var(--color-danger-border)',
            color: 'var(--color-danger)',
          }}
        >
          {loadError}
        </div>
      )}

      {/* ── Stat Cards ─────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card, i) => (
          <div
            key={i}
            className="card p-5 border-l-4"
            style={{ borderLeftColor: statColors[i] }}
          >
            <div className="flex items-start justify-between gap-2 mb-3">
              <p className="text-xs font-medium leading-tight" style={{ color: 'var(--color-text-secondary)' }}>
                {card.label}
              </p>
              <span className="text-lg opacity-40 shrink-0" aria-hidden="true">{card.icon}</span>
            </div>
            <p className="text-2xl font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* ── Recent Activity Tables ──────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* Recent Conversations */}
        <div className="card p-0 overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              Recent Conversations
            </h3>
            <Link
              href="/dashboard/conversations"
              className="text-xs font-medium transition-colors"
              style={{ color: 'var(--color-accent)' }}
            >
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header text-left">Customer</th>
                  <th className="table-header text-left">Channel</th>
                  <th className="table-header text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={3} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>
                ) : activity?.recentConversations.length === 0 ? (
                  <tr><td colSpan={3} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>No conversations yet</td></tr>
                ) : activity?.recentConversations.map(c => (
                  <tr key={c.id} className="table-row">
                    <td className="table-cell font-medium" style={{ color: 'var(--color-text-primary)' }}>{c.customer.name}</td>
                    <td className="table-cell"><span className={channelBadge(c.channel)}>{c.channel}</span></td>
                    <td className="table-cell"><span className={statusBadge(c.status)}>{c.status.replace(/_/g, ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Leads */}
        <div className="card p-0 overflow-hidden">
          <div
            className="flex items-center justify-between px-5 py-4"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              Recent Leads
            </h3>
            <Link
              href="/dashboard/leads"
              className="text-xs font-medium transition-colors"
              style={{ color: 'var(--color-accent)' }}
            >
              View all →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="table-header text-left">Customer</th>
                  <th className="table-header text-left">Product</th>
                  <th className="table-header text-left">Status</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={3} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>
                ) : activity?.recentLeads.length === 0 ? (
                  <tr><td colSpan={3} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>No leads yet</td></tr>
                ) : activity?.recentLeads.map(l => (
                  <tr key={l.id} className="table-row">
                    <td className="table-cell font-medium" style={{ color: 'var(--color-text-primary)' }}>{l.customer.name}</td>
                    <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{l.product.name}</td>
                    <td className="table-cell"><span className={statusBadge(l.status)}>{l.status.replace(/_/g, ' ')}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* ── Recent Escalations ──────────────────────────────── */}
      <div className="card p-0 overflow-hidden">
        <div
          className="flex items-center justify-between px-5 py-4"
          style={{ borderBottom: '1px solid var(--color-border)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
            Recent Escalations
          </h3>
          <Link
            href="/dashboard/escalations"
            className="text-xs font-medium transition-colors"
            style={{ color: 'var(--color-accent)' }}
          >
            View all →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-header text-left">Customer</th>
                <th className="table-header text-left">Product</th>
                <th className="table-header text-right">Offered</th>
                <th className="table-header text-right">Floor</th>
                <th className="table-header text-left">Reason</th>
                <th className="table-header text-left">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>Loading…</td></tr>
              ) : activity?.recentEscalations.length === 0 ? (
                <tr><td colSpan={6} className="table-cell text-center" style={{ color: 'var(--color-text-muted)' }}>No escalations</td></tr>
              ) : activity?.recentEscalations.map(e => (
                <tr key={e.id} className="table-row">
                  <td className="table-cell font-medium" style={{ color: 'var(--color-text-primary)' }}>{e.customer.name}</td>
                  <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{e.product.name}</td>
                  <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-danger)' }}>${e.offeredPrice}</td>
                  <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-accent)' }}>${e.floorPrice}</td>
                  <td className="table-cell" style={{ color: 'var(--color-text-secondary)' }}>{e.reason.replace(/_/g, ' ')}</td>
                  <td className="table-cell"><span className={statusBadge(e.status)}>{e.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
