'use client';

import React from 'react';
import { useWeb3 } from '@/components/providers/web3-provider';
import { Wallet, LogOut, AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';

export default function WalletConnect() {
  const { account, isConnecting, error, connect, disconnect } = useWeb3();

  if (account) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-400">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-bold text-emerald-400">Wallet Connected</p>
              <p className="text-xs font-mono text-white/60">
                {account.slice(0, 6)}...{account.slice(-4)}
              </p>
            </div>
          </div>
          <button
            onClick={disconnect}
            className="p-2 text-white/40 hover:text-white transition-colors"
            title="Disconnect Wallet"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        onClick={connect}
        disabled={isConnecting}
        className="w-full flex items-center justify-center gap-3 px-6 py-4 bg-white text-black rounded-xl font-bold hover:scale-[1.02] transition-all disabled:opacity-50 disabled:scale-100"
      >
        {isConnecting ? (
          <>
            <Loader2 className="w-5 h-5 animate-spin" />
            Connecting MetaMask...
          </>
        ) : (
          <>
            <Wallet className="w-5 h-5" />
            Connect MetaMask Wallet
          </>
        )}
      </button>

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}
    </div>
  );
}
