import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  // Verify this is called by Vercel cron
  const authHeader = req.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email not configured' }, { status: 500 })
  }

  const { Resend } = await import('resend')
  const resend   = new Resend(process.env.RESEND_API_KEY)
  const supabase = await createClient()

  // Get current UTC hour
  const nowUTC  = new Date()
  const utcHour = nowUTC.getUTCHours()
  const utcMin  = nowUTC.getUTCMinutes()

  // Get all users with reminders enabled
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, email, reminder_time, reminder_enabled, reminder_timezone')
    .eq('reminder_enabled', true)

  if (!profiles || profiles.length === 0) {
    return NextResponse.json({ message: 'No users with reminders enabled' })
  }

  let emailsSent = 0

  for (const profile of profiles) {
    try {
      // Check if it's the right time for this user
      const [hours, minutes] = (profile.reminder_time || '09:00').split(':').map(Number)

      // Convert user's local time to UTC for comparison
      const userDate = new Date()
      const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: profile.reminder_timezone || 'Asia/Kolkata',
        hour: 'numeric', minute: 'numeric', hour12: false,
      })
      const parts  = formatter.formatToParts(userDate)
      const userHour = parseInt(parts.find(p => p.type === 'hour')?.value || '0')
      const userMin  = parseInt(parts.find(p => p.type === 'minute')?.value || '0')

      // Only send if within 30 min window of scheduled time
      const scheduledMinutes = hours * 60 + minutes
      const currentMinutes   = userHour * 60 + userMin
      const diff = Math.abs(scheduledMinutes - currentMinutes)

      if (diff > 30) continue

      // Get pending action items
      const { data: items } = await supabase
        .from('action_items')
        .select('*, meetings(title)')
        .eq('user_id', profile.id)
        .eq('completed', false)
        .order('due_date', { ascending: true })

      if (!items || items.length === 0) continue

      const now     = new Date()
      const in3days = new Date()
      in3days.setDate(now.getDate() + 3)

      const overdue  = items.filter((a: any) => a.due_date && new Date(a.due_date) < now)
      const dueToday = items.filter((a: any) => a.due_date && new Date(a.due_date).toDateString() === now.toDateString())
      const upcoming = items.filter((a: any) => {
        if (!a.due_date) return false
        const due = new Date(a.due_date)
        return due > now && due <= in3days
      })
      const noDate = items.filter((a: any) => !a.due_date)

      const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, sans-serif; background: #f9fafb; margin: 0; padding: 40px 20px; }
    .container { max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px; border-radius: 16px 16px 0 0; text-align: center; }
    .header h1 { color: white; font-size: 22px; margin: 0 0 6px; }
    .header p  { color: rgba(255,255,255,0.8); font-size: 14px; margin: 0; }
    .body { background: white; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
    .overdue-title  { color: #ef4444; }
    .today-title    { color: #f59e0b; }
    .upcoming-title { color: #6366f1; }
    .nodate-title   { color: #6b7280; }
    .item { padding: 12px 16px; border-radius: 8px; margin-bottom: 8px; }
    .overdue-item  { background: #fef2f2; border: 1px solid #fecaca; }
    .today-item    { background: #fffbeb; border: 1px solid #fde68a; }
    .upcoming-item { background: #eef2ff; border: 1px solid #c7d2fe; }
    .nodate-item   { background: #f9fafb; border: 1px solid #e5e7eb; }
    .item-title { font-size: 14px; font-weight: 500; color: #111827; margin-bottom: 4px; }
    .item-meta  { font-size: 12px; color: #6b7280; }
    .cta { text-align: center; margin-top: 28px; }
    .cta a { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500; }
    .footer { text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🧠 Clarix</h1>
      <p>Your daily action item digest · ${nowUTC.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
    </div>
    <div class="body">
      <p style="color:#374151;font-size:15px;margin-bottom:24px;">
        Good morning! Here's your daily digest — you have 
        <strong>${items.length} pending action items</strong> across your meetings.
      </p>

      ${overdue.length > 0 ? `
      <div class="section">
        <div class="section-title overdue-title">🚨 Overdue (${overdue.length})</div>
        ${overdue.map((a: any) => `
          <div class="item overdue-item">
            <div class="item-title">${a.title}</div>
            <div class="item-meta">
              ${a.assignee ? `👤 ${a.assignee} · ` : ''}
              📅 Was due ${new Date(a.due_date).toLocaleDateString()} · 
              From: ${a.meetings?.title || 'Unknown'}
            </div>
          </div>
        `).join('')}
      </div>` : ''}

      ${dueToday.length > 0 ? `
      <div class="section">
        <div class="section-title today-title">⏰ Due Today (${dueToday.length})</div>
        ${dueToday.map((a: any) => `
          <div class="item today-item">
            <div class="item-title">${a.title}</div>
            <div class="item-meta">
              ${a.assignee ? `👤 ${a.assignee} · ` : ''}
              From: ${a.meetings?.title || 'Unknown'}
            </div>
          </div>
        `).join('')}
      </div>` : ''}

      ${upcoming.length > 0 ? `
      <div class="section">
        <div class="section-title upcoming-title">📅 Due Soon (${upcoming.length})</div>
        ${upcoming.map((a: any) => `
          <div class="item upcoming-item">
            <div class="item-title">${a.title}</div>
            <div class="item-meta">
              ${a.assignee ? `👤 ${a.assignee} · ` : ''}
              📅 Due ${new Date(a.due_date).toLocaleDateString()} · 
              From: ${a.meetings?.title || 'Unknown'}
            </div>
          </div>
        `).join('')}
      </div>` : ''}

      ${noDate.length > 0 ? `
      <div class="section">
        <div class="section-title nodate-title">📋 No Due Date (${noDate.length})</div>
        ${noDate.map((a: any) => `
          <div class="item nodate-item">
            <div class="item-title">${a.title}</div>
            <div class="item-meta">
              ${a.assignee ? `👤 ${a.assignee} · ` : ''}
              From: ${a.meetings?.title || 'Unknown'}
            </div>
          </div>
        `).join('')}
      </div>` : ''}

      <div class="cta">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/action-items">View & Complete Tasks →</a>
      </div>
    </div>
    <div class="footer">
      🧠 Clarix · Meeting Intelligence<br>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}/settings" style="color:#6366f1;text-decoration:none;">
        Change reminder time or unsubscribe
      </a>
    </div>
  </div>
</body>
</html>`

      await resend.emails.send({
        from:    'Clarix <onboarding@resend.dev>',
        to:      profile.email,
        subject: `🧠 Daily digest — ${items.length} pending tasks · ${nowUTC.toLocaleDateString('en-US', { weekday: 'long' })}`,
        html,
      })

      emailsSent++
    } catch (err) {
      console.error(`Failed for user ${profile.id}:`, err)
    }
  }

  return NextResponse.json({ success: true, emailsSent })
}