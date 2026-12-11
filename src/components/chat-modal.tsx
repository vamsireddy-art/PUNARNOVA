'use client';

import React, { useState, useEffect } from 'react';
import { X, Send, Tag, AlertTriangle, Ban, CheckCircle2, Shield } from 'lucide-react';
import { Product, Message } from '@/types';
import { useAppStore } from '@/lib/store';

interface ChatModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
}

export function ChatModal({ product, isOpen, onClose }: ChatModalProps) {
  const { currentUser, blockUser, reportProduct } = useAppStore();
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [offerAmount, setOfferAmount] = useState<string>('');
  const [showOfferBox, setShowOfferBox] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const [reported, setReported] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const defaultGreeting: Message = {
      id: 'm-1',
      conversationId: `conv-${product.id}`,
      senderId: product.sellerId,
      senderName: product.sellerName,
      messageType: 'text',
      content: `Hi ${currentUser?.fullName || 'there'}! Thanks for your interest in "${product.title}". Let me know if you want to inspect it or arrange a campus handover!`,
      createdAt: new Date().toISOString(),
    };

    if (!currentUser) {
      setMessages([defaultGreeting]);
      return;
    }

    fetch(
      `/api/chats?productId=${encodeURIComponent(product.id)}&buyerId=${encodeURIComponent(
        currentUser.id
      )}&sellerId=${encodeURIComponent(product.sellerId)}`,
      { cache: 'no-store' }
    )
      .then((r) => r.json())
      .then((data) => {
        if (data.success && Array.isArray(data.messages) && data.messages.length > 0) {
          setMessages(data.messages);
        } else {
          setMessages([defaultGreeting]);
        }
      })
      .catch(() => {
        setMessages([defaultGreeting]);
      });
  }, [isOpen, product.id, product.sellerId, product.sellerName, product.title, currentUser]);

  if (!isOpen) return null;

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isBlocked) return;
    const content = inputText.trim();
    setInputText('');

    if (currentUser) {
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          buyerId: currentUser.id === product.sellerId ? undefined : currentUser.id,
          buyerName: currentUser.fullName,
          messageType: 'text',
          content,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        return;
      }
    }

    const newMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId: `conv-${product.id}`,
      senderId: currentUser?.id || 'guest',
      senderName: currentUser?.fullName || 'Guest User',
      messageType: 'text',
      content,
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, newMsg]);
  };

  const handleSendOffer = async () => {
    const amount = parseFloat(offerAmount);
    if (!amount || amount <= 0) return;

    const content = `Proposed counter-offer of ₹${amount.toLocaleString('en-IN')}`;
    setShowOfferBox(false);
    setOfferAmount('');

    if (currentUser) {
      const res = await fetch('/api/chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          buyerId: currentUser.id,
          buyerName: currentUser.fullName,
          messageType: 'price_offer',
          content,
          offerAmount: amount,
          offerStatus: 'pending',
        }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.message) {
        setMessages((prev) => [...prev, data.message]);
        return;
      }
    }

    const offerMsg: Message = {
      id: `msg-${Date.now()}`,
      conversationId: `conv-${product.id}`,
      senderId: currentUser?.id || 'guest',
      senderName: currentUser?.fullName || 'Guest User',
      messageType: 'price_offer',
      content,
      offerAmount: amount,
      offerStatus: 'pending',
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, offerMsg]);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`Chat with ${product.sellerName}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') onClose();
      }}
    >
      <div className="bg-surface rounded-2xl max-w-lg w-full h-[620px] flex flex-col shadow-2xl border border-border overflow-hidden relative">
        {/* Chat Header */}
        <div className="p-4 bg-surface-secondary border-b border-border flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-full bg-slate-200 overflow-hidden shrink-0">
              <img
                src={product.sellerAvatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80'}
                alt={product.sellerName}
                className="w-full h-full object-cover"
              />
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <h4 className="font-bold text-navy-900 text-sm">{product.sellerName}</h4>
                <span className="text-[10px] bg-emerald-50 text-brand-green px-1.5 py-0.2 rounded-full font-medium border border-emerald-200">
                  Verified Student
                </span>
              </div>
              <p className="text-[11px] text-muted">
                {product.institutionName} • Safe in-app chat (Phone number masked)
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-1">
            <button
              type="button"
              onClick={async () => {
                if (confirm('Are you sure you want to report this user for moderation review?')) {
                  setReported(true);
                  await reportProduct({
                    productId: product.id,
                    productTitle: product.title,
                    reporterId: currentUser?.id || 'anonymous_student',
                    reporterName: currentUser?.fullName || 'Campus Peer',
                    reason: 'inappropriate',
                    description: `Reported seller ${product.sellerName} from in-app chat.`,
                  });
                }
              }}
              aria-label="Report user"
              className={`p-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition ${reported ? 'text-amber-600' : 'text-muted hover:text-amber-600'}`}
              title="Report User"
            >
              <AlertTriangle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                setIsBlocked(!isBlocked);
                if (!isBlocked) {
                  await blockUser(product.sellerId);
                }
              }}
              aria-label={isBlocked ? 'Unblock user' : 'Block user'}
              className={`p-1.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition ${isBlocked ? 'text-rose-600' : 'text-muted hover:text-rose-600'}`}
              title="Block User"
            >
              <Ban className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close chat dialog"
              className="p-1.5 text-muted hover:text-body rounded-lg focus:outline-none focus:ring-2 focus:ring-primary transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Product Reference Card */}
        <div className="bg-surface-secondary/70 p-2.5 px-4 flex items-center justify-between border-b border-border text-xs">
          <div className="flex items-center space-x-3 truncate">
            <img
              src={product.images[0]}
              alt={product.title}
              className="w-8 h-8 rounded-md object-cover shrink-0"
            />
            <div className="truncate">
              <p className="font-semibold text-heading truncate">{product.title}</p>
              <p className="text-muted text-[11px]">Listed at ₹{product.sellingPrice}</p>
            </div>
          </div>
          <button
            onClick={() => setShowOfferBox(!showOfferBox)}
            className="shrink-0 ml-2 px-2.5 py-1 bg-surface hover:bg-surface-secondary text-brand-blue border border-brand-blue/30 rounded-lg font-semibold flex items-center space-x-1"
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Make Offer</span>
          </button>
        </div>

        {/* Offer Negotiation Panel */}
        {showOfferBox && (
          <div className="p-3 bg-primary-soft border-b border-primary/25 flex items-center space-x-2">
            <div className="relative flex-1">
              <span className="absolute left-2.5 top-2 text-muted font-bold text-xs">₹</span>
              <input
                type="number"
                placeholder="Enter counter offer amount (e.g. 700)"
                value={offerAmount}
                onChange={(e) => setOfferAmount(e.target.value)}
                className="w-full bg-surface text-xs pl-6 pr-3 py-1.5 rounded-lg border border-blue-300 focus:outline-none"
              />
            </div>
            <button
              onClick={handleSendOffer}
              className="px-4 py-1.5 bg-primary hover:bg-primary-hover text-primary-foreground font-bold rounded-lg text-xs transition"
            >
              Send Offer
            </button>
            <button
              onClick={() => setShowOfferBox(false)}
              className="px-2 py-1.5 text-muted text-xs hover:text-body"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-surface">
          <div className="flex items-center justify-center my-2">
            <div className="bg-surface-secondary text-muted text-[11px] px-3 py-1 rounded-full flex items-center space-x-1">
              <Shield className="w-3 h-3 text-emerald-600" />
              <span>Campus Trust Mode: Never share passwords or external payment links</span>
            </div>
          </div>

          {messages.map((m) => {
            const isMe = !!currentUser && m.senderId === currentUser.id;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-2xl p-3 text-xs leading-relaxed ${isMe
                      ? 'bg-primary text-primary-foreground rounded-br-xs'
                      : 'bg-surface-secondary text-navy-900 rounded-bl-xs'
                    }`}
                >
                  {m.messageType === 'price_offer' && (
                    <div className="flex items-center space-x-1.5 mb-1 font-bold text-primary">
                      <Tag className="w-3.5 h-3.5" />
                      <span>Negotiation Offer</span>
                    </div>
                  )}
                  {m.messageType === 'deal_accepted' && (
                    <div className="flex items-center space-x-1.5 mb-1 font-bold text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Offer Accepted</span>
                    </div>
                  )}
                  <p>{m.content}</p>
                </div>
                <span className="text-[10px] text-muted mt-1 px-1">{m.createdAt}</span>
              </div>
            );
          })}
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendText} className="p-3 bg-surface-secondary border-t border-border flex items-center space-x-2">
          <input
            type="text"
            placeholder={isBlocked ? 'You have blocked this conversation' : 'Type message to seller...'}
            disabled={isBlocked}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            className="flex-1 bg-surface text-xs px-3.5 py-2.5 rounded-xl border border-border focus:outline-none focus:ring-2 focus:ring-[#10B981]/30 focus:border-primary"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isBlocked}
            className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover text-primary-foreground disabled:opacity-50 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
