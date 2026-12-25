import type { Metadata } from 'next'
import { Analytics } from '@vercel/analytics/next'
import { DM_Sans, Sora } from 'next/font/google'
import { Providers } from './providers'
import { TopAppBar, PublicNavBar, Footer } from '@/components/shell'
import './globals.css'

// Same typefaces as arsc-home
const fontDisplay = Sora({
  subsets: ['latin'],
  variable: '--font-display',
  display: 'swap',
})

const fontBody = DM_Sans({
  subsets: ['latin'],
  variable: '--font-body',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'ARSC Printing: cetak dokumen di kampus',
  description: 'Kirim PDF dari ponsel, bayar lewat QRIS, lalu ambil hasil cetaknya di sekretariat Agritech Research and Study Club (ARSC), Universitas Brawijaya.',
  authors: [{ name: 'ARSC Printing' }],
  icons: {
    icon: '/favicon.ico',
    shortcut: '/favicon.ico',
    apple: '/favicon.ico',
  },
  openGraph: {
    title: 'ARSC Printing: cetak dokumen di kampus',
    description: 'Kirim PDF dari ponsel, lalu ambil hasil cetaknya di sekretariat ARSC.',
    type: 'website',
    images: ['/logo-arsc.png'],
  },
  twitter: {
    card: 'summary',
    site: '@arsc_printing',
    images: ['/logo-arsc.png'],
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id" suppressHydrationWarning className={`${fontDisplay.variable} ${fontBody.variable}`}>
      <body className="min-h-screen flex flex-col font-body bg-background text-foreground antialiased selection:bg-primary/15 selection:text-primary">
        <Providers>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[90] focus:px-4 focus:py-3 focus:rounded-m focus:bg-[var(--md-sys-color-primary)] focus:text-[var(--md-sys-color-on-primary)]"
          >
            Lewati ke isi utama
          </a>
          <TopAppBar />
          <main id="main-content" className="flex-1 pb-[calc(104px+env(safe-area-inset-bottom))] md:pb-0">
            {children}
          </main>
          <PublicNavBar />
          <Footer />
        </Providers>
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
