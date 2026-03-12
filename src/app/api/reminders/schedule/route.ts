import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { time, enabled, timezone } = await req.json()

  await supabase.from('profiles').update({
    reminder_time:     time,
    reminder_enabled:  enabled,
    reminder_timezone: timezone,
  }).eq('id', user.id)

  return NextResponse.json({ success: true })
}

export async function GET(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('reminder_time, reminder_enabled, reminder_timezone')
    .eq('id', user.id)
    .single()

  return NextResponse.json(profile || { reminder_time: '09:00', reminder_enabled: false, reminder_timezone: 'Asia/Kolkata' })
}