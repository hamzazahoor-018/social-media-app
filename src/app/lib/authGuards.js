import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export async function requireUser(redirectTo = '/login') {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect(redirectTo)
  }

  return user
}

export async function redirectIfAuthenticated(redirectTo = '/feed') {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    redirect(redirectTo)
  }
}