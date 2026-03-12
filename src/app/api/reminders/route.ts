import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email not configured' }, { status: 500 })
  }

  const { Resend } = await import('resend')
  const resend  = new Resend(process.env.RESEND_API_KEY)
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: items } = await supabase
    .from('action_items')
    .select('*, meetings(title)')
    .eq('user_id', user.id)
    .eq('completed', false)
    .not('due_date', 'is', null)
    .order('due_date', { ascending: true })

  if (!items || items.length === 0) {
    return NextResponse.json({ message: 'No pending action items' })
  }

  const now     = new Date()
  const in3days = new Date()
  in3days.setDate(now.getDate() + 3)

  const overdue  = items.filter(a => new Date(a.due_date) < now)
  const dueToday = items.filter(a => new Date(a.due_date).toDateString() === now.toDateString())
  const upcoming = items.filter(a => {
    const due = new Date(a.due_date)
    return due > now && due <= in3days
  })

  if (overdue.length === 0 && dueToday.length === 0 && upcoming.length === 0) {
    return NextResponse.json({ message: 'No urgent action items' })
  }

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
    .header p { color: rgba(255,255,255,0.8); font-size: 14px; margin: 0; }
    .body { background: white; padding: 32px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .section { margin-bottom: 24px; }
    .section-title { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
    .overdue-title  { color: #ef4444; }
    .today-title    { color: #f59e0b; }
    .upcoming-title { color: #6366f1; }
    .item { padding: 12px 16px; border-radius: 8px; margin-bottom: 8px; }
    .overdue-item  { background: #fef2f2; border: 1px solid #fecaca; }
    .today-item    { background: #fffbeb; border: 1px solid #fde68a; }
    .upcoming-item { background: #eef2ff; border: 1px solid #c7d2fe; }
    .item-title { font-size: 14px; font-weight: 500; color: #111827; margin-bottom: 4px; }
    .item-meta  { font-size: 12px; color: #6b7280; }
    .cta { text-align: center; margin-top: 28px; }
    .cta a { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 12px 32px; border-radius: 8px; text-decoration: none; font-size: 14px; font-weight: 500; }
    .footer { text-align: center; margin-top: 20px; color: #9ca3af; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🧠 Clarix</h1>
      <p>Your action item reminder</p>
    </div>
    <div class="body">
      <p style="color:#374151;font-size:15px;margin-bottom:24px;">
        Hey! You have <strong>${overdue.length + dueToday.length + upcoming.length} action items</strong> that need your attention.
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

      <div class="cta">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/action-items">View All Action Items →</a>
      </div>
    </div>
    <div class="footer">
      🧠 Clarix · Meeting Intelligence
    </div>
  </div>
</body>
</html>`

  const { error } = await resend.emails.send({
    from:    'Clarix <onboarding@resend.dev>',
    to:      'k3s7474@gmail.com',
    subject: `🧠 You have ${overdue.length + dueToday.length} urgent action items`,
    html,
  })

  if (error) {
    console.error('Email error:', error)
    return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
  }

  return NextResponse.json({ success: true, sent: overdue.length + dueToday.length + upcoming.length })
}