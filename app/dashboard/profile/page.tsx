'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/components/providers/firebase-provider';
import { updateUserProfile } from '@/lib/services';
import { User, Save, Loader2, ShieldAlert, CreditCard, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/providers/toast-provider';

export default function ProfilePage() {
  const { user, loading: authLoading, signIn } = useAuth();
  const { success, error: showError } = useToast();
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    displayName: '',
    bio: '',
    phoneNumber: '',
    extraInfo: '',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        displayName: user.displayName || '',
        bio: user.bio || '',
        phoneNumber: user.phoneNumber || '',
        extraInfo: user.extraInfo || '',
      });
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setIsSaving(true);
    try {
      await updateUserProfile(user.id, formData);
      success('Your studio profile has been updated.', 'Profile Saved');
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      showError(err?.message || 'Failed to update profile.');
    } finally {
      setIsSaving(false);
    }
  };

  if (authLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-16 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-6 py-24 text-center space-y-4">
        <h1 className="text-xl font-display font-bold text-zinc-100">Sign in required</h1>
        <p className="text-sm text-zinc-400">Please sign in to manage your director profile.</p>
        <button
          type="button"
          onClick={signIn}
          className="px-5 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-emerald-400 transition-colors"
        >
          Sign In with Google
        </button>
      </div>
    );
  }

  const availableCredits = Math.max(0, (user.credits || 0) - (user.creditsReserved || 0));

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-zinc-800/80 pb-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-zinc-100">
            Account Profile
          </h1>
          <p className="text-sm text-zinc-400">
            Manage your director identity, contact details, and Polar.sh billing tier.
          </p>
        </div>

        {user.role === 'admin' && (
          <Link
            href="/dashboard/admin"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#111114] border border-zinc-800 text-emerald-400 rounded-lg text-xs font-semibold hover:border-zinc-700 transition-colors self-start sm:self-auto"
          >
            <ShieldAlert className="w-4 h-4" />
            Admin Console
          </Link>
        )}
      </div>

      {/* Billing Summary Card */}
      <section className="bg-[#111114] border border-zinc-800/80 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <CreditCard className="w-5 h-5 text-emerald-400 mt-0.5 shrink-0" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-zinc-100 capitalize">
              {user.plan || 'free'} Plan ·{' '}
              <span className="font-mono tabular-nums text-emerald-400">
                {availableCredits.toLocaleString()} credits available
              </span>
            </h2>
            <p className="text-xs text-zinc-400">
              {user.creditsExpiry
                ? `Monthly credits reset on ${new Date(user.creditsExpiry).toLocaleDateString()}.`
                : 'Credit packs never expire. All payments are processed by Polar.sh.'}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/credits"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-zinc-100 text-zinc-950 rounded-lg text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          Manage Credits
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </section>

      {/* Profile Form */}
      <form onSubmit={handleSave} className="bg-[#111114] border border-zinc-800/80 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-2.5 pb-4 border-b border-zinc-800/80">
          <User className="w-4 h-4 text-zinc-400" />
          <h2 className="text-base font-display font-semibold text-zinc-100">Director Identity</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label htmlFor="profile-name" className="text-xs font-medium text-zinc-400 block">
              Display Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={formData.displayName}
              onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
              className="w-full bg-[#09090B] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 transition-colors"
              placeholder="Your name"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-email" className="text-xs font-medium text-zinc-400 block">
              Account Email
            </label>
            <input
              id="profile-email"
              type="email"
              value={user.email}
              disabled
              className="w-full bg-zinc-900/50 border border-zinc-800/60 rounded-lg px-3.5 py-2.5 text-sm text-zinc-500 cursor-not-allowed"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-phone" className="text-xs font-medium text-zinc-400 block">
              Production Phone (Optional)
            </label>
            <input
              id="profile-phone"
              type="tel"
              value={formData.phoneNumber}
              onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
              className="w-full bg-[#09090B] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 transition-colors"
              placeholder="+1 (555) 000-0000"
            />
          </div>

          <div className="space-y-2">
            <label htmlFor="profile-studio" className="text-xs font-medium text-zinc-400 block">
              Studio / Production Notes
            </label>
            <input
              id="profile-studio"
              type="text"
              value={formData.extraInfo}
              onChange={(e) => setFormData({ ...formData, extraInfo: e.target.value })}
              className="w-full bg-[#09090B] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 transition-colors"
              placeholder="Production company or aesthetic focus"
            />
          </div>

          <div className="md:col-span-2 space-y-2">
            <label htmlFor="profile-bio" className="text-xs font-medium text-zinc-400 block">
              Director Bio
            </label>
            <textarea
              id="profile-bio"
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              className="w-full h-24 bg-[#09090B] border border-zinc-800 rounded-lg px-3.5 py-2.5 text-sm text-zinc-100 focus:border-zinc-600 transition-colors resize-none"
              placeholder="Share your filmmaking style and creative background..."
            />
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-zinc-800/80">
          <button
            type="submit"
            disabled={isSaving}
            className="px-6 py-2.5 bg-emerald-500 text-zinc-950 rounded-lg font-semibold text-xs inline-flex items-center gap-2 hover:bg-emerald-400 transition-colors disabled:opacity-50"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
