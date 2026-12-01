"use server"

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { clearSessionCookie } from '@/lib/session'

export async function logout() {
  await clearSessionCookie()
  revalidatePath('/', 'layout')
  redirect('/')
}
