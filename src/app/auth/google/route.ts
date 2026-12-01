import { randomBytes } from 'crypto'
import { NextResponse } from 'next/server'

export async function GET() {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://booklu.in').replace(/\/$/, '')
  const state = randomBytes(16).toString('hex')
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', process.env.GOOGLE_CLIENT_ID || '')
  url.searchParams.set('redirect_uri', `${site}/auth/google/callback`)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', 'openid email profile')
  url.searchParams.set('state', state)
  url.searchParams.set('prompt', 'select_account')
  const res = NextResponse.redirect(url)
  res.cookies.set('g_state', state, { httpOnly: true, secure: site.startsWith('https'), sameSite: 'lax', path: '/', maxAge: 600 })
  return res
}
