import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'AgentDesk — AI Assistant with Auth0 Token Vault',
  description: 'An AI agent that securely manages your calendar, emails, and tasks through Auth0 Token Vault connected accounts.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-950 text-white min-h-screen">{children}</body>
    </html>
  )
}
