import { NextRequest, NextResponse } from 'next/server'
import { pool } from '@/lib/pg'
import { setSessionCookie } from '@/lib/session'

export async function GET(req: NextRequest) {
  const site = (process.env.NEXT_PUBLIC_SITE_URL || 'https://booklu.in').replace(/\/$/, '')
  const fail = (m: string) =>
    NextResponse.redirect(`${site}/login?error=${encodeURIComponent(m)}`)

  const code = req.nextUrl.searchParams.get('code')
  const state = req.nextUrl.searchParams.get('state')
  if (!code || !state || state !== req.cookies.get('g_state')?.value) {
    return fail('Google sign-in failed. Please try again.')
  }

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID || '',
      client_secret: process.env.GOOGLE_CLIENT_SECRET || '',
      redirect_uri: `${site}/auth/google/callback`,
      grant_type: 'authorization_code',
    }),
  })
  if (!tokenRes.ok) return fail('Google sign-in failed. Please try again.')
  const { access_token } = await tokenRes.json()

  const infoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${access_token}` },
  })
  const info = await infoRes.json()
  if (!info?.email || !info.email_verified) return fail('Your Google email is not verified.')

  const email = String(info.email).toLowerCase()
  const meta = { full_name: info.name, avatar_url: info.picture, email }

  // Existing accounts (including ones migrated from the old system) are matched by email.
  let { rows } = await pool.query(
    'update auth.users set last_sign_in_at = now() where lower(email) = $1 returning id, email',
    [email]
  )
  if (!rows[0]) {
    ;({ rows } = await pool.query(
      `insert into auth.users (email, email_confirmed_at, raw_user_meta_data, last_sign_in_at)
       values ($1, now(), $2, now()) returning id, email`,
      [email, JSON.stringify(meta)]
    ))
  }

  await setSessionCookie(rows[0])
  const res = NextResponse.redirect(`${site}/`)
  res.cookies.delete('g_state')
  return res
}
