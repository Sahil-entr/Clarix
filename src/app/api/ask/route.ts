import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { question } = await req.json()
  if (!question?.trim()) return NextResponse.json({ error: 'No question' }, { status: 400 })

  const [{ data: meetings }, { data: actions }, { data: decisions }] = await Promise.all([
    supabase.from('meetings').select('id, title, date, summary').eq('user_id', user.id).eq('status', 'ready').order('date', { ascending: false }).limit(15),
    supabase.from('action_items').select('title, assignee, completed, meetings(title)').eq('user_id', user.id).limit(50),
    supabase.from('decisions').select('content, meetings(title, date)').eq('user_id', user.id).limit(50),
  ])

  const context = `
MEETINGS:
${(meetings || []).map(m => `- "${m.title}" (${new Date(m.date).toLocaleDateString()}): ${m.summary || 'No summary'}`).join('\n')}

ACTION ITEMS:
${(actions || []).map((a: any) => `- ${a.title}${a.assignee ? ` → ${a.assignee}` : ''} [${a.completed ? 'DONE' : 'PENDING'}] from "${a.meetings?.title}"`).join('\n')}

DECISIONS:
${(decisions || []).map((d: any) => `- ${d.content} — in "${d.meetings?.title}"`).join('\n')}
`.trim()

  const chat = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: `You are a helpful assistant with access to a user's meeting history. Answer questions accurately based ONLY on the provided context. Be concise and mention meeting names and dates when relevant. If information isn't in the context, say so.` },
      { role: 'user', content: `Context:\n${context}\n\nQuestion: ${question}` },
    ],
  })

  const answer = chat.choices[0].message.content || 'I could not find an answer.'
  const sources = (meetings || [])
    .filter(m => answer.toLowerCase().includes(m.title.toLowerCase().slice(0, 15)))
    .slice(0, 3)
    .map(m => ({ title: m.title, date: m.date }))

  return NextResponse.json({ answer, sources })
}