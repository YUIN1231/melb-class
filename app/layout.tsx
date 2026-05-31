import type { Metadata } from 'next'
import { Space_Grotesk, Inter, Playfair_Display } from 'next/font/google'
import Link from 'next/link'
import './globals.css'

const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
})
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space',
  weight: ['300', '400', '500', '600', '700'],
})
const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })

export const metadata: Metadata = {
  title: 'Melbourne After Class',
  description: 'Internal tools for Melbourne After Class',
}

const NAV: { href: string; label: string }[] = [
  { href: '/place-collector', label: 'Place Collector' },
]

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${playfair.variable} ${spaceGrotesk.variable} ${inter.variable}`}>
      <body style={{ minHeight: '100svh', display: 'flex', flexDirection: 'column' }}>
        <style>{`
          @media (max-width: 500px) {
            .nav-brand { display: none !important; }
            .nav-root { padding: 0 12px !important; }
          }
        `}</style>
        <nav className="nav-root" style={{
          borderBottom: '1px solid var(--border-2)',
          background: 'var(--surface)',
          padding: '0 24px',
          display: 'flex',
          alignItems: 'stretch',
          gap: 0,
          overflow: 'hidden',
        }}>
          <span className="nav-brand" style={{
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: '1rem',
            fontWeight: 400,
            color: 'var(--text-2)',
            display: 'flex',
            alignItems: 'center',
            paddingRight: '20px',
            borderRight: '1px solid var(--border-2)',
            marginRight: '4px',
            whiteSpace: 'nowrap',
          }}>
            Melbourne After Class
          </span>
          {NAV.map(({ href, label }) => (
            <Link key={href} href={href} style={{
              fontFamily: 'var(--font-space)',
              fontSize: '11px',
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: 'var(--text-2)',
              textDecoration: 'none',
              padding: '14px 16px',
              display: 'flex',
              alignItems: 'center',
              borderBottom: '2px solid transparent',
              transition: 'color 0.15s',
            }}>
              {label}
            </Link>
          ))}
        </nav>
        <div style={{ flex: 1 }}>{children}</div>
      </body>
    </html>
  )
}
