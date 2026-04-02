'use client'

import { useState } from 'react'

type Message = { role: 'user' | 'assistant' | 'system'; content: string; toolCalls?: ToolCall[] }
type ToolCall = { name: string; args: Record<string, string>; result?: string; status: 'pending' | 'approved' | 'denied' | 'executed' }
type ConnectedAccount = { provider: string; email: string; scopes: string[]; connected: boolean }

const DEMO_ACCOUNTS: ConnectedAccount[] = [
  { provider: 'Google', email: 'user@gmail.com', scopes: ['calendar.events', 'gmail.send', 'gmail.read'], connected: true },
  { provider: 'GitHub', email: 'user', scopes: ['repo', 'issues'], connected: true },
  { provider: 'Slack', email: 'workspace', scopes: ['chat:write', 'channels:read'], connected: false },
]

const DEMO_AUDIT_LOG = [
  { time: '14:32:01', action: 'token_fetch', provider: 'Google', scope: 'calendar.events', status: 'granted', agent: 'schedule-agent' },
  { time: '14:32:03', action: 'api_call', provider: 'Google Calendar', scope: 'events.insert', status: 'executed', agent: 'schedule-agent' },
  { time: '14:31:45', action: 'token_fetch', provider: 'GitHub', scope: 'issues.create', status: 'granted', agent: 'task-agent' },
  { time: '14:30:12', action: 'step_up_auth', provider: 'Gmail', scope: 'gmail.send', status: 'user_approved', agent: 'email-agent' },
  { time: '14:30:15', action: 'api_call', provider: 'Gmail', scope: 'messages.send', status: 'executed', agent: 'email-agent' },
]

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'system', content: 'AgentDesk is ready. I can manage your calendar, draft emails, create GitHub issues, and more — all secured through Auth0 Token Vault.' }
  ])
  const [input, setInput] = useState('')
  const [tab, setTab] = useState<'chat' | 'accounts' | 'audit' | 'permissions'>('chat')
  const [accounts] = useState(DEMO_ACCOUNTS)
  const [pendingApproval, setPendingApproval] = useState<ToolCall | null>(null)

  const handleSend = () => {
    if (!input.trim()) return
    const userMsg: Message = { role: 'user', content: input }
    setMessages(prev => [...prev, userMsg])
    setInput('')

    // Simulate agent response based on input
    setTimeout(() => {
      const lower = input.toLowerCase()
      if (lower.includes('meeting') || lower.includes('calendar') || lower.includes('schedule')) {
        const toolCall: ToolCall = {
          name: 'google_calendar.create_event',
          args: { title: 'Team Standup', date: 'Tomorrow 10:00 AM', duration: '30min' },
          status: 'executed',
          result: 'Event created: "Team Standup" — Tomorrow at 10:00 AM (30 min)'
        }
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '✅ I\'ve created the calendar event using your Google Calendar connection via Token Vault.\n\n**Token Vault Flow:**\n1. Requested `calendar.events` scope from Token Vault\n2. Token Vault returned a fresh access token (no user interaction needed — pre-authorized scope)\n3. Created the event via Google Calendar API\n4. Token automatically rotated after use',
          toolCalls: [toolCall]
        }])
      } else if (lower.includes('email') || lower.includes('send') || lower.includes('mail')) {
        const toolCall: ToolCall = {
          name: 'gmail.send_email',
          args: { to: 'team@company.com', subject: 'Weekly Update', body: 'Hi team...' },
          status: 'pending'
        }
        setPendingApproval(toolCall)
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '⚠️ **Step-up authentication required.** Sending emails is a sensitive action.\n\nToken Vault has flagged `gmail.send` as requiring explicit user approval (CIBA flow).\n\nPlease approve or deny this action:',
          toolCalls: [toolCall]
        }])
      } else if (lower.includes('issue') || lower.includes('github') || lower.includes('bug')) {
        const toolCall: ToolCall = {
          name: 'github.create_issue',
          args: { repo: 'myorg/myapp', title: 'Fix login redirect bug', labels: 'bug,priority:high' },
          status: 'executed',
          result: 'Issue #142 created in myorg/myapp'
        }
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: '✅ GitHub issue created. Token Vault provided a scoped token with only `issues:write` permission — the agent never sees your full GitHub token.\n\n**Security:** Token Vault ensures least-privilege access. Even though your GitHub connection has `repo` scope, the agent only received a token scoped to issue creation.',
          toolCalls: [toolCall]
        }])
      } else {
        setMessages(prev => [...prev, {
          role: 'assistant',
          content: 'I can help you with:\n\n🗓️ **Calendar** — "Schedule a meeting tomorrow at 10am"\n📧 **Email** — "Send a weekly update to the team" (requires step-up auth)\n🐛 **GitHub** — "Create a bug report for the login issue"\n\nAll actions are secured through Auth0 Token Vault, which manages OAuth tokens for your connected accounts. Try one!'
        }])
      }
    }, 800)
  }

  const handleApproval = (approved: boolean) => {
    if (!pendingApproval) return
    setPendingApproval(null)
    if (approved) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '✅ **Approved via CIBA.** Email sent successfully.\n\nToken Vault completed the step-up authentication flow:\n1. Agent requested `gmail.send` scope\n2. Token Vault triggered CIBA (Client-Initiated Backchannel Authentication)\n3. You approved the action\n4. Token Vault issued a time-limited token\n5. Email sent, token expired immediately after',
        toolCalls: [{ ...pendingApproval, status: 'approved', result: 'Email sent to team@company.com' }]
      }])
    } else {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '❌ **Denied.** The email was not sent. Token Vault revoked the pending authorization.\n\nThis demonstrates human-in-the-loop control: sensitive actions require explicit approval, even when the agent has the technical capability.',
        toolCalls: [{ ...pendingApproval, status: 'denied' }]
      }])
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-xl">🤖</div>
          <div>
            <h1 className="text-xl font-bold">AgentDesk</h1>
            <p className="text-xs text-gray-400">Secured by Auth0 Token Vault</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-2 py-1 rounded-full bg-green-500/20 text-green-400 text-xs">● Connected</span>
          <span className="px-2 py-1 rounded-full bg-blue-500/20 text-blue-400 text-xs">3 accounts</span>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-gray-800 px-6 flex gap-1">
        {(['chat', 'accounts', 'audit', 'permissions'] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-medium capitalize transition-colors ${
              tab === t ? 'border-b-2 border-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'
            }`}>
            {t === 'chat' ? '💬 Chat' : t === 'accounts' ? '🔗 Accounts' : t === 'audit' ? '📋 Audit Log' : '🛡️ Permissions'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {tab === 'chat' && (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {messages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-2xl rounded-xl px-4 py-3 ${
                    msg.role === 'user' ? 'bg-blue-600' :
                    msg.role === 'system' ? 'bg-gray-800 border border-gray-700' :
                    'bg-gray-800'
                  }`}>
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    {msg.toolCalls?.map((tc, j) => (
                      <div key={j} className="mt-3 rounded-lg bg-gray-900 border border-gray-700 p-3 text-xs font-mono">
                        <div className="flex items-center gap-2 mb-2">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            tc.status === 'executed' ? 'bg-green-500/20 text-green-400' :
                            tc.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                            tc.status === 'denied' ? 'bg-red-500/20 text-red-400' :
                            'bg-yellow-500/20 text-yellow-400'
                          }`}>{tc.status.toUpperCase()}</span>
                          <span className="text-gray-400">{tc.name}</span>
                        </div>
                        <div className="text-gray-500">
                          {Object.entries(tc.args).map(([k, v]) => (
                            <div key={k}><span className="text-gray-400">{k}:</span> {v}</div>
                          ))}
                        </div>
                        {tc.result && <div className="mt-2 text-green-400 border-t border-gray-700 pt-2">→ {tc.result}</div>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              {pendingApproval && (
                <div className="flex justify-center gap-3">
                  <button onClick={() => handleApproval(true)}
                    className="px-6 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-medium transition-colors">
                    ✅ Approve (CIBA)
                  </button>
                  <button onClick={() => handleApproval(false)}
                    className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-sm font-medium transition-colors">
                    ❌ Deny
                  </button>
                </div>
              )}
            </div>
            <div className="border-t border-gray-800 p-4">
              <div className="flex gap-2 max-w-4xl mx-auto">
                <input value={input} onChange={e => setInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="Ask your agent to manage calendar, send emails, create issues..."
                  className="flex-1 bg-gray-800 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500 placeholder-gray-500" />
                <button onClick={handleSend}
                  className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-xl text-sm font-medium transition-colors">
                  Send
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'accounts' && (
          <div className="p-6 max-w-4xl mx-auto space-y-4">
            <h2 className="text-lg font-bold mb-4">Connected Accounts (via Token Vault)</h2>
            <p className="text-sm text-gray-400 mb-6">
              Token Vault securely stores and manages OAuth tokens for your connected services.
              Your agent never sees raw tokens — Token Vault issues scoped, time-limited credentials per action.
            </p>
            {accounts.map((acc, i) => (
              <div key={i} className="bg-gray-800 rounded-xl p-4 flex items-center justify-between border border-gray-700">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-lg bg-gray-700 flex items-center justify-center text-2xl">
                    {acc.provider === 'Google' ? '🔵' : acc.provider === 'GitHub' ? '⚫' : '💬'}
                  </div>
                  <div>
                    <h3 className="font-medium">{acc.provider}</h3>
                    <p className="text-xs text-gray-400">{acc.email}</p>
                    <div className="flex gap-1 mt-1">
                      {acc.scopes.map(s => (
                        <span key={s} className="px-1.5 py-0.5 rounded bg-gray-700 text-[10px] text-gray-300">{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  acc.connected ? 'bg-green-500/20 text-green-400' : 'bg-gray-700 text-gray-400'
                }`}>{acc.connected ? '● Connected' : 'Connect'}</span>
              </div>
            ))}
            <div className="bg-gray-800/50 rounded-xl p-4 border border-dashed border-gray-700 text-center">
              <p className="text-gray-400 text-sm">+ Connect another service via Token Vault</p>
            </div>
          </div>
        )}

        {tab === 'audit' && (
          <div className="p-6 max-w-4xl mx-auto">
            <h2 className="text-lg font-bold mb-4">Token Vault Audit Log</h2>
            <p className="text-sm text-gray-400 mb-6">
              Every token request and API call through Token Vault is logged for security and compliance.
            </p>
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-700 text-left text-gray-400">
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">Action</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Scope</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {DEMO_AUDIT_LOG.map((log, i) => (
                    <tr key={i} className="border-b border-gray-700/50 hover:bg-gray-700/30">
                      <td className="px-4 py-2.5 text-gray-400 font-mono text-xs">{log.time}</td>
                      <td className="px-4 py-2.5 text-xs">{log.agent}</td>
                      <td className="px-4 py-2.5 text-xs font-mono">{log.action}</td>
                      <td className="px-4 py-2.5 text-xs">{log.provider}</td>
                      <td className="px-4 py-2.5 text-xs font-mono text-gray-400">{log.scope}</td>
                      <td className="px-4 py-2.5">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          log.status === 'granted' || log.status === 'executed' ? 'bg-green-500/20 text-green-400' :
                          log.status === 'user_approved' ? 'bg-blue-500/20 text-blue-400' :
                          'bg-yellow-500/20 text-yellow-400'
                        }`}>{log.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'permissions' && (
          <div className="p-6 max-w-4xl mx-auto space-y-6">
            <h2 className="text-lg font-bold">Agent Permission Policies</h2>
            <p className="text-sm text-gray-400">
              Define which actions require automatic approval vs. step-up authentication (CIBA).
              Token Vault enforces these policies at the token level.
            </p>
            {[
              { scope: 'calendar.events.read', level: 'auto', desc: 'Read calendar events' },
              { scope: 'calendar.events.write', level: 'auto', desc: 'Create/modify calendar events' },
              { scope: 'gmail.read', level: 'auto', desc: 'Read email messages' },
              { scope: 'gmail.send', level: 'step-up', desc: 'Send emails on your behalf' },
              { scope: 'github.issues', level: 'auto', desc: 'Create and manage GitHub issues' },
              { scope: 'github.code', level: 'step-up', desc: 'Push code to repositories' },
              { scope: 'slack.send', level: 'step-up', desc: 'Send Slack messages' },
            ].map((perm, i) => (
              <div key={i} className="bg-gray-800 rounded-xl p-4 flex items-center justify-between border border-gray-700">
                <div>
                  <p className="font-medium text-sm">{perm.desc}</p>
                  <p className="text-xs text-gray-400 font-mono mt-0.5">{perm.scope}</p>
                </div>
                <select defaultValue={perm.level}
                  className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-1.5 text-xs text-white">
                  <option value="auto">✅ Auto-approve</option>
                  <option value="step-up">⚠️ Step-up Auth (CIBA)</option>
                  <option value="deny">❌ Always Deny</option>
                </select>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
