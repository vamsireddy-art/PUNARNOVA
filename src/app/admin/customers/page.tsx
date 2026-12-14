'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Users,
  ShieldCheck,
  Search,
  Lock,
  Trash2,
  CheckCircle2,
  Clock,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useAppStore } from '@/lib/store';
import { User, UserRole, VerificationStatus } from '@/types';
import { Toast } from '@/components/ui/toast';

export default function AdminCustomersPage() {
  const { currentUser, isInitialized, refreshStore } = useAppStore();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.users)) {
        setUsers(data.users);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (currentUser?.role === 'admin') {
      loadUsers();
    } else {
      setLoading(false);
    }
  }, [currentUser?.role, loadUsers]);

  if (!isInitialized) {
    return (
      <div className="max-w-6xl mx-auto py-16 text-center text-xs text-muted">
        Loading admin session...
      </div>
    );
  }

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold text-heading">Admin Clearance Required</h2>
        <p className="text-xs text-muted">
          This page is restricted to authorized administrators.
        </p>
        <Link
          href="/auth/signin"
          className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground rounded-xl text-xs font-black inline-block transition shadow-soft"
        >
          Sign In as Administrator
        </Link>
      </div>
    );
  }

  const handleUpdateUser = async (
    userId: string,
    updates: { role?: UserRole; verificationStatus?: VerificationStatus }
  ) => {
    setUpdatingId(userId);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...updates }),
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        setUsers((prev) => prev.map((u) => (u.id === userId ? data.user : u)));
        await refreshStore();
        setToastMsg(`Updated ${data.user.fullName} in database.`);
        setTimeout(() => setToastMsg(''), 2500);
      } else {
        setToastMsg(data.error || 'Failed to update customer.');
        setTimeout(() => setToastMsg(''), 3500);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Delete user "${user.fullName}" (${user.email}) from the database?`)) return;
    setUpdatingId(user.id);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setUsers((prev) => prev.filter((u) => u.id !== user.id));
        await refreshStore();
        setToastMsg(`Removed ${user.fullName} from database.`);
        setTimeout(() => setToastMsg(''), 2500);
      } else {
        setToastMsg(data.error || 'Failed to delete customer.');
        setTimeout(() => setToastMsg(''), 3500);
      }
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.institutionName || '').toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {toastMsg && (
        <div className="fixed bottom-20 md:bottom-6 right-6 z-50">
          <Toast message={toastMsg} type="success" onClose={() => setToastMsg('')} />
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-primary uppercase tracking-wider mb-1">
            <Users className="w-4 h-4" />
            <span>Admin User Management</span>
          </div>
          <h1 className="text-2xl sm:text-[32px] font-bold font-heading text-heading tracking-tight">
            Customers ({users.length})
          </h1>
          <p className="text-xs sm:text-sm text-muted mt-1">
            Manually manage student verification status, roles, and accounts. Changes sync directly to Supabase.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, campus..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-border bg-surface text-heading focus:outline-none focus:border-primary"
            />
          </div>
          <button
            type="button"
            onClick={loadUsers}
            className="p-2 rounded-xl border border-border bg-surface hover:bg-background text-heading"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Users List */}
      <div className="bg-surface border border-border rounded-2xl shadow-soft overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-xs text-muted">Loading customers from database...</div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-xs text-muted">No matching customers found.</div>
        ) : (
          <div className="divide-y divide-border">
            {filteredUsers.map((u) => {
              const isSelf = u.id === currentUser.id;
              return (
                <div
                  key={u.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center font-bold text-sm shrink-0">
                      {u.fullName?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-heading text-sm">{u.fullName}</span>
                        {u.verificationStatus === 'verified' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-primary-soft text-primary">
                            <CheckCircle2 className="w-3 h-3" /> Verified
                          </span>
                        ) : u.verificationStatus === 'pending' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700">
                            <Clock className="w-3 h-3" /> Pending
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-background text-muted border border-border">
                            <AlertCircle className="w-3 h-3" /> {u.verificationStatus.replace('_', ' ')}
                          </span>
                        )}
                        {isSelf && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700">
                            You
                          </span>
                        )}
                      </div>
                      <p className="text-muted truncate">{u.email}</p>
                      <p className="text-[11px] text-muted truncate">
                        {u.institutionName || 'Campus Partner'} {u.mobileNumber ? `• ${u.mobileNumber}` : ''}
                      </p>
                    </div>
                  </div>

                  {/* Manual Admin Controls */}
                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-muted font-medium">Verification:</span>
                      <select
                        value={u.verificationStatus}
                        disabled={updatingId === u.id}
                        onChange={(e) =>
                          handleUpdateUser(u.id, {
                            verificationStatus: e.target.value as VerificationStatus,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-border bg-background text-heading font-semibold text-xs focus:outline-none focus:border-primary"
                      >
                        <option value="verified">Verified</option>
                        <option value="pending">Pending</option>
                        <option value="not_verified">Not Verified</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] text-muted font-medium">Role:</span>
                      <select
                        value={u.role}
                        disabled={updatingId === u.id || isSelf}
                        onChange={(e) =>
                          handleUpdateUser(u.id, { role: e.target.value as UserRole })
                        }
                        className="px-2.5 py-1.5 rounded-xl border border-border bg-background text-heading font-semibold text-xs focus:outline-none focus:border-primary disabled:opacity-50"
                      >
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                        <option value="moderator">Moderator</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>

                    {!isSelf && (
                      <button
                        type="button"
                        disabled={updatingId === u.id}
                        onClick={() => handleDeleteUser(u)}
                        className="p-2 rounded-xl border border-border text-error hover:bg-red-500/10 transition-colors disabled:opacity-40"
                        title="Delete Customer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
