'use client'
import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

type MeetingResult  = { id:string; title:string; date:string; summary:string|null; status:string; rank:number; headline:string }
type ActionResult   = { id:string; title:string; assignee:string|null; completed:boolean; meetings:{id:string;title:string} }
type DecisionResult = { id:string; content:string; meetings:{id:string;title:string} }

function SearchContent() {
  const [query, setQuery]     = useState('')
  const [results, setResults] = useState<{ meetings:MeetingResult[]; actions:ActionResult[]; decisions:DecisionResult[] }|null>(null)
  const [loading, setLoading] = useState(false)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const timerRef = useRef<NodeJS.Timeout|null>(null)
  const router   = useRouter()
  const params   = useSearchParams()

  useEffect(() => {
    inputRef.current?.focus()
    const q = params.get('q')
    if (q) { setQuery(q); doSearch(q) }
  }, [])

  const doSearch = async (q: string) => {
    if (!q.trim()) { setResults(null); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`)
      setResults(await res.json())
    } catch { setResults(null) }
    setLoading(false)
  }

  const handleInput = (val: string) => {
    setQuery(val)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => doSearch(val), 300)
  }

  const total = (results?.meetings.length||0)+(results?.actions.length||0)+(results?.decisions.length||0)

  return (
    <div style={{ padding:'36px 40px', minHeight:'100vh', color:'#e2e8f0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        .sr:hover { border-color:rgba(99,102,241,0.35)!important; background:rgba(99,102,241,0.06)!important; transform:translateY(-1px)!important; }
        .tip:hover { background:rgba(99,102,241,0.12)!important; border-color:rgba(99,102,241,0.3)!important; color:#a78bfa!important; }
        input::placeholder { color:#374151!important; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom:32, animation:'fadeUp 0.5s ease both' }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800, color:'#fff', letterSpacing:'-1px', marginBottom:4 }}>Search</h1>
        <p style={{ color:'#4b5563', fontSize:14 }}>Full text search across all meetings, transcripts, actions and decisions</p>
      </div>

      {/* Search input */}
      <div style={{ position:'relative', marginBottom:32, maxWidth:680, animation:'fadeUp 0.5s 0.08s ease both' }}>
        <div style={{
          display:'flex', alignItems:'center', gap:12,
          background: focused ? 'rgba(99,102,241,0.08)' : 'rgba(255,255,255,0.04)',
          border: '1px solid '+(focused ? 'rgba(99,102,241,0.45)' : 'rgba(255,255,255,0.08)'),
          borderRadius:16, padding:'14px 18px', transition:'all 0.2s',
          boxShadow: focused ? '0 0 0 3px rgba(99,102,241,0.1)' : 'none',
        }}>
          <span style={{ fontSize:18, flexShrink:0 }}>{loading?'⏳':'🔍'}</span>
          <input ref={inputRef} value={query} onChange={e=>handleInput(e.target.value)}
            onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
            placeholder='Search meetings, transcripts, decisions...'
            style={{ flex:1, background:'transparent', border:'none', color:'#fff', fontSize:16, fontFamily:"'DM Sans',sans-serif", outline:'none' }}
          />
          {query && (
            <button onClick={()=>{setQuery('');setResults(null)}} style={{ color:'#4b5563', fontSize:16, flexShrink:0, background:'none', border:'none', cursor:'pointer' }}>✕</button>
          )}
        </div>

        {!query && (
          <div style={{ marginTop:16, display:'flex', gap:8, flexWrap:'wrap' }}>
            {['budget','API integration','design review','action items','Q2 planning'].map(tip => (
              <button key={tip} className="tip" onClick={()=>{setQuery(tip);doSearch(tip)}} style={{
                padding:'6px 14px', borderRadius:100, fontSize:13, cursor:'pointer',
                background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)',
                color:'#6b7280', transition:'all 0.15s', fontFamily:"'DM Sans',sans-serif",
              }}>{tip}</button>
            ))}
          </div>
        )}
      </div>

      {/* Results */}
      {results && (
        <div style={{ maxWidth:680, animation:'fadeUp 0.4s ease both' }}>
          <p style={{ color:'#4b5563', fontSize:13, marginBottom:24 }}>
            {total===0 ? `No results for "${query}"` : `${total} result${total!==1?'s':''} for "${query}"`}
          </p>

          {total===0 && (
            <div style={{ textAlign:'center', marginTop:60 }}>
              <div style={{ fontSize:48, marginBottom:16 }}>🔍</div>
              <p style={{ color:'#6b7280', fontSize:15 }}>No matches found</p>
              <p style={{ color:'#374151', fontSize:13, marginTop:8 }}>Try different keywords or check your spelling</p>
            </div>
          )}

          {/* Meetings */}
          {results.meetings.length > 0 && (
            <div style={{ marginBottom:32 }}>
              <h3 style={{ color:'#374151', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:12 }}>
                📋 Meetings ({results.meetings.length})
              </h3>
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {results.meetings.map(m => (
                  <div key={m.id} className="sr" onClick={()=>router.push(`/meetings/${m.id}`)}
                    style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:14, padding:'16px 20px', cursor:'pointer', transition:'all 0.2s' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                      <h4 style={{ color:'#fff', fontSize:15, fontWeight:600 }}>{m.title}</h4>
                      <span style={{ color:'#4b5563', fontSize:12, flexShrink:0, marginLeft:12 }}>
                        {new Date(m.date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}
                      </span>
                    </div>
                    {m.headline && (
                      <div style={{ color:'#6b7280', fontSize:13, lineHeight:1.6 }}
                        dangerouslySetInnerHTML={{ __html: m.headline.replace(/<mark>/g,'<mark style="background:rgba(99,102,241,0.25);color:#a78bfa;padding:1px 4px;border-radius:3px;">') }} />
                    )}
                    <div style={{ marginTop:8 }}>
                      <span style={{ padding:'2px 10px', borderRadius:100, fontSize:11, background:m.status==='ready'?'rgba(34,197,94,0.1)':'rgba(251,191,36,0.1)', border:'1px solid '+(m.status==='ready'?'rgba(34,197,94,0.2)':'rgba(251,191,36,0.2)'), color:m.status==='ready'?'#22c55e':'#fbbf24' }}>
                        {m.status==='ready'?'Ready':'Processing'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          {results.actions.length > 0 && (
            <div style={{ marginBottom:32 }}>
              <h3 style={{ color:'#374151', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:12 }}>
                ✅ Action Items ({results.actions.length})
              </h3>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {results.actions.map(a => (
                  <div key={a.id} className="sr" onClick={()=>router.push(`/meetings/${a.meetings?.id}`)}
                    style={{ background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:14, padding:'14px 18px', cursor:'pointer', transition:'all 0.2s', opacity:a.completed?0.5:1, display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:18, height:18, borderRadius:5, flexShrink:0, background:a.completed?'#22c55e':'rgba(255,255,255,0.06)', border:'1px solid '+(a.completed?'#22c55e':'rgba(255,255,255,0.12)'), display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#fff' }}>
                      {a.completed?'✓':''}
                    </div>
                    <div style={{ flex:1 }}>
                      <p style={{ color:'#fff', fontSize:14, textDecoration:a.completed?'line-through':'none', marginBottom:3 }}>{a.title}</p>
                      <p style={{ color:'#374151', fontSize:12 }}>{a.assignee&&`👤 ${a.assignee} · `}from: {a.meetings?.title}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Decisions */}
          {results.decisions.length > 0 && (
            <div style={{ marginBottom:32 }}>
              <h3 style={{ color:'#374151', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:12 }}>
                🎯 Decisions ({results.decisions.length})
              </h3>
              <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                {results.decisions.map(d => (
                  <div key={d.id} className="sr" onClick={()=>router.push(`/meetings/${d.meetings?.id}`)}
                    style={{ background:'rgba(99,102,241,0.06)', border:'1px solid rgba(99,102,241,0.15)', borderRadius:14, padding:'14px 18px', cursor:'pointer', transition:'all 0.2s' }}>
                    <p style={{ color:'#e2e8f0', fontSize:14, lineHeight:1.6, marginBottom:6 }}>{d.content}</p>
                    <p style={{ color:'#374151', fontSize:12 }}>from: {d.meetings?.title}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return <Suspense><SearchContent /></Suspense>
}
