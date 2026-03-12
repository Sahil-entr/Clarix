import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const query = req.nextUrl.searchParams.get('q')
  if (!query?.trim()) return NextResponse.json({ results: [] })

  try {
    // Convert query to tsquery format
    const tsQuery = query.trim()
      .split(/\s+/)
      .filter(Boolean)
      .map(word => word + ':*')
      .join(' & ')

    const { data: results, error } = await supabase.rpc('search_meetings', {
      search_query:   tsQuery,
      user_id_param:  user.id,
    })

    if (error) throw error

    // Also search action items and decisions
    const [{ data: actions }, { data: decisions }] = await Promise.all([
      supabase
        .from('action_items')
        .select('id, title, assignee, completed, meetings(id, title)')
        .eq('user_id', user.id)
        .ilike('title', `%${query}%`)
        .limit(5),
      supabase
        .from('decisions')
        .select('id, content, meetings(id, title)')
        .eq('user_id', user.id)
        .ilike('content', `%${query}%`)
        .limit(5),
    ])

    return NextResponse.json({
      meetings:  results  || [],
      actions:   actions  || [],
      decisions: decisions || [],
    })
  } catch (err) {
    console.error('Search error:', err)
    return NextResponse.json({ results: [] }, { status: 500 })
  }
}