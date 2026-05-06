import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()
  const { data: { user }, error } = await supabase.auth.getUser()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  if (!user) return new Response(JSON.stringify({ user: null }), { status: 200 })

  // Optionally fetch profile
  const { data: profile } = await supabase.from('profiles').select('id,name,email').eq('id', user.id).single()

  return new Response(JSON.stringify({ user, profile }), { status: 200 })
}
