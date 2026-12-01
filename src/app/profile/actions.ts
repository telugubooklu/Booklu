"use server"

import { revalidatePath } from 'next/cache'
import { createClient } from '@/utils/db/server'

function isValidPlatformUrl(value: string, allowedDomains: string[]) {
  if (!value) return true
  try {
    const url = new URL(value)
    const host = url.hostname.toLowerCase()
    return allowedDomains.some((domain) => host === domain || host.endsWith(`.${domain}`))
  } catch {
    return false
  }
}

export async function updateProfile(formData: FormData) {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return { error: 'Not authenticated' }
  }

  // Get current user profile to check dates
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (profileError || !profile) {
    return { error: 'Profile not found' }
  }

  const updates: any = {}
  const hasWebsiteColumn = Object.prototype.hasOwnProperty.call(profile, 'website_url')
  
  const newName = formData.get('display_name') as string
  const newUsername = formData.get('username') as string
  const newBio = formData.get('bio') as string
  const newAvatarUrl = formData.get('avatar_url') as string
  const newInstagram = formData.get('instagram_url') as string
  const newYoutube = formData.get('youtube_url') as string
  const newTwitter = formData.get('twitter_url') as string
  const newFacebook = formData.get('facebook_url') as string
  const newWebsite = formData.get('website_url') as string

  const now = new Date()

  if (!isValidPlatformUrl(newInstagram?.trim(), ['instagram.com'])) {
    return { error: 'Instagram link must be a valid Instagram URL.' }
  }
  if (!isValidPlatformUrl(newYoutube?.trim(), ['youtube.com', 'youtu.be'])) {
    return { error: 'YouTube link must be a valid YouTube URL.' }
  }
  if (!isValidPlatformUrl(newTwitter?.trim(), ['twitter.com', 'x.com'])) {
    return { error: 'Twitter/X link must be a valid Twitter or X URL.' }
  }
  if (!isValidPlatformUrl(newFacebook?.trim(), ['facebook.com', 'fb.com'])) {
    return { error: 'Facebook link must be a valid Facebook URL.' }
  }
  if (hasWebsiteColumn && newWebsite?.trim()) {
    try {
      const website = new URL(newWebsite.trim())
      if (!['http:', 'https:'].includes(website.protocol)) {
        return { error: 'Website link must be a valid URL.' }
      }
    } catch {
      return { error: 'Website link must be a valid URL.' }
    }
  }

  // 1. Check Name Limits (Once per 7 days)
  if (newName && newName !== profile.display_name) {
    if (profile.name_updated_at) {
      const lastUpdated = new Date(profile.name_updated_at)
      const daysDiff = (now.getTime() - lastUpdated.getTime()) / (1000 * 3600 * 24)
      if (daysDiff < 7) {
        return { error: `You can only change your name once every 7 days. Please wait ${Math.ceil(7 - daysDiff)} more days.` }
      }
    }
    updates.display_name = newName
    updates.name_updated_at = now.toISOString()
  }

  // 2. Check Username Limits (Once per 14 days and unique)
  if (newUsername && newUsername !== profile.username) {
    if (profile.username_updated_at) {
      const lastUpdated = new Date(profile.username_updated_at)
      const daysDiff = (now.getTime() - lastUpdated.getTime()) / (1000 * 3600 * 24)
      if (daysDiff < 14) {
        return { error: `You can only change your username once every 14 days. Please wait ${Math.ceil(14 - daysDiff)} more days.` }
      }
    }

    // Check if taken
    const { data: existing } = await supabase
      .from('users')
      .select('id')
      .eq('username', newUsername)
      .single()

    if (existing) {
      return { error: 'Username is already taken by someone else.' }
    }

    updates.username = newUsername
    updates.username_updated_at = now.toISOString()
  }

  if (newBio !== null && newBio !== profile.bio) {
    updates.bio = newBio
  }

  if (newAvatarUrl && newAvatarUrl !== profile.avatar_url) {
    updates.avatar_url = newAvatarUrl
  }

  if (newInstagram !== null && newInstagram !== profile.instagram_url) {
    updates.instagram_url = newInstagram?.trim()
  }

  if (newYoutube !== null && newYoutube !== profile.youtube_url) {
    updates.youtube_url = newYoutube?.trim()
  }

  if (newTwitter !== null && newTwitter !== profile.twitter_url) {
    updates.twitter_url = newTwitter?.trim()
  }

  if (newFacebook !== null && newFacebook !== profile.facebook_url) {
    updates.facebook_url = newFacebook?.trim()
  }

  if (hasWebsiteColumn && newWebsite !== null && newWebsite !== profile.website_url) {
    updates.website_url = newWebsite?.trim()
  }

  if (Object.keys(updates).length > 0) {
    const { error: updateError } = await supabase
      .from('users')
      .update(updates)
      .eq('id', user.id)

    if (updateError) {
      return { error: updateError.message }
    }
  }

  revalidatePath('/profile')
  return { success: true }
}
