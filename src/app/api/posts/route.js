import { createClient } from '@/lib/supabase/server'

export async function GET() {
  const supabase = await createClient()

  const { data: posts, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ posts }), { status: 200 })
}

export async function POST(request) {
  const supabase = await createClient()

  const body = await request.json()
  const { title, content } = body

  const { data: userData } = await supabase.auth.getUser()
  const user = userData?.user
  if (!user) return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401 })

  // Fetch profile name
  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .single()

  const author_name = profile?.name || null

  const { data, error } = await supabase.from('posts').insert([
    {
      user_id: user.id,
      author_name,
      title,
      content,
    },
  ]).select().single()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ post: data }), { status: 201 })
}
