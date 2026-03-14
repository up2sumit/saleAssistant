'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';

interface Product {
  id: string; name: string; description: string; listedPrice: number; floorPrice: number; category: string | null; status: string; createdAt: string;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [form, setForm] = useState({ name: '', description: '', listedPrice: '', floorPrice: '', category: '' });
  const [error, setError] = useState('');

  const loadProducts = async () => {
    try {
      const res = await api.get<{ success: boolean; data: Product[] }>('/products');
      if (res.success) setProducts(res.data);
    } catch {}
  };

  useEffect(() => { loadProducts(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ name: '', description: '', listedPrice: '', floorPrice: '', category: '' });
    setError('');
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ name: p.name, description: p.description, listedPrice: String(p.listedPrice), floorPrice: String(p.floorPrice), category: p.category || '' });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const body = {
      name: form.name,
      description: form.description,
      listedPrice: parseFloat(form.listedPrice),
      floorPrice: parseFloat(form.floorPrice),
      category: form.category || undefined,
    };
    if (body.floorPrice > body.listedPrice) { setError('Floor price cannot exceed listed price'); return; }
    try {
      if (editing) {
        await api.patch(`/products/${editing.id}`, body);
      } else {
        await api.post('/products', body);
      }
      setShowModal(false);
      loadProducts();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to save product');
    }
  };

  const toggleStatus = async (p: Product) => {
    try {
      if (p.status === 'ACTIVE') {
        await api.delete(`/products/${p.id}`);
      } else {
        await api.patch(`/products/${p.id}`, { status: 'ACTIVE' });
      }
      loadProducts();
    } catch {}
  };

  return (
    <div className="space-y-5 animate-fade-in">

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold" style={{ color: 'var(--color-text-primary)' }}>Products</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
            Manage your product catalog, pricing, and availability
          </p>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Add Product
        </button>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        <table className="w-full">
          <thead>
            <tr>
              <th className="table-header text-left">Product</th>
              <th className="table-header text-left">Category</th>
              <th className="table-header text-right">Listed Price</th>
              <th className="table-header text-right">Floor Price</th>
              <th className="table-header text-center">Status</th>
              <th className="table-header text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} className="table-row">
                <td className="table-cell">
                  <p className="font-medium" style={{ color: 'var(--color-text-primary)' }}>{p.name}</p>
                  <p className="text-xs mt-0.5 max-w-xs truncate" style={{ color: 'var(--color-text-muted)' }}>{p.description}</p>
                </td>
                <td className="table-cell">
                  <span className="badge badge-gray">{p.category || '—'}</span>
                </td>
                <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  ${p.listedPrice.toLocaleString()}
                </td>
                <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-accent)' }}>
                  ${p.floorPrice.toLocaleString()}
                </td>
                <td className="table-cell text-center">
                  <span className={`badge ${p.status === 'ACTIVE' ? 'badge-green' : 'badge-red'}`}>{p.status}</span>
                </td>
                <td className="table-cell text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button onClick={() => openEdit(p)} className="btn-ghost text-xs px-3 py-1.5">Edit</button>
                    <button
                      onClick={() => toggleStatus(p)}
                      className="btn-ghost text-xs px-3 py-1.5"
                      style={{ color: p.status === 'ACTIVE' ? 'var(--color-danger)' : 'var(--color-success)' }}
                    >
                      {p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan={6} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  No products yet. Create your first product to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" style={{ background: 'rgba(28,26,24,0.4)' }}>
          <div
            className="w-full max-w-lg rounded-lg overflow-hidden"
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              boxShadow: 'var(--shadow-modal)',
            }}
          >
            {/* Modal header */}
            <div
              className="px-6 py-4 flex items-center justify-between"
              style={{ borderBottom: '1px solid var(--color-border)' }}
            >
              <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                {editing ? 'Edit Product' : 'New Product'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-md transition-colors"
                style={{ color: 'var(--color-text-muted)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--color-surface-raised)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {error && (
                <div
                  className="px-4 py-3 rounded-md text-sm"
                  style={{ background: 'var(--color-danger-bg)', border: '1px solid var(--color-danger-border)', color: 'var(--color-danger)' }}
                >
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Product Name <span style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" required />
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Description <span style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <textarea
                  value={form.description}
                  onChange={e => setForm({ ...form, description: e.target.value })}
                  className="input-field min-h-[80px] resize-none"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                    Listed Price ($) <span style={{ color: 'var(--color-danger)' }}>*</span>
                  </label>
                  <input type="number" step="0.01" value={form.listedPrice} onChange={e => setForm({ ...form, listedPrice: e.target.value })} className="input-field" required />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                    Floor Price ($) <span style={{ color: 'var(--color-danger)' }}>*</span>
                  </label>
                  <input type="number" step="0.01" value={form.floorPrice} onChange={e => setForm({ ...form, floorPrice: e.target.value })} className="input-field" required />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Category
                </label>
                <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field" placeholder="e.g. Electronics" />
              </div>

              <div className="flex justify-end gap-3 pt-2" style={{ borderTop: '1px solid var(--color-border)' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary mt-4">Cancel</button>
                <button type="submit" className="btn-primary mt-4">{editing ? 'Save Changes' : 'Create Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
