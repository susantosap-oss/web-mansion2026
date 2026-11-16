import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'GAS Control',
  robots: { index: false, follow: false },
}

export default function GasControlLayout({ children }: { children: React.ReactNode }) {
  return children
}
