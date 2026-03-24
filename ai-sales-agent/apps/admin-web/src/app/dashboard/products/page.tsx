'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import MarketplacePreview from '@/components/MarketplacePreview';
import { useToast } from '@/hooks/useToast';
import { ConfirmDialog } from '@/components/ConfirmDialog';

interface Product {
  id: string; 
  name: string; 
  description: string; 
  listedPrice: number; 
  floorPrice: number; 
  category: string | null; 
  images: string[];
  sku: string | null;
  quantity: number;
  status: string; 
  createdAt: string;
}

export default function ProductsPage() {
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showPreview, setShowPreview] = useState<Product | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [confirmToggle, setConfirmToggle] = useState<Product | null>(null);
  const [form, setForm] = useState({ 
    name: '', 
    description: '', 
    listedPrice: '', 
    floorPrice: '', 
    category: '',
    sku: '',
    quantity: '1',
    imagesRaw: ''
  });
  const [error, setError] = useState('');

  const loadProducts = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: Product[] }>('/products');
      if (res.success) setProducts(res.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadProducts(); }, []);

  const openCreate = () => {
    setEditing(null);
    setForm({ 
      name: '', 
      description: '', 
      listedPrice: '', 
      floorPrice: '', 
      category: '', 
      sku: '',
      quantity: '1',
      imagesRaw: '' 
    });
    setError('');
    setShowModal(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setForm({ 
      name: p.name, 
      description: p.description, 
      listedPrice: String(p.listedPrice), 
      floorPrice: String(p.floorPrice), 
      category: p.category || '',
      sku: p.sku || '',
      quantity: String(p.quantity),
      imagesRaw: (p.images || []).join(', ')
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    // Process images
    const images = form.imagesRaw
      .split(',')
      .map((url: string) => url.trim())
      .filter((url: string) => url.length > 0);

    const body = {
      name: form.name,
      description: form.description,
      listedPrice: parseFloat(form.listedPrice),
      floorPrice: parseFloat(form.floorPrice),
      category: form.category || undefined,
      sku: form.sku || undefined,
      quantity: parseInt(form.quantity) || 0,
      images: images
    };
    
    if (body.floorPrice > body.listedPrice) { setError('Floor price cannot exceed listed price'); return; }
    try {
      if (editing) {
        await api.patch(`/products/${editing.id}`, body);
      } else {
        await api.post('/products', body);
      }
      setShowModal(false);
      toast(editing ? 'Product updated successfully' : 'Product created successfully');
      loadProducts();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save product';
      setError(msg);
      toast(msg, 'error');
    }
  };

  const handleToggleStatusConfirm = async () => {
    if (!confirmToggle) return;
    const p = confirmToggle;
    setConfirmToggle(null);
    try {
      if (p.status === 'ACTIVE') {
        await api.delete(`/products/${p.id}`);
        toast('Product deactivated');
      } else {
        await api.patch(`/products/${p.id}`, { status: 'ACTIVE' });
        toast('Product activated');
      }
      loadProducts();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update product status', 'error');
    }
  };

  return (
    <div className="space-y-5 animate-fade-in pb-20">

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
              <th className="table-header text-left">SKU</th>
              <th className="table-header text-left">Category</th>
              <th className="table-header text-right">Stock</th>
              <th className="table-header text-right">Listed Price</th>
              <th className="table-header text-right hide-mobile">Floor Price</th>
              <th className="table-header text-center">Status</th>
              <th className="table-header text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id} className="table-row group">
                <td className="table-cell">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 overflow-hidden border border-slate-200 flex-shrink-0">
                       {p.images && p.images.length > 0 ? (
                         <img src={p.images[0]} alt="" className="w-full h-full object-cover" />
                       ) : (
                         <div className="w-full h-full flex items-center justify-center text-[10px] text-slate-400 font-bold uppercase tracking-wider">No Pic</div>
                       )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{p.name}</p>
                      <p className="text-xs mt-0.5 max-w-xs truncate" style={{ color: 'var(--color-text-muted)' }}>{p.description}</p>
                    </div>
                  </div>
                </td>
                <td className="table-cell">
                  <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">{p.sku || '—'}</span>
                </td>
                <td className="table-cell">
                  <span className="badge badge-gray">{p.category || '—'}</span>
                </td>
                <td className="table-cell text-right">
                   <div className={`font-bold ${p.quantity <= 0 ? 'text-red-600' : 'text-slate-700'}`}>
                      {p.quantity}
                   </div>
                </td>
                <td className="table-cell text-right font-mono font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                  ${p.listedPrice.toLocaleString()}
                </td>
                <td className="table-cell text-right font-mono font-semibold hide-mobile" style={{ color: 'var(--color-accent)' }}>
                  ${p.floorPrice.toLocaleString()}
                </td>
                <td className="table-cell text-center">
                  <span className={`badge ${p.status === 'ACTIVE' ? 'badge-green' : 'badge-red'}`}>{p.status}</span>
                </td>
                <td className="table-cell text-center">
                  <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => setShowPreview(p)} 
                      className="p-1.5 rounded-md hover:bg-slate-100 text-blue-600 transition-colors tooltip"
                      title="Preview on Facebook Marketplace"
                    >
                      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
                      </svg>
                    </button>
                    <button onClick={() => openEdit(p)} className="btn-ghost text-xs px-2 py-1">Edit</button>
                    <button
                      onClick={() => setConfirmToggle(p)}
                      className="btn-ghost text-xs px-2 py-1"
                      style={{ color: p.status === 'ACTIVE' ? 'var(--color-danger)' : 'var(--color-success)' }}
                    >
                      {p.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {loading && (
              <tr>
                <td colSpan={6} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  Loading products…
                </td>
              </tr>
            )}
            {!loading && products.length === 0 && (
              <tr>
                <td colSpan={6} className="table-cell text-center py-12" style={{ color: 'var(--color-text-muted)' }}>
                  No products yet. Create your first product to get started.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Product Edit/Create Modal */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in" style={{ background: 'rgba(28,26,24,0.4)' }}>
          <div
            className="w-full max-w-xl rounded-xl overflow-hidden shadow-2xl"
            style={{
              background: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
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
                className="p-1.5 rounded-md transition-colors hover:bg-slate-100"
                style={{ color: 'var(--color-text-muted)' }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              {error && (
                <div
                  className="px-4 py-3 rounded-md text-sm"
                  style={{ background: 'var(--color-danger-bg)', border: '1px solid var(--color-danger-border)', color: 'var(--color-danger)' }}
                >
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-5">
                 <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Product Name <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} className="input-field" required placeholder="e.g. iPhone 15 Pro Max" />
                 </div>

                 <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Description <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <textarea
                      value={form.description}
                      onChange={e => setForm({ ...form, description: e.target.value })}
                      className="input-field min-h-[100px] resize-none"
                      required
                      placeholder="Enter detailed product description..."
                    />
                 </div>

                 <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Listed Price ($) <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <input type="number" step="0.01" value={form.listedPrice} onChange={e => setForm({ ...form, listedPrice: e.target.value })} className="input-field" required fill-available="" />
                 </div>
                 <div>
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Floor Price ($) <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <input type="number" step="0.01" value={form.floorPrice} onChange={e => setForm({ ...form, floorPrice: e.target.value })} className="input-field" required />
                 </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      SKU / Product ID <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <input value={form.sku} onChange={e => setForm({ ...form, sku: e.target.value })} className="input-field" placeholder="e.g. IPH-15-PRO-BLK" required />
                  </div>

                  <div className="col-span-2 sm:col-span-1">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Inventory Stock <span style={{ color: 'var(--color-danger)' }}>*</span>
                    </label>
                    <input type="number" min="0" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} className="input-field" required />
                  </div>

                  <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Category
                    </label>
                    <input value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="input-field" placeholder="e.g. Electronics, Furniture" />
                  </div>

                 <div className="col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: 'var(--color-text-muted)' }}>
                      Image URLs (comma separated)
                    </label>
                    <textarea 
                      value={form.imagesRaw} 
                      onChange={e => setForm({ ...form, imagesRaw: e.target.value })} 
                      className="input-field min-h-[80px] text-xs font-mono" 
                      placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                    />
                    <p className="text-[10px] mt-1.5 text-slate-400">Add multiple image links separated by commas. These will be used for the FB Marketplace preview.</p>
                 </div>
              </div>

              <div className="flex justify-end gap-3 pt-6" style={{ borderTop: '1px solid var(--color-border)' }}>
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">{editing ? 'Save Changes' : 'Create Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirm deactivate / activate */}
      <ConfirmDialog
        isOpen={!!confirmToggle}
        title={confirmToggle?.status === 'ACTIVE' ? 'Deactivate Product' : 'Activate Product'}
        message={
          confirmToggle?.status === 'ACTIVE'
            ? `"${confirmToggle.name}" will be removed from the catalog. This action cannot be undone.`
            : `"${confirmToggle?.name}" will become visible to customers again.`
        }
        confirmLabel={confirmToggle?.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
        onConfirm={handleToggleStatusConfirm}
        onCancel={() => setConfirmToggle(null)}
        variant={confirmToggle?.status === 'ACTIVE' ? 'danger' : 'default'}
      />

      {/* FB Marketplace Preview Modal */}
      {showPreview && (
        <MarketplacePreview 
          product={showPreview} 
          onClose={() => setShowPreview(null)} 
        />
      )}
    </div>
  );
}
