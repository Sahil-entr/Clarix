'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type ActionItem = {
  id: string; title: string; assignee: string | null
  due_date: string | null; completed: boolean
  meetings: { title: string }
}

export default function ActionItemsPage() {
  const [items, setItems]         = useState<ActionItem[]>([])
  const [filter, setFilter]       = useState<'all'|'pending'|'done'>('pending')
  const [sending, setSending]     = useState(false)
  const [emailSent, setEmailSent] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('action_items').select('*, meetings(title)').eq('user_id', user.id).order('created_at', { ascending: false })
      setItems(data || [])
    }
    load()
  }, [])

  const toggle = async (id: string, completed: boolean) => {
    await supabase.from('action_items').update({ completed: !completed }).eq('id', id)
    setItems(prev => prev.map(a => a.id === id ? { ...a, completed: !completed } : a))
  }

  const sendReminder = async () => {
    setSending(true)
    const res = await fetch('/api/reminders', { method: 'POST' })
    const data = await res.json()
    setSending(false)
    if (data.success) setEmailSent(true)
    setTimeout(() => setEmailSent(false), 3000)
  }

  const filtered = items.filter(a =>
    filter === 'all' ? true : filter === 'pending' ? !a.completed : a.completed
  )
  const pendingCount   = items.filter(a => !a.completed).length
  const completedCount = items.filter(a => a.completed).length
  const overdueCount   = items.filter(a => !a.completed && a.due_date && new Date(a.due_date) < new Date()).length

  return (
    <div style={{ padding:'36px 40px', minHeight:'100vh', color:'#e2e8f0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        .ai:hover { border-color:rgba(99,102,241,0.35)!important; background:rgba(99,102,241,0.06)!important; transform:translateY(-1px)!important; }
        .ai-overdue:hover { border-color:rgba(239,68,68,0.4)!important; }
      `}</style>

      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:28, animation:'fadeUp 0.5s ease both' }}>
        <div>
          <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800, color:'#fff', letterSpacing:'-1px', marginBottom:4 }}>Action Items</h1>
          <p style={{ color:'#4b5563', fontSize:14 }}>
            {pendingCount} pending · {completedCount} completed
            {overdueCount > 0 && <span style={{ color:'#ef4444', marginLeft:8 }}>· {overdueCount} overdue!</span>}
          </p>
        </div>
        <button onClick={sendReminder} disabled={sending} style={{
          padding:'10px 18px', borderRadius:10, fontSize:13, fontWeight:500, cursor:'pointer',
          background: emailSent ? 'rgba(34,197,94,0.15)' : 'rgba(99,102,241,0.15)',
          border: '1px solid '+(emailSent ? 'rgba(34,197,94,0.3)' : 'rgba(99,102,241,0.3)'),
          color: emailSent ? '#22c55e' : '#a78bfa',
          opacity: sending ? 0.6 : 1, transition:'all 0.2s',
          fontFamily:"'DM Sans',sans-serif",
        }}>
          {emailSent ? '✅ Email sent!' : sending ? '📤 Sending...' : '🔔 Email Reminders'}
        </button>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:14, marginBottom:28, maxWidth:460, animation:'fadeUp 0.5s 0.08s ease both' }}>
        {[
          { label:'Pending',   value:pendingCount,   color:'#a78bfa' },
          { label:'Completed', value:completedCount, color:'#22c55e' },
          { label:'Overdue',   value:overdueCount,   color:overdueCount>0?'#ef4444':'#374151' },
        ].map(s => (
          <div key={s.label} style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:14, padding:'16px 18px', position:'relative', overflow:'hidden' }}>
            <div style={{ position:'absolute', top:-16, right:-16, width:60, height:60, borderRadius:'50%', background:s.color+'12', pointerEvents:'none' }} />
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:26, fontWeight:800, color:s.color }}>{s.value}</div>
            <div style={{ fontSize:11, color:'#4b5563', marginTop:2, fontWeight:500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Filter tabs */}
      <div style={{ display:'flex', gap:4, background:'rgba(255,255,255,0.04)', borderRadius:12, padding:4, width:'fit-content', marginBottom:24, animation:'fadeUp 0.5s 0.12s ease both' }}>
        {(['all','pending','done'] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)} style={{
            padding:'7px 18px', borderRadius:9, fontSize:13, fontWeight:500, cursor:'pointer',
            background: filter===f ? 'rgba(99,102,241,0.2)' : 'transparent',
            border: filter===f ? '1px solid rgba(99,102,241,0.35)' : '1px solid transparent',
            color: filter===f ? '#a78bfa' : '#6b7280',
            textTransform:'capitalize', transition:'all 0.15s',
            fontFamily:"'DM Sans',sans-serif",
          }}>{f}</button>
        ))}
      </div>

      {/* List */}
      <div style={{ display:'flex', flexDirection:'column', gap:10, maxWidth:720 }}>
        {filtered.map((a, idx) => {
          const overdue = !a.completed && a.due_date && new Date(a.due_date) < new Date()
          return (
            <div key={a.id} className={'ai'+(overdue?' ai-overdue':'')} onClick={() => toggle(a.id, a.completed)}
              style={{
                display:'flex', alignItems:'flex-start', gap:14,
                background: overdue ? 'rgba(239,68,68,0.05)' : 'rgba(255,255,255,0.025)',
                border: '1px solid '+(overdue ? 'rgba(239,68,68,0.2)' : 'rgba(255,255,255,0.06)'),
                borderRadius:14, padding:'16px 20px', cursor:'pointer',
                opacity: a.completed ? 0.45 : 1, transition:'all 0.2s',
                animation:'fadeUp 0.4s '+(idx*0.04)+'s ease both',
              }}
            >
              {/* Checkbox */}
              <div style={{
                width:22, height:22, borderRadius:7, flexShrink:0, marginTop:1,
                background: a.completed ? '#22c55e' : 'rgba(255,255,255,0.06)',
                border: '1px solid '+(a.completed ? '#22c55e' : 'rgba(255,255,255,0.15)'),
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:11, color:'#fff', boxShadow: a.completed ? '0 0 10px rgba(34,197,94,0.3)' : 'none',
                transition:'all 0.2s',
              }}>{a.completed ? '✓' : ''}</div>

              {/* Content */}
              <div style={{ flex:1 }}>
                <p style={{ color:'#fff', fontSize:14, fontWeight:500, textDecoration:a.completed?'line-through':'none', marginBottom:6, opacity:a.completed?0.6:1 }}>
                  {a.title}
                </p>
                <div style={{ display:'flex', gap:14, flexWrap:'wrap', fontSize:12, color:'#4b5563' }}>
                  {a.assignee && (
                    <span style={{ display:'flex', alignItems:'center', gap:5 }}>
                      <div style={{ width:16, height:16, borderRadius:'50%', background:'rgba(99,102,241,0.2)', border:'1px solid rgba(99,102,241,0.35)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:8, fontWeight:700, color:'#a78bfa' }}>
                        {a.assignee.charAt(0).toUpperCase()}
                      </div>
                      {a.assignee}
                    </span>
                  )}
                  {a.due_date && (
                    <span style={{ color:overdue?'#ef4444':'#6b7280' }}>
                      {overdue?'🚨':'📅'} {overdue?'Overdue · ':'Due '}{new Date(a.due_date).toLocaleDateString()}
                    </span>
                  )}
                  <span style={{ color:'#374151' }}>from: {(a.meetings as any)?.title || 'Unknown'}</span>
                </div>
              </div>
            </div>
          )
        })}

        {filtered.length === 0 && (
          <div style={{ textAlign:'center', color:'#4b5563', marginTop:60, animation:'fadeUp 0.5s ease both' }}>
            <div style={{ fontSize:48, marginBottom:16 }}>{filter==='pending'?'🎉':'📋'}</div>
            <p style={{ fontSize:15, color:'#6b7280' }}>
              {filter==='pending' ? 'No pending action items — great job!' : filter==='done' ? 'No completed items yet.' : 'No action items found.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
