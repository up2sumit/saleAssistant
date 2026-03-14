'use client';

import React, { useState } from 'react';
import { api } from '@/lib/api';

interface Product {
  id: string;
  name: string;
  description: string;
  listedPrice: number;
  category?: string | null;
  images: string[];
}

interface MarketplacePreviewProps {
  product: Product;
  onClose: () => void;
}

export default function MarketplacePreview({ product, onClose }: MarketplacePreviewProps) {
  const [activeImage, setActiveImage] = useState(0);
  const [chatMode, setChatMode] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'ai'; content: string }[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const images = product.images.length > 0 ? product.images : ['https://via.placeholder.com/600x600?text=No+Image'];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isLoading) return;

    const userMsg = inputValue.trim();
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setInputValue('');
    setIsLoading(true);

    try {
      console.log('🚀 Simulator: Sending message to backend...', { userMsg, productId: product.id });
      // Use the unified api client
      // Use a unique ID for the simulator session to prevent history bleed
      const sessionId = localStorage.getItem('sim_session_id') || Math.random().toString(36).substring(7);
      if (!localStorage.getItem('sim_session_id')) localStorage.setItem('sim_session_id', sessionId);

      const res = await api.post<{ success: boolean; data: { reply: string } }>('/webhooks/mock-fb', {
        message: userMsg,
        productId: product.id,
        customerName: 'Simulator User',
        customerId: sessionId
      });

      if (res.success) {
        setMessages(prev => [...prev, { role: 'ai', content: res.data.reply }]);
      }
    } catch (err) {
      console.error('❌ Simulator: Error sending message:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#F0F2F5] w-full max-w-[420px] h-[85vh] rounded-[24px] shadow-2xl overflow-hidden flex flex-col relative border-8 border-slate-900">
        
        {/* Simulator Toggle Badge */}
        <div className="absolute top-16 right-4 z-[101]">
           <button 
             onClick={() => {
               if (chatMode) {
                 localStorage.removeItem('sim_session_id'); // Clear session
                 setMessages([]); // Clear UI messages
               }
               setChatMode(!chatMode);
             }}
             className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest shadow-lg transition-all ${chatMode ? 'bg-red-500 text-white animate-pulse' : 'bg-blue-600 text-white hover:bg-blue-700'}`}
           >
             {chatMode ? 'Stop Simulation' : 'Chat Simulation'}
           </button>
        </div>

        {/* iOS Style Top Bar */}
        <div className="bg-white px-6 py-3 flex items-center justify-between border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-slate-400 ${chatMode ? 'bg-blue-100 text-blue-600' : 'bg-slate-100'}`}>
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
            </div>
            <span className="font-bold text-slate-800 tracking-tight">{chatMode ? 'Agent Chat' : 'Marketplace'}</span>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors">
            <svg className="w-6 h-6 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto no-scrollbar relative flex flex-col">
          
          {!chatMode ? (
            <>
              {/* Normal Listing View */}
              {/* Photos */}
              <div className="relative aspect-square bg-white flex-shrink-0">
                <img 
                  src={images[activeImage]} 
                  alt={product.name} 
                  className="w-full h-full object-cover"
                />
                
                {images.length > 1 && (
                  <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-1.5">
                    {images.map((_, i) => (
                      <button 
                        key={i}
                        onClick={() => setActiveImage(i)}
                        className={`h-1.5 rounded-full transition-all ${i === activeImage ? 'w-4 bg-blue-600' : 'w-1.5 bg-white/60'}`}
                      />
                    ))}
                  </div>
                )}

                <div className="absolute bottom-4 left-4">
                  <div className="bg-black/70 backdrop-blur-md px-3 py-1.5 rounded-lg border border-white/20">
                      <span className="text-white font-bold text-lg">${product.listedPrice}</span>
                  </div>
                </div>
              </div>

              {/* Product Info */}
              <div className="bg-white p-4 space-y-4">
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 leading-tight">{product.name}</h1>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-slate-500 text-sm">Listed in {product.category || 'General'}</span>
                    <span className="text-slate-300">•</span>
                    <span className="text-slate-500 text-sm">San Francisco, CA</span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <button 
                    onClick={() => setChatMode(true)}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" /><path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" /></svg>
                    Message
                  </button>
                  <button className="w-12 h-12 bg-slate-100 items-center justify-center flex rounded-lg hover:bg-slate-200 transition-colors">
                    <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" /></svg>
                  </button>
                  <button className="w-12 h-12 bg-slate-100 items-center justify-center flex rounded-lg hover:bg-slate-200 transition-colors">
                    <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" /></svg>
                  </button>
                </div>
              </div>

              {/* Details Section */}
              <div className="mt-2 bg-white p-4">
                <h2 className="text-lg font-bold text-slate-900 mb-3">Details</h2>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-slate-500 text-xs">Condition</p>
                      <p className="text-slate-800 text-sm font-medium">New</p>
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">Category</p>
                      <p className="text-slate-800 text-sm font-medium">{product.category || 'General'}</p>
                    </div>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                    <p className="text-slate-800 text-sm whitespace-pre-wrap leading-relaxed">
                      {product.description}
                    </p>
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col bg-slate-50 animate-fade-in chat-container">
              {/* Product Info Header in Chat */}
              <div className="bg-white p-3 flex items-center gap-3 border-b border-slate-200 sticky top-0 z-10 shadow-sm">
                 <img src={images[0]} className="w-10 h-10 rounded object-cover shadow-sm" alt="" />
                 <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">{product.name}</p>
                    <p className="text-[10px] text-blue-600 font-semibold">${product.listedPrice}</p>
                 </div>
              </div>

              {/* Message List */}
              <div className="flex-1 p-4 space-y-4 overflow-y-auto no-scrollbar pb-20">
                {messages.length === 0 && (
                   <div className="text-center py-10 px-6 space-y-4">
                      <div className="w-16 h-16 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                         <svg className="w-8 h-8" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10c0 3.866-3.582 7-8 7a8.887 8.887 0 01-2.247-.281L4 18l.415-3.074C3.202 13.632 2 11.91 2 10c0-3.866 3.582-7 8-7s8 3.134 8 7zM7 9H5v2h2V9zm8 0h-2v2h2V9zM9 9h2v2H9V9z" clipRule="evenodd" /></svg>
                      </div>
                      <p className="text-sm font-bold text-slate-900">Start a Conversation</p>
                      <p className="text-xs text-slate-500">Ask a question or make an offer to test the AI Agent logic.</p>
                      <div className="flex flex-wrap gap-2 justify-center pt-2">
                         <button onClick={() => setInputValue("Is this still available?")} className="text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1 rounded-full">Is this available?</button>
                         <button onClick={() => setInputValue(`Would you take $${Math.floor(product.listedPrice * 0.8)}?`)} className="text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1 rounded-full">Make an offer</button>
                      </div>
                   </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-[18px] px-3 py-2 text-sm shadow-sm ${m.role === 'user' ? 'bg-blue-600 text-white rounded-br-none' : 'bg-white text-slate-900 border border-slate-200 rounded-bl-none'}`}>
                      {m.content}
                    </div>
                  </div>
                ))}
                {isLoading && (
                   <div className="flex justify-start">
                      <div className="bg-white border border-slate-200 rounded-[18px] px-3 py-2 text-slate-400 flex items-center gap-1">
                         <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce"></span>
                         <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></span>
                         <span className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></span>
                      </div>
                   </div>
                )}
              </div>

              {/* Input Area */}
              <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2 absolute bottom-0 left-0 right-0">
                <input 
                  value={inputValue}
                  onChange={e => setInputValue(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 bg-slate-100 border-none px-4 py-2 rounded-full text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <button type="submit" disabled={!inputValue.trim() || isLoading} className="p-2 text-blue-600 disabled:text-slate-300 transition-colors">
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" /></svg>
                </button>
              </form>
            </div>
          )}

          {/* Seller Section */}
          <div className="mt-2 bg-white p-4 pb-8">
             <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Seller Information</h2>
                <button className="text-blue-600 font-semibold text-sm">Full Profile</button>
             </div>
             <div className="mt-4 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-slate-200 overflow-hidden">
                   <img src="https://i.pravatar.cc/100?u=seller" alt="Seller" className="w-full h-full object-cover" />
                </div>
                <div>
                   <p className="font-bold text-slate-900">Alex Rivera</p>
                   <p className="text-slate-500 text-xs">Joined Facebook in 2012</p>
                </div>
             </div>
             <div className="mt-4 flex gap-2">
                <div className="flex-1 bg-slate-100 py-2 rounded-lg flex flex-col items-center">
                   <span className="font-bold text-slate-900">4.8 ★</span>
                   <span className="text-[10px] text-slate-500 uppercase tracking-wider">Rating</span>
                </div>
                <div className="flex-1 bg-slate-100 py-2 rounded-lg flex flex-col items-center">
                   <span className="font-bold text-slate-900">150+</span>
                   <span className="text-[10px] text-slate-500 uppercase tracking-wider">Sales</span>
                </div>
             </div>
          </div>
        </div>

        {/* Home Indicator */}
        <div className="h-6 bg-white flex items-center justify-center">
           <div className="w-16 h-1 bg-slate-200 rounded-full"></div>
        </div>
      </div>
    </div>
  );
}
