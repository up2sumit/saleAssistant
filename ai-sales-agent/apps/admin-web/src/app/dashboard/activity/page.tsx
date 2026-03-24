'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface AuditLog {
  id: string; action: string; actorType: string; actorId: string | null;
  entityType: string; entityId: string | null; metadata: Record<string, unknown> | null; createdAt: string;
}

const actionColors: Record<string, string> = {
  ADMIN_LOGIN: 'badge-blue', ADMIN_LOGOUT: 'badge-gray', PRODUCT_CREATED: 'badge-green',
  PRODUCT_UPDATED: 'badge-yellow', PRODUCT_DEACTIVATED: 'badge-red', CONVERSATION_STARTED: 'badge-blue',
  OFFER_SUBMITTED: 'badge-purple', NEGOTIATION_ESCALATED: 'badge-red', LEAD_CREATED: 'badge-green',
  LEAD_STATUS_UPDATED: 'badge-yellow',
};

export default function ActivityPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loadError, setLoadError] = useState('');
  const pageSize = 20;

  const load = async () => {
    setLoadError('');
    try {
      const res = await api.get<{ success: boolean; data: AuditLog[]; total: number }>('/audit-logs', {
        page: String(page), pageSize: String(pageSize),
      });
      if (res.success) {
        setLogs(res.data);
        setTotal(res.total);
      }
    } catch {
      setLoadError('Failed to load activity logs. Please refresh.');
    }
  };

  useEffect(() => { load(); }, [page]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Page header */}
      <div>
        <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Activity Log</h2>
        <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
          Immutable audit trail of all system operations
        </p>
      </div>

      {loadError && (
        <div role="alert" className="px-4 py-3 rounded-md text-sm" style={{ background: 'var(--color-danger-bg)', color: 'var(--color-danger)' }}>
          {loadError}
        </div>
      )}

      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header text-left">Action</th>
              <th className="table-header text-left">Actor</th>
              <th className="table-header text-left">Entity</th>
              <th className="table-header text-left">Details</th>
              <th className="table-header text-left">Time</th>
            </tr>
          </thead>
          <tbody>
            {logs.map(log => (
              <tr key={log.id} className="table-row">
                <td className="table-cell">
                  <span className={`badge ${actionColors[log.action] || 'badge-gray'}`}>
                    {log.action.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="table-cell">
                  <span
                    className="text-xs font-medium px-2 py-0.5 rounded"
                    style={{ background: 'var(--color-surface-raised)', color: 'var(--color-text-secondary)' }}
                  >
                    {log.actorType}
                  </span>
                </td>
                <td className="table-cell text-sm" style={{ color: 'var(--color-text-secondary)' }}>{log.entityType}</td>
                <td className="table-cell font-mono text-xs max-w-xs truncate" style={{ color: 'var(--color-text-muted)' }}>
                  {log.metadata ? JSON.stringify(log.metadata) : '—'}
                </td>
                <td className="table-cell text-xs" style={{ color: 'var(--color-text-secondary)' }}>
                  {new Date(log.createdAt).toLocaleString()}
                </td>
              </tr>
            ))}
            {logs.length === 0 && (
              <tr>
                <td colSpan={5} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  No activity logs
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
            Page {page} of {totalPages} ({total} entries)
          </p>
          <div className="flex gap-2">
            <button onClick={() => setPage(Math.max(1, page - 1))} disabled={page === 1} className="btn-secondary text-sm px-4 py-1.5">
              ← Previous
            </button>
            <button onClick={() => setPage(Math.min(totalPages, page + 1))} disabled={page === totalPages} className="btn-secondary text-sm px-4 py-1.5">
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
