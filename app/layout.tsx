import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Agentic Avatar Studio',
  description: 'AI Lip-Sync Avatar Generator',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        <div className="min-h-screen flex flex-col">
          <header className="border-b border-gray-800/80 bg-[#0a0e12]/80 backdrop-blur sticky top-0 z-40">
            <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
              <div className="font-semibold tracking-tight">Agentic Avatar Studio</div>
              <div className="text-xs text-gray-400">AI Lip-Sync ? TTS ? Export MP4</div>
            </div>
          </header>
          <main className="flex-1">{children}</main>
          <footer className="border-t border-gray-800/80 text-xs text-gray-500 px-4 py-3 text-center">
            Built for Vercel deployment
          </footer>
        </div>
      </body>
    </html>
  );
}
