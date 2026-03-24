'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/hooks/useToast';

interface Message {
  id: string; senderType: string; content: string; createdAt: string; metadata: Record<string, unknown> | null;
}
interface Customer { id: string; name: string; phone: string | null; email: string | null; sourceChannel: string; }
interface Product { id: string; name: string; listedPrice: number; floorPrice: number; description: string; }
interface Conversation {
  id: string; channel: string; status: string; customer: Customer; product: Product | null;
  lastOfferedPrice: number | null; agreedPrice: number | null; escalated: boolean; messages: Message[];
}

const CHANNELS = [
  { id: 'MESSENGER', label: 'Messenger' },
  { id: 'WHATSAPP',  label: 'WhatsApp'  },
  { id: 'INSTAGRAM', label: 'Instagram' },
];

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    NEW_INQUIRY: 'badge-blue', PRODUCT_DISCUSSION: 'badge-blue',
    NEGOTIATION_IN_PROGRESS: 'badge-yellow', AWAITING_CUSTOMER_DETAILS: 'badge-purple',
    DEAL_AGREED: 'badge-green', ESCALATED: 'badge-red', CLOSED: 'badge-gray',
  };
  return `badge ${map[status] || 'badge-gray'}`;
};

export default function ConversationsPage() {
  const { toast } = useToast();
  const [channel, setChannel] = useState('WHATSAPP');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loadError, setLoadError] = useState('');
  const [selectedConvo, setSelectedConvo] = useState<Conversation | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatName, setNewChatName] = useState('');
  const [selectedProduct, setSelectedProduct] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(async () => {
    try {
      const res = await api.get<{ success: boolean; data: Conversation[] }>('/conversations', { channel });
      if (res.success) setConversations(res.data);
    } catch {
      setLoadError('Failed to load conversations. Please refresh.');
    }
  }, [channel]);

  const loadProducts = async () => {
    try {
      const res = await api.get<{ success: boolean; data: Product[] }>('/products', { status: 'ACTIVE' });
      if (res.success) setProducts(res.data);
    } catch {
      toast('Failed to load products.', 'error');
    }
  };

  useEffect(() => { loadConversations(); loadProducts(); }, [loadConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedConvo?.messages]);

  const selectConversation = async (convo: Conversation) => {
    try {
      const res = await api.get<{ success: boolean; data: Conversation }>(`/conversations/${convo.id}`);
      if (res.success) setSelectedConvo(res.data);
    } catch {
      toast('Failed to load conversation. Please try again.', 'error');
    }
  };

  const createConversation = async () => {
    if (!newChatName.trim()) return;
    try {
      const body: Record<string, string> = { customerName: newChatName, channel };
      if (selectedProduct) body.productId = selectedProduct;
      const res = await api.post<{ success: boolean; data: Conversation }>('/conversations', body);
      if (res.success) {
        setSelectedConvo(res.data);
        setShowNewChat(false);
        setNewChatName('');
        setSelectedProduct('');
        loadConversations();
      }
    } catch {
      toast('Failed to create conversation. Please try again.', 'error');
    }
  };

  const sendMessage = async () => {
    if (!message.trim() || !selectedConvo || sending) return;
    setSending(true);
    const currentMsg = message;
    setMessage('');

    const tempCustomerMsg: Message = { id: 'temp-c', senderType: 'CUSTOMER', content: currentMsg, createdAt: new Date().toISOString(), metadata: null };
    setSelectedConvo(prev => prev ? { ...prev, messages: [...prev.messages, tempCustomerMsg] } : prev);

    try {
      const res = await api.post<{ success: boolean; data: { customerMessage: Message; aiMessage: Message; decision: Record<string, unknown> } }>(`/conversations/${selectedConvo.id}/messages`, { content: currentMsg });
      if (res.success) {
        const fullRes = await api.get<{ success: boolean; data: Conversation }>(`/conversations/${selectedConvo.id}`);
        if (fullRes.success) {
          setSelectedConvo(fullRes.data);
          loadConversations();
        }
      }
    } catch {
      setSelectedConvo(prev => prev ? { ...prev, messages: prev.messages.filter(m => m.id !== 'temp-c') } : prev);
      setMessage(currentMsg);
    } finally {
      setSending(false);
    }
  };

  const setConversationProduct = async (productId: string) => {
    if (!selectedConvo) return;
    try {
      await api.patch(`/conversations/${selectedConvo.id}/product`, { productId });
      const res = await api.get<{ success: boolean; data: Conversation }>(`/conversations/${selectedConvo.id}`);
      if (res.success) setSelectedConvo(res.data);
    } catch {
      toast('Failed to assign product. Please try again.', 'error');
    }
  };

  const formatStatus = (s: string) => s.replace(/_/g, ' ');

  return (
    <div className="animate-fade-in h-[calc(100vh-7.5rem)] flex flex-col">

      {/* Channel Tabs */}
      <div className="flex gap-1.5 mb-4">
        {CHANNELS.map(ch => (
          <button
            key={ch.id}
            onClick={() => { setChannel(ch.id); setSelectedConvo(null); }}
            className="px-5 py-2 rounded-md text-sm font-medium border transition-all duration-100"
            style={channel === ch.id ? {
              background: 'var(--color-surface)',
              borderColor: 'var(--color-border-strong)',
              color: 'var(--color-text-primary)',
              boxShadow: 'var(--shadow-card)',
            } : {
              background: 'transparent',
              borderColor: 'var(--color-border)',
              color: 'var(--color-text-muted)',
            }}
          >
            {ch.label}
          </button>
        ))}
      </div>

      <div className="flex gap-4 flex-1 min-h-0">

        {/* Conversation List */}
        <div
          className="w-72 flex-shrink-0 flex flex-col overflow-hidden rounded-lg"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-card)' }}
        >
          <div
            className="px-4 py-3 flex items-center justify-between shrink-0"
            style={{ borderBottom: '1px solid var(--color-border)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
              {CHANNELS.find(c => c.id === channel)?.label}
            </h3>
            <button
              onClick={() => setShowNewChat(true)}
              className="p-1.5 rounded-md transition-colors"
              style={{ color: 'var(--color-text-muted)' }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--color-surface-raised)'; (e.currentTarget as HTMLElement).style.color = 'var(--color-accent)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; (e.currentTarget as HTMLElement).style.color = 'var(--color-text-muted)'; }}
              title="New conversation"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadError && (
              <p role="alert" className="text-xs text-center py-4 px-3" style={{ color: 'var(--color-danger)' }}>{loadError}</p>
            )}
            {conversations.map(c => (
              <button
                key={c.id}
                onClick={() => selectConversation(c)}
                className="w-full text-left px-4 py-3.5 border-b transition-colors"
                style={{
                  borderBottomColor: 'var(--color-border)',
                  background: selectedConvo?.id === c.id ? 'var(--color-accent-light)' : 'transparent',
                  borderLeft: selectedConvo?.id === c.id ? '3px solid var(--color-accent)' : '3px solid transparent',
                }}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--color-text-primary)' }}>{c.customer.name}</p>
                  <span className={statusBadge(c.status)} style={{ fontSize: '10px', padding: '1px 5px', flexShrink: 0 }}>
                    {formatStatus(c.status)}
                  </span>
                </div>
                {c.product && (
                  <p className="text-xs truncate" style={{ color: 'var(--color-text-muted)' }}>{c.product.name}</p>
                )}
                {c.lastOfferedPrice && (
                  <p className="text-xs font-medium mt-0.5" style={{ color: 'var(--color-danger)' }}>Offer: ${c.lastOfferedPrice}</p>
                )}
              </button>
            ))}
            {conversations.length === 0 && (
              <p className="text-center text-sm py-10" style={{ color: 'var(--color-text-muted)' }}>
                No conversations yet
              </p>
            )}
          </div>
        </div>

        {/* Chat Area */}
        <div
          className="flex-1 flex flex-col overflow-hidden rounded-lg min-w-0"
          style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-card)' }}
        >
          {selectedConvo ? (
            <>
              {/* Chat Header */}
              <div className="px-5 py-4 shrink-0" style={{ borderBottom: '1px solid var(--color-border)' }}>
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>{selectedConvo.customer.name}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs" style={{ color: 'var(--color-text-muted)' }}>via {CHANNELS.find(c => c.id === channel)?.label}</span>
                      <span className="text-xs" style={{ color: 'var(--color-border-strong)' }}>•</span>
                      <span className={statusBadge(selectedConvo.status)}>{formatStatus(selectedConvo.status)}</span>
                    </div>
                  </div>
                  <div>
                    {selectedConvo.product ? (
                      <div className="text-right">
                        <p className="text-xs font-medium" style={{ color: 'var(--color-text-primary)' }}>{selectedConvo.product.name}</p>
                        <p className="text-xs font-mono mt-0.5" style={{ color: 'var(--color-text-muted)' }}>
                          ${selectedConvo.product.listedPrice} / floor ${selectedConvo.product.floorPrice}
                        </p>
                      </div>
                    ) : (
                      <select
                        onChange={e => setConversationProduct(e.target.value)}
                        className="select-field text-sm py-1.5 w-44"
                        defaultValue=""
                      >
                        <option value="" disabled>Assign product…</option>
                        {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.listedPrice})</option>)}
                      </select>
                    )}
                  </div>
                </div>

                {/* Price alerts */}
                {(selectedConvo.lastOfferedPrice || selectedConvo.agreedPrice || selectedConvo.escalated) && (
                  <div className="mt-3 pt-3 flex items-center gap-3 flex-wrap" style={{ borderTop: '1px solid var(--color-border)' }}>
                    {selectedConvo.lastOfferedPrice && (
                      <span className="badge badge-red">Offer: ${selectedConvo.lastOfferedPrice}</span>
                    )}
                    {selectedConvo.agreedPrice && (
                      <span className="badge badge-green">Agreed: ${selectedConvo.agreedPrice}</span>
                    )}
                    {selectedConvo.escalated && (
                      <span className="badge badge-yellow">Escalated</span>
                    )}
                  </div>
                )}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ background: 'var(--color-bg)' }}>
                {selectedConvo.messages.map(m => (
                  <div key={m.id} className={`flex ${m.senderType === 'CUSTOMER' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                    <div
                      className="max-w-[70%] px-4 py-3 rounded-lg"
                      style={m.senderType === 'CUSTOMER' ? {
                        background: 'var(--color-accent)',
                        color: '#fff',
                      } : {
                        background: 'var(--color-surface)',
                        color: 'var(--color-text-primary)',
                        border: '1px solid var(--color-border)',
                      }}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">{m.content}</p>
                      <div
                        className="flex items-center gap-2 mt-2 pt-2"
                        style={{ borderTop: m.senderType === 'CUSTOMER' ? '1px solid rgba(255,255,255,0.15)' : '1px solid var(--color-border)' }}
                      >
                        <span
                          className="text-[11px] font-medium"
                          style={{ color: m.senderType === 'CUSTOMER' ? 'rgba(255,255,255,0.6)' : 'var(--color-text-muted)' }}
                        >
                          {m.senderType === 'CUSTOMER' ? 'Customer' : 'AI Agent'}
                        </span>
                        <span style={{ color: m.senderType === 'CUSTOMER' ? 'rgba(255,255,255,0.3)' : 'var(--color-border-strong)' }}>·</span>
                        <span
                          className="text-[11px]"
                          style={{ color: m.senderType === 'CUSTOMER' ? 'rgba(255,255,255,0.5)' : 'var(--color-text-muted)' }}
                        >
                          {new Date(m.createdAt).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <div className="px-4 py-3 shrink-0" style={{ borderTop: '1px solid var(--color-border)' }}>
                <div className="flex gap-2">
                  <input
                    value={message}
                    onChange={e => setMessage(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()}
                    className="input-field flex-1"
                    placeholder={`Simulate customer message on ${CHANNELS.find(c => c.id === channel)?.label}…`}
                    disabled={sending}
                  />
                  <button onClick={sendMessage} disabled={sending || !message.trim()} className="btn-primary px-5">
                    {sending ? (
                      <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                    ) : 'Send'}
                  </button>
                </div>
                <p className="text-xs mt-1.5" style={{ color: 'var(--color-text-muted)' }}>
                  Simulates a customer message — AI will respond based on negotiation rules.
                </p>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4"
                  style={{ background: 'var(--color-surface-raised)' }}
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ color: 'var(--color-text-muted)' }}>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                  </svg>
                </div>
                <p className="text-sm font-medium mb-1" style={{ color: 'var(--color-text-secondary)' }}>Select a conversation</p>
                <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>or start a new one to simulate a customer interaction</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in" style={{ background: 'rgba(28,26,24,0.4)' }}>
          <div
            className="w-full max-w-md rounded-lg overflow-hidden"
            style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)', boxShadow: 'var(--shadow-modal)' }}
          >
            <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid var(--color-border)' }}>
              <h3 className="text-sm font-semibold" style={{ color: 'var(--color-text-primary)' }}>
                New {CHANNELS.find(c => c.id === channel)?.label} Conversation
              </h3>
              <button
                onClick={() => setShowNewChat(false)}
                className="p-1.5 rounded-md"
                style={{ color: 'var(--color-text-muted)' }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'var(--color-surface-raised)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = ''; }}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Customer Name <span style={{ color: 'var(--color-danger)' }}>*</span>
                </label>
                <input value={newChatName} onChange={e => setNewChatName(e.target.value)} className="input-field" placeholder="Enter customer name" autoFocus />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5" style={{ color: 'var(--color-text-primary)' }}>
                  Product <span className="text-xs font-normal" style={{ color: 'var(--color-text-muted)' }}>(optional)</span>
                </label>
                <select value={selectedProduct} onChange={e => setSelectedProduct(e.target.value)} className="select-field">
                  <option value="">Select a product…</option>
                  {products.map(p => <option key={p.id} value={p.id}>{p.name} (${p.listedPrice})</option>)}
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-1">
                <button onClick={() => setShowNewChat(false)} className="btn-secondary">Cancel</button>
                <button onClick={createConversation} className="btn-primary" disabled={!newChatName.trim()}>Start Conversation</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
