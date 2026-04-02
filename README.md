# AgentDesk — AI Agent with Auth0 Token Vault

![AgentDesk](https://img.shields.io/badge/Auth0-Token%20Vault-blue) ![Next.js](https://img.shields.io/badge/Next.js-14-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue)

**AgentDesk** is an AI-powered productivity assistant that securely manages your calendar, emails, and GitHub issues through **Auth0 Token Vault**. It demonstrates how AI agents can safely access third-party APIs on behalf of users without ever seeing raw OAuth tokens.

## 🎯 What It Does

AgentDesk acts as your personal AI assistant that can:
- 📅 **Schedule meetings** via Google Calendar
- 📧 **Draft and send emails** via Gmail (with step-up authentication)
- 🐛 **Create GitHub issues** with proper labels and assignees
- 📊 **Full audit trail** of every token request and API call

All powered by **Auth0 Token Vault** for secure, scoped, time-limited token management.

## 🔐 How Token Vault Works in AgentDesk

### The Problem
Traditional AI agents need direct access to user OAuth tokens — a massive security risk. If the agent is compromised, all tokens are exposed.

### The Solution: Token Vault
Auth0 Token Vault acts as a secure intermediary:

```
User → Auth0 Login → Token Vault stores refresh tokens
                            ↓
Agent needs action → Requests scoped token from Vault
                            ↓
Token Vault issues time-limited, scope-restricted token
                            ↓
Agent executes API call → Token expires immediately
```

### Key Security Features Demonstrated

1. **Least-Privilege Tokens**: When the agent creates a calendar event, Token Vault issues a token scoped to `calendar.events` only — even though the user's Google connection has broader permissions.

2. **Step-Up Authentication (CIBA)**: Sensitive actions like sending emails trigger Client-Initiated Backchannel Authentication. The agent requests authorization, the user approves in real-time, and only then does Token Vault issue the token.

3. **Automatic Token Rotation**: Tokens are single-use and expire immediately after the API call completes.

4. **Audit Logging**: Every token request, approval, and API call is logged with agent identity, scope, and timestamp.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│                  AgentDesk UI               │
│  (Next.js 14 + React + Tailwind CSS)       │
├─────────────────────────────────────────────┤
│              Agent API Layer                │
│  Intent Classification → Action Router      │
├──────────┬──────────────────────────────────┤
│          │    Auth0 Token Vault             │
│          │  ┌──────────────────────────┐    │
│  Policy  │  │ Token Storage (encrypted)│    │
│  Engine  │  │ Scope Enforcement        │    │
│          │  │ CIBA Step-up Auth        │    │
│          │  │ Audit Logging            │    │
│          │  └──────────────────────────┘    │
├──────────┴──────────────────────────────────┤
│           Third-Party APIs                  │
│  Google Calendar │ Gmail │ GitHub │ Slack   │
└─────────────────────────────────────────────┘
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- Auth0 account with Token Vault enabled
- Connected accounts (Google, GitHub, etc.)

### Setup

```bash
# Clone the repo
git clone https://github.com/JuanM94/agentdesk.git
cd agentdesk

# Install dependencies
npm install --legacy-peer-deps

# Configure environment
cp .env.example .env.local
# Edit .env.local with your Auth0 credentials

# Run development server
npm run dev
```

### Environment Variables

```env
AUTH0_SECRET='your-secret'
AUTH0_BASE_URL='http://localhost:3000'
AUTH0_ISSUER_BASE_URL='https://your-tenant.auth0.com'
AUTH0_CLIENT_ID='your-client-id'
AUTH0_CLIENT_SECRET='your-client-secret'
```

## 🎥 Demo

The app includes a fully interactive demo mode:

1. **Chat Tab**: Talk to the agent — try "Schedule a meeting tomorrow" or "Send an email to the team"
2. **Accounts Tab**: View connected accounts managed by Token Vault
3. **Audit Log**: See real-time logging of every token operation
4. **Permissions**: Configure which actions require step-up auth vs. auto-approval

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Auth**: Auth0 for AI Agents SDK
- **Token Management**: Auth0 Token Vault
- **Step-up Auth**: CIBA (Client-Initiated Backchannel Authentication)

## 📁 Project Structure

```
src/
├── app/
│   ├── api/
│   │   └── agent/
│   │       └── route.ts      # Agent API with Token Vault integration
│   ├── layout.tsx             # Root layout
│   ├── page.tsx               # Main UI (chat, accounts, audit, permissions)
│   └── globals.css            # Tailwind styles
└── lib/                       # Utility modules
```

## 🔮 Future Enhancements

- [ ] Multi-agent orchestration with per-agent permission policies
- [ ] Webhook integration for async CIBA notifications
- [ ] Token usage analytics dashboard
- [ ] Custom policy editor with natural language rules

## ## Bonus Blog Post

### Building AgentDesk: Why Token Vault Changes Everything for AI Agents

When I started building AgentDesk, I had a simple question: **how do you let an AI agent send emails on your behalf without giving it the keys to your entire Google account?**

The traditional approach is terrifying. You store OAuth tokens in your database, hand them to the agent, and hope nothing goes wrong. One compromised agent, one leaked token, and suddenly an attacker has full access to your user's Gmail, Calendar, and Drive.

**Auth0 Token Vault solves this elegantly.** Instead of the agent holding tokens, Token Vault acts as a secure intermediary. When my agent needs to create a calendar event, it requests a scoped token from Token Vault — and gets back a time-limited credential that can *only* create calendar events. Nothing else. The agent never sees the refresh token, never has persistent access, and the credential expires the moment the API call completes.

The real magic is **step-up authentication with CIBA**. In AgentDesk, reading your calendar is auto-approved — low risk. But sending an email? That triggers a backchannel authentication request. The user gets a real-time approval prompt, decides yes or no, and only then does Token Vault issue the token. It's human-in-the-loop security without breaking the agent's workflow.

Building the audit log was eye-opening. Every single token request, every scope negotiation, every approval — all logged. For enterprise users, this is gold. You can answer "which agent accessed what data, when, and why?" instantly.

The biggest technical hurdle was designing the permission policy engine. I wanted a system where admins could define per-scope rules (auto-approve, require step-up, always deny) and have Token Vault enforce them automatically. The result is a clean UI where you toggle security levels per action, and Token Vault handles the complexity.

**My takeaway:** AI agents are inevitable. They'll manage our calendars, write our emails, deploy our code. But without proper token security, we're building on quicksand. Token Vault is the foundation that makes agentic AI trustworthy. It's not just a nice-to-have — it's the difference between "cool demo" and "production-ready."

*AgentDesk is open source. Try it, break it, and let me know what you'd build with Token Vault.*

---

## License

MIT

## Acknowledgments

Built for the [Authorized to Act: Auth0 for AI Agents](https://authorizedtoact.devpost.com/) hackathon.
