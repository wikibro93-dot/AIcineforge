import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { FirebaseProvider } from '@/components/providers/firebase-provider';
import { Web3Provider } from '@/components/providers/web3-provider';
import { ToastProvider } from '@/components/providers/toast-provider';
import Footer from '@/components/layout/footer';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-display',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'CineForge AI Film Studio | Multi-Scene AI Film Production',
  description:
    'Professional AI Film Studio for creating multi-scene cinematic masterpieces with consistent characters.',
  openGraph: {
    title: 'CineForge AI Film Studio',
    description:
      'Professional AI Film Studio for creating multi-scene cinematic masterpieces with consistent characters.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable} dark`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#09090B] text-zinc-100 antialiased font-sans selection:bg-emerald-500/30 selection:text-emerald-100"
      >
        <FirebaseProvider>
          <ToastProvider>
            <Web3Provider>
              <div className="min-h-screen flex flex-col">
                <div className="flex-1">{children}</div>
                <Footer />
              </div>
            </Web3Provider>
          </ToastProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
