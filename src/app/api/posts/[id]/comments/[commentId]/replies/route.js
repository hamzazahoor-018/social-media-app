import { createClient } from '@/lib/supabase/server'

export async function GET(request, { params }) {
  const { id, commentId } = await params
  const supabase = await createClient()

  const { data: replies, error } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', id)
    .eq('parent_id', commentId)
    .order('created_at', { ascending: true })

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ replies }), { status: 200 })
}

export async function POST(request, { params }) {
  const { id, commentId } = await params
  const supabase = await createClient()

  const body = await request.json()
  const { content } = body

  const { data: userData } = await supabase.auth.getUser()
  const user = userData?.user
  if (!user) return new Response(JSON.stringify({ error: 'Not authenticated' }), { status: 401 })

  // Fetch profile name
  const { data: profile } = await supabase
    .from('profiles')
    .select('name')
    .eq('id', user.id)
    .single()

  const authorname = profile?.name || null

  const { data, error } = await supabase.from('comments').insert([
    {
      post_id: id,
      user_id: user.id,
      authorname,
      content,
      parent_id: commentId,
    },
  ]).select().single()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ reply: data }), { status: 201 })
}
