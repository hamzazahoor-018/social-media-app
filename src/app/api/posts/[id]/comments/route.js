import { createClient } from '@/lib/supabase/server'

export async function GET(request, { params }) {
  const { id } = params
  const supabase = await createClient()

  const { data: comments, error } = await supabase
    .from('comments')
    .select('*')
    .eq('post_id', id)
    .is('parent_id', null)
    .order('created_at', { ascending: true })

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ comments }), { status: 200 })
}

export async function POST(request, { params }) {
  const { id } = params
  const supabase = await createClient()

  const body = await request.json()
  const { content, parent_id } = body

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

  const insertObj = {
    post_id: id,
    user_id: user.id,
    author_name,
    content,
  }

  if (parent_id) insertObj.parent_id = parent_id

  const { data, error } = await supabase.from('comments').insert([insertObj]).select().single()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ comment: data }), { status: 201 })
}
