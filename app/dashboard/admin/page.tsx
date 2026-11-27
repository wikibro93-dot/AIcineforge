'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { getAdminPlatformStats, adminUpdateUser } from '@/lib/services';
import { User } from '@/types';
import {
  Loader2,
  ShieldAlert,
  Search,
  Users,
  Film,
  CreditCard,
  Activity,
  Zap,
  Ban,
  CheckCircle2,
  Plus,
} from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/providers/toast-provider';
import ConfirmModal from '@/components/ui/ConfirmModal';

export default function AdminDashboard() {
  const { user, loading: authLoading } = useAuth();
  const { success, error: showError } = useToast();

  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    users: User[];
    totalUsers: number;
    totalProjects: number;
    creditsPurchased: number;
    revenueUsd: number;
    creditsConsumed: number;
    pendingJobs: number;
  } | null>(null);

  const [searchEmail, setSearchEmail] = useState('');
  const [creditAdjustMap, setCreditAdjustMap] = useState<Record<string, string>>({});
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [suspendTarget, setSuspendTarget] = useState<User | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminPlatformStats();
      setStats(data);
    } catch (err: any) {
      showError(err?.message || 'Failed to load admin metrics.');
    } finally {
      setLoading(false);
    }
  }, [showError]);

  useEffect(() => {
    if (!authLoading && user?.role === 'admin') {
      loadStats();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [authLoading, user?.role, loadStats]);

  const handleAdjustCredits = async (targetUser: User) => {
    const raw = creditAdjustMap[targetUser.id];
    const delta = Number(raw);
    if (!raw || Number.isNaN(delta) || delta === 0) {
      showError('Enter a non-zero numeric credit adjustment (e.g. 100 or -50).');
      return;
    }

    setBusyUserId(targetUser.id);
    try {
      await adminUpdateUser(targetUser.id, { creditsDelta: delta });
      success(
        `Adjusted ${targetUser.email} by ${delta > 0 ? `+${delta}` : delta} credits.`,
        'Credits Updated'
      );
      setCreditAdjustMap((prev) => ({ ...prev, [targetUser.id]: '' }));
      await loadStats();
    } catch (err: any) {
      showError(err?.message || 'Failed to adjust credits.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleConfirmSuspendToggle = async () => {
    if (!suspendTarget) return;
    const nextRole = suspendTarget.role === 'suspended' ? 'user' : 'suspended';
    setBusyUserId(suspendTarget.id);
    try {
      await adminUpdateUser(suspendTarget.id, { role: nextRole });
      success(
        nextRole === 'suspended'
          ? `Suspended ${suspendTarget.email}.`
          : `Reactivated ${suspendTarget.email}.`,
        'Account Status Updated'
      );
      setSuspendTarget(null);
      await loadStats();
    } catch (err: any) {
      showError(err?.message || 'Failed to update account status.');
    } finally {
      setBusyUserId(null);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-6 py-10 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6 text-red-400" />
        </div>
        <div className="space-y-1.5">
          <h1 className="text-xl font-display font-bold text-zinc-100">Access Restricted</h1>
          <p className="text-sm text-zinc-400">
            Administrative privileges are required to view platform operations.
          </p>
        </div>
        <Link
          href="/dashboard"
          className="inline-block px-5 py-2.5 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors"
        >
          Return to Studio
        </Link>
      </div>
    );
  }

  const filteredUsers = (stats?.users || []).filter((u) => {
    if (!searchEmail.trim()) return true;
    const q = searchEmail.trim().toLowerCase();
    return (
      u.email?.toLowerCase().includes(q) ||
      u.displayName?.toLowerCase().includes(q) ||
      u.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-400">Operations Console</p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100">
            Platform Administration
          </h1>
          <p className="text-sm text-zinc-400">
            Real-time user metrics, Polar.sh credit ledger totals, queue monitor, and account controls.
          </p>
        </div>
        <button
          type="button"
          onClick={loadStats}
          className="px-4 py-2 bg-[#111114] border border-zinc-800 rounded-lg text-xs font-medium text-zinc-200 hover:border-zinc-700 transition-colors self-start sm:self-auto whitespace-nowrap"
        >
          Refresh Metrics
        </button>
      </div>

      {/* 5-Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Registered Users</span>
            <Users className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {(stats?.totalUsers || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Film Projects</span>
            <Film className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {(stats?.totalProjects || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Credits Purchased</span>
            <CreditCard className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-mono font-semibold text-emerald-400 tabular-nums">
            {(stats?.creditsPurchased || 0).toLocaleString()}
          </p>
          <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
            ${(stats?.revenueUsd || 0).toFixed(2)} USD gross
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Credits Consumed</span>
            <Zap className="w-4 h-4 text-zinc-500" />
          </div>
          <p className="text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {(stats?.creditsConsumed || 0).toLocaleString()}
          </p>
        </div>

        <div className="bg-[#111114] border border-zinc-800/80 rounded-xl p-5 space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>Pending Jobs</span>
            <Activity className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-mono font-semibold text-amber-400 tabular-nums">
            {(stats?.pendingJobs || 0).toLocaleString()}
          </p>
        </div>
      </div>

      {/* User Directory & Controls */}
      <section className="bg-[#111114] border border-zinc-800/80 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="text-sm font-semibold text-zinc-100">User Directory</h2>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchEmail}
              onChange={(e) => setSearchEmail(e.target.value)}
              placeholder="Search by email or name..."
              aria-label="Search users by email or name"
              className="w-full bg-[#09090B] border border-zinc-800 rounded-lg pl-9 pr-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-zinc-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs text-zinc-400">
                <th className="py-3 px-6 font-medium">User</th>
                <th className="py-3 px-4 font-medium">Role / Status</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium text-right">Credits</th>
                <th className="py-3 px-4 font-medium text-right">Adjust Credits</th>
                <th className="py-3 px-6 font-medium text-right">Access</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-xs">
              {filteredUsers.map((u) => {
                const isSuspended = u.role === 'suspended';
                const isSelf = u.id === user.id;
                return (
                  <tr key={u.id} className="hover:bg-zinc-900/40 transition-colors">
                    <td className="py-3 px-6">
                      <p className="font-medium text-zinc-100">{u.email}</p>
                      <p className="text-[11px] text-zinc-500">{u.displayName || u.id}</p>
                    </td>
                    <td className="py-3 px-4">
                      {isSuspended ? (
                        <span className="inline-flex items-center gap-1.5 text-red-400 font-medium">
                          <Ban className="w-3.5 h-3.5" />
                          Suspended
                        </span>
                      ) : u.role === 'admin' ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Admin
                        </span>
                      ) : (
                        <span className="text-zinc-300">Active</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-zinc-300 capitalize">{u.plan || 'free'}</td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-zinc-100 tabular-nums">
                      {(u.credits || 0).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          value={creditAdjustMap[u.id] || ''}
                          onChange={(e) =>
                            setCreditAdjustMap((prev) => ({ ...prev, [u.id]: e.target.value }))
                          }
                          placeholder="+/-"
                          aria-label={`Credit delta for ${u.email}`}
                          className="w-20 bg-[#09090B] border border-zinc-800 rounded-md px-2 py-1 text-right font-mono text-xs text-zinc-100 tabular-nums"
                        />
                        <button
                          type="button"
                          disabled={busyUserId === u.id}
                          onClick={() => handleAdjustCredits(u)}
                          className="px-2.5 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-100 rounded-md font-medium transition-colors inline-flex items-center gap-1 disabled:opacity-50 whitespace-nowrap"
                        >
                          <Plus className="w-3 h-3" />
                          Apply
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-6 text-right">
                      <button
                        type="button"
                        disabled={isSelf || busyUserId === u.id}
                        onClick={() => setSuspendTarget(u)}
                        className={`px-3 py-1 rounded-md font-medium transition-colors disabled:opacity-40 whitespace-nowrap ${
                          isSuspended
                            ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25'
                            : 'bg-red-500/15 text-red-400 hover:bg-red-500/25'
                        }`}
                      >
                        {isSuspended ? 'Reactivate' : 'Suspend'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredUsers.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-zinc-500">
                    No matching users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmModal
        isOpen={!!suspendTarget}
        title={
          suspendTarget?.role === 'suspended'
            ? 'Reactivate User Account'
            : 'Suspend User Account'
        }
        description={
          suspendTarget?.role === 'suspended'
            ? `Restore studio access and generation privileges for ${suspendTarget?.email}?`
            : `Suspend ${suspendTarget?.email}? Firestore security rules will immediately block all project creations and generation jobs for this user.`
        }
        confirmLabel={suspendTarget?.role === 'suspended' ? 'Reactivate' : 'Suspend User'}
        destructive={suspendTarget?.role !== 'suspended'}
        isLoading={busyUserId === suspendTarget?.id}
        onConfirm={handleConfirmSuspendToggle}
        onCancel={() => setSuspendTarget(null)}
      />
    </div>
  );
}
