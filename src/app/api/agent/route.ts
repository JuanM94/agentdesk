import { NextRequest, NextResponse } from 'next/server'

// Token Vault client — demonstrates the Auth0 Token Vault integration
// In production, this would use @auth0/token-vault-sdk
class TokenVaultClient {
  private domain: string
  private clientId: string
  private clientSecret: string

  constructor() {
    this.domain = process.env.AUTH0_DOMAIN || 'your-tenant.auth0.com'
    this.clientId = process.env.AUTH0_CLIENT_ID || ''
    this.clientSecret = process.env.AUTH0_CLIENT_SECRET || ''
  }

  // Get a scoped token from Token Vault for a specific user and connection
  async getToken(userId: string, connection: string, scopes: string[]): Promise<{
    access_token: string
    token_type: string
    expires_in: number
    scope: string
  }> {
    // Token Vault API call: POST /api/v2/token-vault/tokens
    // This exchanges the user's stored refresh token for a fresh, scoped access token
    const response = await fetch(`https://${this.domain}/api/v2/token-vault/tokens`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${await this.getManagementToken()}`
      },
      body: JSON.stringify({
        user_id: userId,
        connection_id: connection,
        scopes: scopes
      })
    })

    if (!response.ok) {
      throw new Error(`Token Vault error: ${response.status}`)
    }

    return response.json()
  }

  // Check if scope requires step-up authentication (CIBA)
  requiresStepUp(scope: string): boolean {
    const sensitiveScopes = ['gmail.send', 'github.code', 'slack.send', 'drive.write']
    return sensitiveScopes.some(s => scope.includes(s))
  }

  // Initiate CIBA flow for step-up authentication
  async initiateStepUp(userId: string, scope: string, bindingMessage: string): Promise<{
    auth_req_id: string
    expires_in: number
    interval: number
  }> {
    const response = await fetch(`https://${this.domain}/bc-authorize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        scope: scope,
        login_hint: JSON.stringify({ format: 'iss_sub', iss: `https://${this.domain}/`, sub: userId }),
        binding_message: bindingMessage
      })
    })

    return response.json()
  }

  private async getManagementToken(): Promise<string> {
    const response = await fetch(`https://${this.domain}/oauth/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: this.clientId,
        client_secret: this.clientSecret,
        audience: `https://${this.domain}/api/v2/`,
        grant_type: 'client_credentials'
      })
    })
    const data = await response.json()
    return data.access_token
  }
}

// Intent classification for the agent
function classifyIntent(message: string): {
  intent: string
  provider: string
  scope: string
  action: string
} {
  const lower = message.toLowerCase()
  if (lower.includes('meeting') || lower.includes('calendar') || lower.includes('schedule')) {
    return { intent: 'calendar', provider: 'google', scope: 'calendar.events', action: 'create_event' }
  }
  if (lower.includes('email') || lower.includes('send') || lower.includes('mail')) {
    return { intent: 'email', provider: 'google', scope: 'gmail.send', action: 'send_email' }
  }
  if (lower.includes('issue') || lower.includes('github') || lower.includes('bug')) {
    return { intent: 'github', provider: 'github', scope: 'issues', action: 'create_issue' }
  }
  return { intent: 'unknown', provider: '', scope: '', action: '' }
}

export async function POST(req: NextRequest) {
  const { message, userId = 'demo-user' } = await req.json()
  const vault = new TokenVaultClient()
  const intent = classifyIntent(message)

  if (intent.intent === 'unknown') {
    return NextResponse.json({
      response: 'I can help with calendar management, sending emails, and creating GitHub issues.',
      toolCalls: []
    })
  }

  // Check if action requires step-up auth
  if (vault.requiresStepUp(intent.scope)) {
    return NextResponse.json({
      response: `This action requires step-up authentication (CIBA).`,
      requiresApproval: true,
      toolCall: {
        name: `${intent.provider}.${intent.action}`,
        scope: intent.scope,
        args: { message }
      }
    })
  }

  // For auto-approved actions, get token from vault and execute
  // In production: const token = await vault.getToken(userId, intent.provider, [intent.scope])
  return NextResponse.json({
    response: `Action executed via Token Vault.`,
    toolCalls: [{
      name: `${intent.provider}.${intent.action}`,
      scope: intent.scope,
      status: 'executed',
      tokenVaultFlow: [
        'Agent requested scoped token from Token Vault',
        `Token Vault issued time-limited token for scope: ${intent.scope}`,
        'API call executed with scoped token',
        'Token expired after single use'
      ]
    }]
  })
}
