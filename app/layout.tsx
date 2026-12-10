import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'DJ Set Builder',
  description: 'Build and analyze DJ sets with AI',
}

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`dark ${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className={`min-h-full flex flex-col ${GeistSans.className}`}>
        {children}
      </body>
    </html>
  )
}
