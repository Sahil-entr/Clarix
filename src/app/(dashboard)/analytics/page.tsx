'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts'

type Meeting = {
  id: string; title: string; date: string; status: string
  action_items: { count: number }[]; decisions: { count: number }[]
}
type ActionItem = { id: string; assignee: string | null; completed: boolean; created_at: string }

export default function AnalyticsPage() {
  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [actions, setActions]   = useState<ActionItem[]>([])
  const [loading, setLoading]   = useState(true)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const [{ data: m }, { data: a }] = await Promise.all([
        supabase.from('meetings').select('*, action_items(count), decisions(count)').eq('user_id', user.id).order('date', { ascending: true }),
        supabase.from('action_items').select('*').eq('user_id', user.id),
      ])
      setMeetings(m || [])
      setActions(a || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center', height:'100vh', color:'#4b5563', fontFamily:"'DM Sans',sans-serif" }}>
      <div style={{ textAlign:'center' }}>
        <div style={{ fontSize:40, marginBottom:16, animation:'spin 2s linear infinite', display:'inline-block' }}>🧠</div>
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
        <p>Loading analytics…</p>
      </div>
    </div>
  )

  const meetingsByWeek = meetings.reduce((acc: Record<string,number>, m) => {
    const week = new Date(m.date).toLocaleDateString('en-US', { month:'short', day:'numeric' })
    acc[week] = (acc[week] || 0) + 1
    return acc
  }, {})
  const weeklyData = Object.entries(meetingsByWeek).slice(-8).map(([date, count]) => ({ date, count }))

  const actionData = meetings.slice(-6).map(m => ({
    name: m.title.slice(0, 18) + (m.title.length > 18 ? '…' : ''),
    actions: m.action_items?.[0]?.count || 0,
    decisions: m.decisions?.[0]?.count || 0,
  }))

  const totalActions     = actions.length
  const completedActions = actions.filter(a => a.completed).length
  const pendingActions   = totalActions - completedActions
  const completionRate   = totalActions > 0 ? Math.round((completedActions / totalActions) * 100) : 0
  const pieData = [
    { name:'Completed', value:completedActions, color:'#22c55e' },
    { name:'Pending',   value:pendingActions,   color:'#6366f1' },
  ]

  const assigneeCounts = actions.reduce((acc: Record<string,number>, a) => {
    if (a.assignee) acc[a.assignee] = (acc[a.assignee] || 0) + 1
    return acc
  }, {})
  const topAssignees = Object.entries(assigneeCounts).sort((a,b) => b[1]-a[1]).slice(0,5).map(([name, count]) => ({ name, count }))

  const totalMeetings        = meetings.length
  const totalDecisions       = meetings.reduce((a,m) => a+(m.decisions?.[0]?.count||0), 0)
  const avgActionsPerMeeting = totalMeetings > 0 ? Math.round(totalActions / totalMeetings) : 0
  const COLORS = ['#6366f1','#8b5cf6','#a855f7','#ec4899','#f59e0b']

  const tooltipStyle = {
    backgroundColor: '#0f0f1a',
    border: '1px solid rgba(99,102,241,0.3)',
    borderRadius: 10, color: '#e2e8f0', fontSize: 12,
  }

  return (
    <div style={{ padding:'36px 40px', minHeight:'100vh', color:'#e2e8f0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer{ 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        .ac:hover { border-color:rgba(99,102,241,0.3)!important; transform:translateY(-3px)!important; box-shadow:0 16px 48px rgba(99,102,241,0.14)!important; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom:32, animation:'fadeUp 0.5s ease both' }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800, color:'#fff', letterSpacing:'-1px', marginBottom:4 }}>
          Analytics
        </h1>
        <p style={{ color:'#4b5563', fontSize:14 }}>Your meeting intelligence at a glance</p>
      </div>

      {/* Top stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:28 }}>
        {[
          { icon:'🗂️', label:'Total Meetings',  value:totalMeetings,       color:'#6366f1' },
          { icon:'✅', label:'Action Items',     value:totalActions,         color:'#22c55e' },
          { icon:'🎯', label:'Decisions Made',   value:totalDecisions,       color:'#f59e0b' },
          { icon:'📈', label:'Completion Rate',  value:completionRate+'%',   color:'#a855f7' },
        ].map((s,i) => (
          <div key={s.label} className="ac" style={{
            background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)',
            borderRadius:18, padding:'22px 20px', transition:'all 0.25s',
            animation:'fadeUp 0.5s '+(i*0.08)+'s ease both',
            position:'relative', overflow:'hidden', cursor:'default',
          }}>
            <div style={{ position:'absolute', top:-20, right:-20, width:90, height:90, borderRadius:'50%', background:s.color+'12', pointerEvents:'none' }} />
            <div style={{ fontSize:28, marginBottom:14 }}>{s.icon}</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:34, fontWeight:800, color:s.color, marginBottom:4 }}>{s.value}</div>
            <div style={{ fontSize:12, color:'#4b5563', fontWeight:500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Row 1 charts */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:20 }}>

        {/* Meetings over time */}
        <div className="ac" style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:24, transition:'all 0.25s', animation:'fadeUp 0.5s 0.2s ease both' }}>
          <h3 style={{ color:'#fff', fontSize:14, fontWeight:600, marginBottom:20 }}>📅 Meetings Over Time</h3>
          {weeklyData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={weeklyData}>
                <defs>
                  <linearGradient id="cg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#6366f1" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}    />
                  </linearGradient>
                </defs>
                <XAxis dataKey="date" tick={{ fill:'#4b5563', fontSize:11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#4b5563', fontSize:11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ stroke:'rgba(99,102,241,0.2)' }} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2.5} fill="url(#cg)" name="Meetings" />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'#374151', fontSize:13 }}>No data yet</div>
          )}
        </div>

        {/* Action item completion */}
        <div className="ac" style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:24, transition:'all 0.25s', animation:'fadeUp 0.5s 0.28s ease both' }}>
          <h3 style={{ color:'#fff', fontSize:14, fontWeight:600, marginBottom:8 }}>✅ Action Item Completion</h3>
          <div style={{ display:'flex', alignItems:'center', gap:24 }}>
            <div style={{ flex:1 }}>
              {totalActions > 0 ? (
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                      {pieData.map((e,i) => <Cell key={i} fill={e.color} />)}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'#374151', fontSize:13 }}>No data yet</div>
              )}
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:12, flexShrink:0 }}>
              <div>
                <div style={{ fontFamily:"'Syne',sans-serif", fontSize:34, fontWeight:800, color:'#22c55e' }}>{completionRate}%</div>
                <div style={{ fontSize:12, color:'#4b5563' }}>Completion rate</div>
              </div>
              {pieData.map((d,i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:8 }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:d.color, flexShrink:0 }} />
                  <span style={{ color:'#6b7280', fontSize:12 }}>{d.name}: {d.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 2 charts */}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>

        {/* Actions vs Decisions */}
        <div className="ac" style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:24, transition:'all 0.25s', animation:'fadeUp 0.5s 0.36s ease both' }}>
          <h3 style={{ color:'#fff', fontSize:14, fontWeight:600, marginBottom:20 }}>📊 Actions vs Decisions per Meeting</h3>
          {actionData.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={actionData} barGap={4}>
                <XAxis dataKey="name" tick={{ fill:'#4b5563', fontSize:10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:'#4b5563', fontSize:11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill:'rgba(99,102,241,0.05)' }} />
                <Bar dataKey="actions"   fill="#6366f1" radius={[5,5,0,0]} name="Actions"   />
                <Bar dataKey="decisions" fill="#22c55e" radius={[5,5,0,0]} name="Decisions" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height:200, display:'flex', alignItems:'center', justifyContent:'center', color:'#374151', fontSize:13 }}>No data yet</div>
          )}
        </div>

        {/* Top assignees */}
        <div className="ac" style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:18, padding:24, transition:'all 0.25s', animation:'fadeUp 0.5s 0.44s ease both' }}>
          <h3 style={{ color:'#fff', fontSize:14, fontWeight:600, marginBottom:20 }}>👥 Most Assigned People</h3>
          {topAssignees.length > 0 ? (
            <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
              {topAssignees.map((a,i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:12 }}>
                  <div style={{
                    width:34, height:34, borderRadius:'50%', flexShrink:0,
                    background: COLORS[i%COLORS.length]+'20',
                    border: '1px solid '+COLORS[i%COLORS.length]+'40',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    fontSize:13, fontWeight:700, color:COLORS[i%COLORS.length],
                  }}>
                    {a.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex:1 }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
                      <span style={{ color:'#e2e8f0', fontSize:13, fontWeight:500 }}>{a.name}</span>
                      <span style={{ color:'#4b5563', fontSize:12 }}>{a.count} tasks</span>
                    </div>
                    <div style={{ height:4, background:'rgba(255,255,255,0.06)', borderRadius:2 }}>
                      <div style={{
                        height:'100%', borderRadius:2,
                        background: COLORS[i%COLORS.length],
                        width: (a.count/(topAssignees[0]?.count||1)*100)+'%',
                        transition:'width 0.6s ease',
                        boxShadow: '0 0 8px '+COLORS[i%COLORS.length]+'60',
                      }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ height:160, display:'flex', alignItems:'center', justifyContent:'center', color:'#374151', flexDirection:'column', gap:8 }}>
              <span style={{ fontSize:32 }}>👥</span>
              <p style={{ fontSize:13 }}>No assignees yet</p>
            </div>
          )}

          {/* Summary stats */}
          <div style={{ marginTop:20, paddingTop:16, borderTop:'1px solid rgba(255,255,255,0.06)', display:'flex', gap:20 }}>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", color:'#a78bfa', fontSize:20, fontWeight:800 }}>{avgActionsPerMeeting}</div>
              <div style={{ color:'#4b5563', fontSize:11 }}>Avg actions/meeting</div>
            </div>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", color:'#22c55e', fontSize:20, fontWeight:800 }}>{completedActions}</div>
              <div style={{ color:'#4b5563', fontSize:11 }}>Tasks completed</div>
            </div>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", color:'#f59e0b', fontSize:20, fontWeight:800 }}>{pendingActions}</div>
              <div style={{ color:'#4b5563', fontSize:11 }}>Tasks pending</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
