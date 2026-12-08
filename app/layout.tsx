import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google'
import { Suspense } from 'react'
import { AppShell } from '@/components/shell/app-shell'
import { StaffGate } from '@/components/staff/staff-gate'
import { StaffProviders } from '@/components/staff/staff-providers'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const plexSans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600', '700'], variable: '--font-plex-sans' })
const plexMono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono' })

export const metadata: Metadata = {
  title: {
    default: 'Public Report — Staff Operations',
    template: '%s · Public Report Staff',
  },
  description:
    'Staff operations platform for Public Report: review citizen civic grievances, inspect evidence and location, and track resolution by ward.',
  generator: 'v0.app',
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#0b1a30',
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en-IN" className={`${plexSans.variable} ${plexMono.variable} bg-background`}>
      <body className="antialiased">
        <Suspense>
          <StaffProviders>
            <StaffGate>
              <AppShell>{children}</AppShell>
            </StaffGate>
          </StaffProviders>
        </Suspense>
        <Toaster position="bottom-right" />
      </body>
    </html>
  )
}
