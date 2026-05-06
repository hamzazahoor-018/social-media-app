import { createClient } from '@/lib/supabase/server'

export async function GET(request, { params }) {
  try {
    const { id } = await params
    if (!id) {
      console.error('Comments GET: missing post id in params', params)
      return new Response(JSON.stringify({ error: 'Missing post id' }), { status: 400 })
    }
    const supabase = await createClient()

    console.log('Comments GET: fetching comments for post id=', id)
    const { data: comments, error } = await supabase
      .from('comments')
      .select('*')
      .eq('post_id', id)
      .is('parent_id', null)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Supabase error fetching comments:', error)
      return new Response(JSON.stringify({ error: error.message, details: error }), { status: 500 })
    }

    console.log(`Comments GET: found ${Array.isArray(comments) ? comments.length : 0} comments for post ${id}`)
    return new Response(JSON.stringify({ comments }), { status: 200 })
  } catch (err) {
    console.error('Unexpected error in comments GET:', err)
    return new Response(JSON.stringify({ error: err?.message || String(err), stack: err?.stack }), { status: 500 })
  }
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

  const authorname = profile?.name || null

  const insertObj = {
    post_id: id,
    user_id: user.id,
    authorname,
    content,
  }

  if (parent_id) insertObj.parent_id = parent_id

  const { data, error } = await supabase.from('comments').insert([insertObj]).select().single()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 500 })

  return new Response(JSON.stringify({ comment: data }), { status: 201 })
}
