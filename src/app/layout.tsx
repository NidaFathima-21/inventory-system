import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { Toaster } from '@/components/ui/toast'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Allo — Inventory & Fulfillment',
  description: 'Multi-warehouse inventory reservation platform',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.className} bg-white min-h-screen`}>
        <header className="border-b border-gray-100 bg-white/90 backdrop-blur-md sticky top-0 z-50 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 py-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* Logo mark */}
              <div className="relative">
                <div className="w-10 h-10 bg-gradient-to-br from-gray-900 via-gray-800 to-black rounded-xl flex items-center justify-center shadow-lg">
                  <span className="text-white font-black text-lg tracking-tighter">A</span>
                </div>
                <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white" />
              </div>
              {/* Brand name */}
              <div className="flex flex-col leading-none">
                <span className="font-black text-xl tracking-tight text-gray-900" style={{fontFamily: 'Inter, sans-serif', letterSpacing: '-0.04em'}}>
                  allo
                </span>
                <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest">
                  Inventory Platform
                </span>
              </div>
            </div>

            {/* Right side badge */}
            <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5">
              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
              <span className="text-xs font-semibold text-emerald-700">Live Stock Updates</span>
            </div>
          </div>
        </header>
        <main className="max-w-6xl mx-auto px-6 py-10">{children}</main>
        <Toaster richColors position="top-right" />
      </body>
    </html>
  )
}
