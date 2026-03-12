'use client'
import { useEffect, useState, use } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Meeting = {
  id: string; title: string; date: string
  summary: string | null; transcript: string | null
  status: string; duration_minutes: number | null
}
type ActionItem = {
  id: string; title: string
  assignee: string | null; due_date: string | null; completed: boolean
}
type Decision    = { id: string; content: string }
type Participant = { id: string; name: string; role: string | null; initials: string }
type Topic       = { id: string; name: string }

const AVATAR_COLORS = ['#6366f1','#8b5cf6','#a855f7','#ec4899','#f59e0b','#22c55e','#06b6d4']

export default function MeetingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params)

  const [meeting,      setMeeting]      = useState<Meeting | null>(null)
  const [actions,      setActions]      = useState<ActionItem[]>([])
  const [decisions,    setDecisions]    = useState<Decision[]>([])
  const [participants, setParticipants] = useState<Participant[]>([])
  const [topics,       setTopics]       = useState<Topic[]>([])
  const [tab, setTab] = useState<'summary' | 'transcript' | 'actions' | 'decisions'>('summary')
  const supabase = createClient()
  const router   = useRouter()

  useEffect(() => {
    const load = async () => {
      const [{ data: m }, { data: a }, { data: d }, { data: p }, { data: t }] = await Promise.all([
        supabase.from('meetings').select('*').eq('id', id).single(),
        supabase.from('action_items').select('*').eq('meeting_id', id).order('created_at'),
        supabase.from('decisions').select('*').eq('meeting_id', id).order('created_at'),
        supabase.from('participants').select('*').eq('meeting_id', id),
        supabase.from('topics').select('*').eq('meeting_id', id),
      ])
      setMeeting(m)
      setActions(a || [])
      setDecisions(d || [])
      setParticipants(p || [])
      setTopics(t || [])
    }
    load()
  }, [id])

  const toggleAction = async (id: string, completed: boolean) => {
    await supabase.from('action_items').update({ completed: !completed }).eq('id', id)
    setActions(prev => prev.map(a => a.id === id ? { ...a, completed: !completed } : a))
  }

  if (!meeting) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', color: '#4b5563' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 40, marginBottom: 16, animation: 'dataPulse 1.5s ease-in-out infinite' }}>🧠</div>
        <p>Loading meeting...</p>
      </div>
    </div>
  )

  const TABS = [
    { key: 'summary',    label: '📋 Summary'                        },
    { key: 'actions',    label: `✅ Actions (${actions.length})`    },
    { key: 'decisions',  label: `🎯 Decisions (${decisions.length})` },
    { key: 'transcript', label: '📝 Transcript'                     },
  ] as const

  return (
    <div style={{ padding: '32px 40px', minHeight: '100vh', animation: 'pageEnter 0.45s var(--ease-out-expo) both' }}>

      {/* Back */}
      <button onClick={() => router.push('/dashboard')}
        style={{ color: '#6b7280', fontSize: 14, marginBottom: 24, display: 'flex', alignItems: 'center', gap: 6, transition: 'color 0.15s' }}
        onMouseEnter={e => (e.currentTarget.style.color = '#6366f1')}
        onMouseLeave={e => (e.currentTarget.style.color = '#6b7280')}
      >
        ← Back to meetings
      </button>

      {/* Header */}
      <div style={{ marginBottom: 24, animation: 'easeSlideIn 0.4s var(--ease-out-expo) 0.1s both' }}>
        <h1 style={{ fontFamily: "'DM Serif Display', serif", fontSize: 28, fontWeight: 400, color: '#111827', marginBottom: 12 }}>
          {meeting.title}
        </h1>
        <div style={{ display: 'flex', gap: 16, color: '#6b7280', fontSize: 13, flexWrap: 'wrap' }}>
          <span>📅 {new Date(meeting.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</span>
          {meeting.duration_minutes && <span>⏱ {meeting.duration_minutes} min</span>}
          <span>✅ {actions.length} action items</span>
          <span>🎯 {decisions.length} decisions</span>
        </div>
      </div>

      {/* Participants */}
      {participants.length > 0 && (
        <div style={{
          background: '#ffffff',
          border: '1px solid rgba(0,0,0,0.08)',
          borderRadius: 16, padding: '16px 20px',
          marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap',
          animation: 'easeSlideIn 0.4s var(--ease-out-expo) 0.15s both',
        }}>
          <span style={{ color: '#6b7280', fontSize: 13, fontWeight: 500 }}>👥 Participants</span>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {participants.map((p, i) => (
              <div key={p.id} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                animation: `listStaggerReveal 0.4s var(--ease-out-expo) ${i * 0.06}s both`,
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: `${AVATAR_COLORS[i % AVATAR_COLORS.length]}25`,
                  border: `1px solid ${AVATAR_COLORS[i % AVATAR_COLORS.length]}50`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 11, fontWeight: 700,
                  color: AVATAR_COLORS[i % AVATAR_COLORS.length],
                }}>
                  {p.initials}
                </div>
                <div>
                  <div style={{ color: '#374151', fontSize: 13, fontWeight: 500 }}>{p.name}</div>
                  {p.role && <div style={{ color: '#4b5563', fontSize: 11 }}>{p.role}</div>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Topics */}
      {topics.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 24, animation: 'easeSlideIn 0.4s var(--ease-out-expo) 0.2s both' }}>
          <span style={{ color: '#6b7280', fontSize: 13, fontWeight: 500, alignSelf: 'center' }}>🏷️ Topics:</span>
          {topics.map((t, i) => (
            <span key={t.id} style={{
              padding: '4px 12px', borderRadius: 100, fontSize: 12, fontWeight: 500,
              background: `${AVATAR_COLORS[i % AVATAR_COLORS.length]}15`,
              border: `1px solid ${AVATAR_COLORS[i % AVATAR_COLORS.length]}30`,
              color: AVATAR_COLORS[i % AVATAR_COLORS.length],
              animation: `listStaggerReveal 0.4s var(--ease-out-expo) ${i * 0.05}s both`,
            }}>
              {t.name}
            </span>
          ))}
        </div>
      )}

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: '#f3f4f6', borderRadius: 12, padding: 4, marginBottom: 28, width: 'fit-content', animation: 'easeSlideIn 0.4s var(--ease-out-expo) 0.25s both' }}>
        {TABS.map(t => (
          <button key={t.key} onClick={() => setTab(t.key)} style={{
            padding: '8px 18px', borderRadius: 9,
            background: tab === t.key ? 'rgba(99,102,241,0.15)' : 'transparent',
            border: tab === t.key ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
            color: tab === t.key ? '#6366f1' : '#6b7280',
            fontSize: 13, fontWeight: 500, transition: 'all 0.15s',
          }}>{t.label}</button>
        ))}
      </div>

      {/* Tab content */}
      <div style={{ maxWidth: 760, animation: 'contentReveal 0.4s var(--ease-out-expo) 0.3s both' }}>

        {tab === 'summary' && (
          <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 16, padding: 28 }}>
            <h3 style={{ color: '#6b7280', fontSize: 11, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 14 }}>
              Executive Summary
            </h3>
            <p style={{ color: '#374151', fontSize: 15, lineHeight: 1.8 }}>
              {meeting.summary || 'Summary not yet available.'}
            </p>
          </div>
        )}

        {tab === 'actions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {actions.length === 0
              ? <p style={{ color: '#4b5563' }}>No action items extracted.</p>
              : actions.map((a, i) => (
                <div key={a.id} onClick={() => toggleAction(a.id, a.completed)} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 14,
                  background: '#ffffff',
                  border: '1px solid rgba(0,0,0,0.08)',
                  borderRadius: 12, padding: '16px 20px',
                  cursor: 'pointer', opacity: a.completed ? 0.5 : 1,
                  transition: 'all 0.2s',
                  animation: `cardStaggerIn 0.4s var(--ease-out-expo) ${i * 0.06}s both`,
                }}>
                  <div style={{
                    width: 20, height: 20, borderRadius: 6, flexShrink: 0, marginTop: 1,
                    background: a.completed ? '#22c55e' : '#f3f4f6',
                    border: `1px solid ${a.completed ? '#22c55e' : 'rgba(0,0,0,0.15)'}`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 11, color: '#fff', transition: 'all 0.2s',
                  }}>{a.completed ? '✓' : ''}</div>
                  <div>
                    <p style={{ color: '#111827', fontSize: 14, fontWeight: 500, textDecoration: a.completed ? 'line-through' : 'none', marginBottom: 4 }}>
                      {a.title}
                    </p>
                    <div style={{ display: 'flex', gap: 12, fontSize: 12, color: '#6b7280' }}>
                      {a.assignee && (
                        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <div style={{
                            width: 18, height: 18, borderRadius: '50%',
                            background: 'rgba(99,102,241,0.2)',
                            border: '1px solid rgba(99,102,241,0.3)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 9, fontWeight: 700, color: '#a78bfa',
                          }}>
                            {a.assignee.charAt(0).toUpperCase()}
                          </div>
                          {a.assignee}
                        </span>
                      )}
                      {a.due_date && <span>📅 Due {new Date(a.due_date).toLocaleDateString()}</span>}
                    </div>
                  </div>
                </div>
              ))
            }
          </div>
        )}

        {tab === 'decisions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {decisions.length === 0
              ? <p style={{ color: '#4b5563' }}>No decisions extracted.</p>
              : decisions.map((d, i) => (
                <div key={d.id} style={{
                  display: 'flex', alignItems: 'flex-start', gap: 14,
                  background: 'rgba(99,102,241,0.05)',
                  border: '1px solid rgba(99,102,241,0.15)',
                  borderRadius: 12, padding: '16px 20px',
                  animation: `cardStaggerIn 0.4s var(--ease-out-expo) ${i * 0.06}s both`,
                }}>
                  <span style={{ color: '#6366f1', fontWeight: 700, fontSize: 14, flexShrink: 0 }}>#{i + 1}</span>
                  <p style={{ color: '#374151', fontSize: 14, lineHeight: 1.6 }}>{d.content}</p>
                </div>
              ))
            }
          </div>
        )}

        {tab === 'transcript' && (
          <div style={{ background: '#ffffff', border: '1px solid rgba(0,0,0,0.08)', borderRadius: 16, padding: 28 }}>
            <p style={{ color: '#6b7280', fontSize: 14, lineHeight: 1.9, whiteSpace: 'pre-wrap' }}>
              {meeting.transcript || 'Transcript not yet available.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}