'use client'
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTranslations } from 'next-intl'

type Meeting = {
  id: string; title: string; date: string; status: string
  summary: string | null; duration_minutes: number | null
  action_items: { count: number }[]; decisions: { count: number }[]
  topics: { name: string }[]
}

const TAG_COLORS: Record<string,string> = {
  budget:'#f59e0b', design:'#ec4899', engineering:'#6366f1',
  marketing:'#22c55e', product:'#8b5cf6', sales:'#06b6d4',
  hr:'#f97316', strategy:'#a855f7', default:'#6b7280',
}

function getTagColor(tag: string) {
  const lower = tag.toLowerCase()
  for (const key of Object.keys(TAG_COLORS)) {
    if (lower.includes(key)) return TAG_COLORS[key]
  }
  return TAG_COLORS.default
}

export default function DashboardPage() {
  const t = useTranslations()
  const [meetings, setMeetings]     = useState<Meeting[]>([])
  const [loading, setLoading]       = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [search, setSearch]         = useState('')
  const [activeTag, setActiveTag]   = useState<string | null>(null)
  const supabase = createClient()
  const router   = useRouter()

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return router.push('/login')
      const { data } = await supabase
        .from('meetings')
        .select('*, action_items(count), decisions(count), topics(name)')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
      setMeetings(data || [])
      setLoading(false)
    }
    load()
    const ch = supabase.channel('meetings')
      .on('postgres_changes', { event:'UPDATE', schema:'public', table:'meetings' }, load)
      .subscribe()
    return () => { supabase.removeChannel(ch) }
  }, [])

  const allTags = Array.from(new Set(meetings.flatMap(m => (m.topics||[]).map(tp => tp.name)))).slice(0,12)
  const filtered = meetings.filter(m => {
    const ms = m.title.toLowerCase().includes(search.toLowerCase())
    const mt = !activeTag || (m.topics||[]).some(tp => tp.name === activeTag)
    return ms && mt
  })

  return (
    <div style={{ padding:'36px 40px', minHeight:'100vh', color:'#e2e8f0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp   { from{opacity:0;transform:translateY(16px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimmer  { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        @keyframes bounce   { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
        @keyframes spin     { to{transform:rotate(360deg)} }
        .mc:hover { border-color:rgba(99,102,241,0.4)!important; background:rgba(99,102,241,0.06)!important; transform:translateY(-2px)!important; box-shadow:0 12px 40px rgba(99,102,241,0.12)!important; }
        .sc:hover { border-color:rgba(99,102,241,0.3)!important; transform:translateY(-4px) scale(1.02)!important; box-shadow:0 16px 48px rgba(99,102,241,0.18)!important; }
        input::placeholder { color:#374151!important; }
        input:focus { outline:none!important; border-color:rgba(99,102,241,0.5)!important; box-shadow:0 0 0 3px rgba(99,102,241,0.1)!important; }
      `}</style>

      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:32, animation:'fadeUp 0.5s ease both' }}>
        <div>
          <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800, color:'#fff', letterSpacing:'-1px', marginBottom:4 }}>
            {t('dashboard.title')}
          </h1>
          <p style={{ color:'#4b5563', fontSize:14 }}>{meetings.length} {t('dashboard.totalMeetings').toLowerCase()}</p>
        </div>
        <button onClick={() => setShowUpload(true)} style={{
          padding:'12px 24px', background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
          borderRadius:12, color:'#fff', fontSize:14, fontWeight:600,
          boxShadow:'0 4px 24px rgba(99,102,241,0.4)', border:'none', cursor:'pointer',
          fontFamily:"'DM Sans',sans-serif", transition:'all 0.2s',
          display:'flex', alignItems:'center', gap:8,
        }}
        onMouseEnter={e => { const b = e.currentTarget as HTMLButtonElement; b.style.transform='translateY(-2px)'; b.style.boxShadow='0 8px 32px rgba(99,102,241,0.55)' }}
        onMouseLeave={e => { const b = e.currentTarget as HTMLButtonElement; b.style.transform='translateY(0)'; b.style.boxShadow='0 4px 24px rgba(99,102,241,0.4)' }}
        >
          <span style={{ fontSize:18, fontWeight:300 }}>+</span> {t('dashboard.newMeeting')}
        </button>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:32 }}>
        {[
          { icon:'🗂️', label:t('dashboard.totalMeetings'), value:meetings.length,                                                         color:'#6366f1' },
          { icon:'✅', label:t('dashboard.actionItems'),   value:meetings.reduce((a,m)=>a+(m.action_items?.[0]?.count||0),0),         color:'#8b5cf6' },
          { icon:'🎯', label:t('dashboard.decisions'),     value:meetings.reduce((a,m)=>a+(m.decisions?.[0]?.count||0),0),            color:'#06b6d4' },
          { icon:'🏷️', label:'Topics',                     value:allTags.length,                                                          color:'#a855f7' },
        ].map((s,i) => (
          <div key={s.label} className="sc" style={{
            background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)',
            borderRadius:18, padding:'22px 20px', transition:'all 0.25s',
            animation:'fadeUp 0.5s ' + (i*0.08) + 's ease both',
            position:'relative', overflow:'hidden', cursor:'default',
          }}>
            <div style={{ position:'absolute', top:-20, right:-20, width:90, height:90, borderRadius:'50%', background:s.color+'12', pointerEvents:'none' }} />
            <div style={{ fontSize:26, marginBottom:14 }}>{s.icon}</div>
            <div style={{ fontFamily:"'Syne',sans-serif", fontSize:34, fontWeight:800, color:'#fff', marginBottom:4 }}>{s.value}</div>
            <div style={{ fontSize:12, color:'#4b5563', fontWeight:500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Search + Tags */}
      <div style={{ marginBottom:28, animation:'fadeUp 0.5s 0.2s ease both' }}>
        <div style={{ position:'relative', display:'inline-block', marginBottom:16 }}>
          <span style={{ position:'absolute', left:14, top:'50%', transform:'translateY(-50%)', fontSize:15, pointerEvents:'none' }}>🔍</span>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('nav.search') + '...'}
            style={{ paddingLeft:42, paddingRight:16, paddingTop:11, paddingBottom:11, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, color:'#fff', fontSize:14, width:360, fontFamily:"'DM Sans',sans-serif", transition:'all 0.2s' }}
          />
        </div>
        {allTags.length > 0 && (
          <div style={{ display:'flex', gap:8, flexWrap:'wrap', alignItems:'center' }}>
            <span style={{ color:'#374151', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em' }}>Filter:</span>
            <button onClick={() => setActiveTag(null)} style={{
              padding:'5px 14px', borderRadius:100, fontSize:12, fontWeight:500, cursor:'pointer',
              background: !activeTag ? 'rgba(99,102,241,0.18)' : 'rgba(255,255,255,0.04)',
              border: '1px solid ' + (!activeTag ? 'rgba(99,102,241,0.4)' : 'rgba(255,255,255,0.08)'),
              color: !activeTag ? '#a78bfa' : '#6b7280', transition:'all 0.15s',
            }}>{t('common.viewAll')}</button>
            {allTags.map(tag => {
              const color = getTagColor(tag); const ia = activeTag === tag
              return (
                <button key={tag} onClick={() => setActiveTag(ia ? null : tag)} style={{
                  padding:'5px 14px', borderRadius:100, fontSize:12, fontWeight:500, cursor:'pointer',
                  background: ia ? color+'18' : 'rgba(255,255,255,0.04)',
                  border: '1px solid ' + (ia ? color+'45' : 'rgba(255,255,255,0.08)'),
                  color: ia ? color : '#6b7280', transition:'all 0.15s',
                }}>{'#'+tag}</button>
              )
            })}
          </div>
        )}
      </div>

      {/* List */}
      {loading ? <SkeletonList /> : filtered.length === 0 ? (
        <div style={{ textAlign:'center', marginTop:80, animation:'fadeUp 0.5s ease both' }}>
          <div style={{ fontSize:64, marginBottom:20 }}>🧠</div>
          <h3 style={{ fontFamily:"'Syne',sans-serif", color:'#fff', fontSize:20, fontWeight:800, marginBottom:8 }}>
            {activeTag ? 'No meetings tagged #'+activeTag : t('dashboard.noMeetings')}
          </h3>
          <p style={{ fontSize:14, color:'#4b5563', marginBottom:28 }}>
            {activeTag ? 'Try a different tag' : t('dashboard.subtitle')}
          </p>
          {!activeTag && (
            <button onClick={() => setShowUpload(true)} style={{ padding:'12px 28px', background:'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius:12, color:'#fff', fontSize:14, fontWeight:600, border:'none', cursor:'pointer', boxShadow:'0 4px 24px rgba(99,102,241,0.4)' }}>
              {'+ '+t('dashboard.newMeeting')}
            </button>
          )}
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {filtered.map((m, idx) => (
            <div key={m.id} className="mc" onClick={() => router.push('/meetings/'+m.id)}
              style={{
                background:'rgba(255,255,255,0.025)', border:'1px solid rgba(255,255,255,0.06)',
                borderRadius:16, padding:'18px 24px',
                display:'flex', alignItems:'center', gap:20,
                cursor:'pointer', transition:'all 0.2s',
                animation:'fadeUp 0.4s '+(idx*0.05)+'s ease both',
              }}
            >
              {/* Date */}
              <div style={{
                minWidth:54, height:54, borderRadius:14, flexShrink:0,
                background:'linear-gradient(135deg,rgba(99,102,241,0.18),rgba(139,92,246,0.12))',
                border:'1px solid rgba(99,102,241,0.25)',
                display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
              }}>
                <div style={{ fontFamily:"'Syne',sans-serif", color:'#a78bfa', fontSize:18, fontWeight:800, lineHeight:1 }}>{new Date(m.date).getDate()}</div>
                <div style={{ color:'#6366f1', fontSize:9, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.05em' }}>{new Date(m.date).toLocaleString('en-US',{month:'short'})}</div>
              </div>

              {/* Info */}
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
                  <h3 style={{ color:'#fff', fontSize:15, fontWeight:600, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>{m.title}</h3>
                  <span style={{
                    padding:'3px 10px', borderRadius:20, fontSize:11, fontWeight:600, flexShrink:0,
                    background: m.status==='processing' ? 'rgba(251,191,36,0.1)' : 'rgba(34,197,94,0.1)',
                    border: '1px solid '+(m.status==='processing' ? 'rgba(251,191,36,0.25)' : 'rgba(34,197,94,0.2)'),
                    color: m.status==='processing' ? '#fbbf24' : '#22c55e',
                  }}>{m.status==='processing' ? '⏳ Processing' : '✓ Ready'}</span>
                </div>
                {m.summary && <p style={{ color:'#4b5563', fontSize:13, lineHeight:1.5, marginBottom:8, overflow:'hidden', display:'-webkit-box', WebkitLineClamp:1, WebkitBoxOrient:'vertical' as any }}>{m.summary}</p>}
                {(m.topics||[]).length > 0 && (
                  <div style={{ display:'flex', gap:6, flexWrap:'wrap' }}>
                    {(m.topics||[]).slice(0,4).map((tp,i) => {
                      const c = getTagColor(tp.name)
                      return <span key={i} onClick={e => { e.stopPropagation(); setActiveTag(tp.name) }} style={{ padding:'2px 10px', borderRadius:100, fontSize:11, fontWeight:500, background:c+'15', border:'1px solid '+c+'30', color:c, cursor:'pointer' }}>{'#'+tp.name}</span>
                    })}
                  </div>
                )}
              </div>

              {/* Counts */}
              {m.status==='ready' && (
                <div style={{ display:'flex', gap:24, flexShrink:0 }}>
                  <div style={{ textAlign:'center' }}>
                    <div style={{ fontFamily:"'Syne',sans-serif", color:'#a78bfa', fontSize:20, fontWeight:800 }}>{m.action_items?.[0]?.count||0}</div>
                    <div style={{ color:'#374151', fontSize:11, fontWeight:500 }}>{t('dashboard.actionItems')}</div>
                  </div>
                  <div style={{ textAlign:'center' }}>
                    <div style={{ fontFamily:"'Syne',sans-serif", color:'#22c55e', fontSize:20, fontWeight:800 }}>{m.decisions?.[0]?.count||0}</div>
                    <div style={{ color:'#374151', fontSize:11, fontWeight:500 }}>{t('dashboard.decisions')}</div>
                  </div>
                </div>
              )}
              <div style={{ color:'#374151', fontSize:22 }}>›</div>
            </div>
          ))}
        </div>
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onSuccess={() => { setShowUpload(false); window.location.reload() }} />}
    </div>
  )
}

function SkeletonList() {
  const sk: React.CSSProperties = {
    background:'linear-gradient(90deg,rgba(255,255,255,0.03) 25%,rgba(255,255,255,0.07) 50%,rgba(255,255,255,0.03) 75%)',
    backgroundSize:'200% 100%', animation:'shimmer 1.5s infinite',
  }
  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      <style>{`@keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}`}</style>
      {[0,1,2,3].map(i => (
        <div key={i} style={{ borderRadius:16, padding:'18px 24px', background:'rgba(255,255,255,0.02)', border:'1px solid rgba(255,255,255,0.05)', display:'flex', gap:20, alignItems:'center', opacity:1-i*0.18 }}>
          <div style={{ width:54, height:54, borderRadius:14, ...sk }} />
          <div style={{ flex:1, display:'flex', flexDirection:'column', gap:8 }}>
            <div style={{ width:'40%', height:16, borderRadius:6, ...sk }} />
            <div style={{ width:'70%', height:12, borderRadius:6, ...sk }} />
            <div style={{ width:'30%', height:10, borderRadius:6, ...sk }} />
          </div>
          <div style={{ display:'flex', gap:20 }}>
            <div style={{ width:40, height:40, borderRadius:8, ...sk }} />
            <div style={{ width:40, height:40, borderRadius:8, ...sk }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function UploadModal({ onClose, onSuccess }: { onClose:()=>void; onSuccess:()=>void }) {
  const t = useTranslations()
  const [tab, setTab]               = useState<'audio'|'text'|'record'>('record')
  const [file, setFile]             = useState<File|null>(null)
  const [text, setText]             = useState('')
  const [dragOver, setDragOver]     = useState(false)
  const [step, setStep]             = useState<'idle'|'uploading'|'transcribing'|'extracting'|'analyzing'|'done'>('idle')
  const [recording, setRecording]   = useState(false)
  const [recordTime, setRecordTime] = useState(0)
  const [audioBlob, setAudioBlob]   = useState<Blob|null>(null)
  const mrRef    = useRef<MediaRecorder|null>(null)
  const chunks   = useRef<BlobPart[]>([])
  const timerRef = useRef<NodeJS.Timeout|null>(null)
  const supabase = createClient()

  const startRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio:true })
      const mr = new MediaRecorder(stream)
      mrRef.current = mr; chunks.current = []
      mr.ondataavailable = e => chunks.current.push(e.data)
      mr.onstop = () => { setAudioBlob(new Blob(chunks.current,{type:'audio/webm'})); stream.getTracks().forEach(t=>t.stop()) }
      mr.start(); setRecording(true); setRecordTime(0)
      timerRef.current = setInterval(() => setRecordTime(p=>p+1), 1000)
    } catch { alert('Microphone access denied.') }
  }
  const stopRec = () => { mrRef.current?.stop(); setRecording(false); if(timerRef.current) clearInterval(timerRef.current) }
  const fmt = (s:number) => String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')

  const submit = async () => {
    setStep('uploading')
    const { data:{user} } = await supabase.auth.getUser()
    if (!user) return
    const { data:meeting, error } = await supabase.from('meetings').insert({ user_id:user.id, title:file?.name.replace(/\.[^/.]+$/,'')||'New Meeting', status:'processing' }).select().single()
    if (error||!meeting) { setStep('idle'); alert('Failed'); return }
    let audioUrl:string|null = null
    const blob = audioBlob||file
    if ((tab==='audio'||tab==='record')&&blob) {
      const fn = tab==='record'?'recording.webm':(file?.name||'audio.mp3')
      const path = user.id+'/'+meeting.id+'/'+fn
      setStep('transcribing')
      const { error:ue } = await supabase.storage.from('audio').upload(path,blob)
      if (!ue) { const { data:{publicUrl} } = supabase.storage.from('audio').getPublicUrl(path); audioUrl=publicUrl }
    }
    setStep('extracting'); setTimeout(()=>setStep('analyzing'),3000)
    await fetch('/api/process',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ meetingId:meeting.id, audioUrl, transcript:tab==='text'?text:null }) })
    await fetch('/api/notify',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({ meetingId:meeting.id }) })
    setStep('done'); setTimeout(()=>onSuccess(),1500)
  }

  const disabled = (tab==='audio'&&!file)||(tab==='text'&&!text.trim())||(tab==='record'&&!audioBlob)

  return (
    <div style={{ position:'fixed', inset:0, zIndex:100, background:'rgba(0,0,0,0.85)', backdropFilter:'blur(12px)', display:'flex', alignItems:'center', justifyContent:'center', padding:24 }}
      onClick={e => e.target===e.currentTarget&&step==='idle'&&onClose()}>
      <div style={{ background:'#0a0a16', border:'1px solid rgba(99,102,241,0.2)', borderRadius:24, width:'100%', maxWidth:520, padding:32, boxShadow:'0 32px 80px rgba(0,0,0,0.7)' }}>
        {step!=='idle' ? <ProcessingView step={step} /> : (
          <>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:24 }}>
              <h2 style={{ fontFamily:"'Syne',sans-serif", color:'#fff', fontSize:20, fontWeight:800 }}>{t('dashboard.newMeeting')}</h2>
              <button onClick={onClose} style={{ color:'#6b7280', background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, width:32, height:32, display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, cursor:'pointer' }}>✕</button>
            </div>

            <div style={{ display:'flex', gap:4, background:'rgba(255,255,255,0.04)', borderRadius:12, padding:4, marginBottom:24 }}>
              {(['record','audio','text'] as const).map(k => (
                <button key={k} onClick={()=>setTab(k)} style={{
                  flex:1, padding:'9px 10px', borderRadius:9, cursor:'pointer',
                  background: tab===k ? 'rgba(99,102,241,0.18)' : 'transparent',
                  border: tab===k ? '1px solid rgba(99,102,241,0.35)' : '1px solid transparent',
                  color: tab===k ? '#a78bfa' : '#6b7280',
                  fontSize:12, fontWeight:500, transition:'all 0.15s', fontFamily:"'DM Sans',sans-serif",
                }}>
                  {k==='record'?'🎙️ '+t('meeting.record'):k==='audio'?'🎵 '+t('meeting.upload'):'📝 '+t('meeting.paste')}
                </button>
              ))}
            </div>

            {tab==='record' && (
              <div style={{ textAlign:'center', padding:'32px 24px' }}>
                {!audioBlob ? (
                  <>
                    <div onClick={recording?stopRec:startRec} style={{
                      width:100, height:100, borderRadius:'50%', margin:'0 auto 24px', cursor:'pointer', fontSize:38,
                      background: recording?'rgba(239,68,68,0.15)':'rgba(99,102,241,0.15)',
                      border: '2px solid '+(recording?'#ef4444':'#6366f1'),
                      display:'flex', alignItems:'center', justifyContent:'center',
                      boxShadow: recording?'0 0 40px rgba(239,68,68,0.3)':'0 0 40px rgba(99,102,241,0.3)',
                      animation: recording?'pulse 1.5s ease-in-out infinite':'none', transition:'all 0.2s',
                    }}>{recording?'⏹️':'🎙️'}</div>
                    <style>{`@keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}`}</style>
                    {recording ? (
                      <><div style={{ color:'#ef4444', fontSize:32, fontWeight:700, fontFamily:'monospace', marginBottom:8 }}>{fmt(recordTime)}</div><p style={{ color:'#6b7280', fontSize:14 }}>Recording... click to stop</p></>
                    ) : (
                      <><p style={{ color:'#fff', fontSize:15, fontWeight:600, marginBottom:8 }}>{t('meeting.record')}</p><p style={{ color:'#374151', fontSize:13 }}>Records directly in the browser</p></>
                    )}
                  </>
                ) : (
                  <div>
                    <div style={{ fontSize:52, marginBottom:16 }}>✅</div>
                    <p style={{ color:'#22c55e', fontSize:16, fontWeight:600, marginBottom:8 }}>Recording complete!</p>
                    <p style={{ color:'#4b5563', fontSize:13, marginBottom:20 }}>Duration: {fmt(recordTime)}</p>
                    <button onClick={()=>{setAudioBlob(null);setRecordTime(0)}} style={{ padding:'8px 18px', borderRadius:9, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:'#9ca3af', fontSize:13, cursor:'pointer' }}>Re-record</button>
                  </div>
                )}
              </div>
            )}

            {tab==='audio' && (
              <div onDrop={e=>{e.preventDefault();setDragOver(false);const f=e.dataTransfer.files[0];if(f)setFile(f)}}
                onDragOver={e=>{e.preventDefault();setDragOver(true)}} onDragLeave={()=>setDragOver(false)}
                onClick={()=>document.getElementById('fi')!.click()}
                style={{ border:'2px dashed '+(dragOver?'#6366f1':file?'#22c55e':'rgba(255,255,255,0.1)'), borderRadius:16, padding:'44px 24px', textAlign:'center', background:dragOver?'rgba(99,102,241,0.08)':'rgba(255,255,255,0.02)', cursor:'pointer', transition:'all 0.2s' }}>
                <input id="fi" type="file" accept="audio/*,.mp3,.mp4,.wav,.m4a,.webm" style={{ display:'none' }} onChange={e=>setFile(e.target.files?.[0]||null)} />
                <div style={{ fontSize:40, marginBottom:12 }}>{file?'✅':'🎙️'}</div>
                <p style={{ color:file?'#22c55e':'#6b7280', fontSize:14, fontWeight:500 }}>{file?file.name:t('meeting.upload')}</p>
                <p style={{ color:'#374151', fontSize:12, marginTop:6 }}>MP3, MP4, WAV, M4A · Max 500 MB</p>
              </div>
            )}

            {tab==='text' && (
              <textarea value={text} onChange={e=>setText(e.target.value)} placeholder={t('meeting.paste')} rows={8}
                style={{ width:'100%', padding:16, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, color:'#fff', fontSize:14, lineHeight:1.6, resize:'none', fontFamily:"'DM Sans',sans-serif" }} />
            )}

            <button onClick={submit} disabled={disabled} style={{
              width:'100%', marginTop:20, padding:'14px 24px',
              background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
              borderRadius:12, color:'#fff', fontSize:15, fontWeight:600,
              border:'none', cursor:disabled?'not-allowed':'pointer',
              boxShadow:'0 4px 24px rgba(99,102,241,0.35)',
              opacity:disabled?0.4:1, transition:'all 0.2s', fontFamily:"'DM Sans',sans-serif",
            }}>{'🚀 '+t('meeting.processing')}</button>
          </>
        )}
      </div>
    </div>
  )
}

function ProcessingView({ step }: { step:string }) {
  const t = useTranslations()
  const steps = [
    { key:'uploading',    icon:'⬆️', label:'Uploading audio',           desc:'Sending to secure storage...'        },
    { key:'transcribing', icon:'🎙️', label:'Transcribing speech',        desc:'Converting audio to text with AI...' },
    { key:'extracting',   icon:'🔍', label:'Extracting key information', desc:'Finding action items & decisions...' },
    { key:'analyzing',    icon:'🧠', label:'AI deep analysis',           desc:'LLaMA 3.3 analyzing your meeting...' },
    { key:'done',         icon:'✅', label:'Complete!',                  desc:'Your meeting is ready to view.'      },
  ]
  const ci = steps.findIndex(s=>s.key===step)
  return (
    <div style={{ padding:'8px 0' }}>
      <style>{`
        @keyframes spinP  { to{transform:rotate(360deg)} }
        @keyframes fsiP   { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
        @keyframes shimP  { 0%{background-position:-200% 0} 100%{background-position:200% 0} }
        @keyframes bnP    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-5px)} }
      `}</style>
      <div style={{ textAlign:'center', marginBottom:28 }}>
        <div style={{ width:76, height:76, borderRadius:'50%', margin:'0 auto 16px', background:step==='done'?'rgba(34,197,94,0.15)':'rgba(99,102,241,0.15)', border:'2px solid '+(step==='done'?'#22c55e':'#6366f1'), display:'flex', alignItems:'center', justifyContent:'center', fontSize:34, animation:step!=='done'?'spinP 3s linear infinite':'none', boxShadow:step==='done'?'0 0 32px rgba(34,197,94,0.3)':'0 0 32px rgba(99,102,241,0.3)' }}>
          {step==='done'?'✅':'🧠'}
        </div>
        <h3 style={{ fontFamily:"'Syne',sans-serif", color:'#fff', fontSize:17, fontWeight:800, marginBottom:4 }}>
          {step==='done'?'🎉 Analysis Complete!':t('meeting.processing')}
        </h3>
        <p style={{ color:'#4b5563', fontSize:13 }}>{step==='done'?'Redirecting you now...':'This usually takes 30–60 seconds'}</p>
      </div>
      <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
        {steps.map((s,i) => {
          const done=i<ci||step==='done', active=s.key===step&&step!=='done', pend=i>ci&&step!=='done'
          return (
            <div key={s.key} style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 16px', borderRadius:12, background:active?'rgba(99,102,241,0.1)':done?'rgba(34,197,94,0.05)':'rgba(255,255,255,0.02)', border:'1px solid '+(active?'rgba(99,102,241,0.3)':done?'rgba(34,197,94,0.15)':'rgba(255,255,255,0.05)'), opacity:pend?0.4:1, transition:'all 0.4s', animation:active?'fsiP 0.3s ease':'none' }}>
              <div style={{ width:36, height:36, borderRadius:10, flexShrink:0, background:active?'rgba(99,102,241,0.2)':done?'rgba(34,197,94,0.15)':'rgba(255,255,255,0.04)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16 }}>{done?'✓':s.icon}</div>
              <div style={{ flex:1 }}>
                <p style={{ color:active?'#fff':done?'#22c55e':'#4b5563', fontSize:13, fontWeight:active?600:500, marginBottom:active?2:0 }}>{s.label}</p>
                {active && <p style={{ color:'#374151', fontSize:11 }}>{s.desc}</p>}
              </div>
              {active && <div style={{ display:'flex', gap:3 }}>{[0,1,2].map(j=><div key={j} style={{ width:5, height:5, borderRadius:'50%', background:'#6366f1', animation:'bnP 0.8s '+(j*0.15)+'s ease-in-out infinite' }} />)}</div>}
              {done && <div style={{ width:20, height:20, borderRadius:'50%', background:'#22c55e', display:'flex', alignItems:'center', justifyContent:'center', fontSize:10, color:'#fff', fontWeight:700 }}>✓</div>}
            </div>
          )
        })}
      </div>
      <div style={{ marginTop:20, height:4, borderRadius:2, background:'rgba(255,255,255,0.06)', overflow:'hidden' }}>
        <div style={{ height:'100%', borderRadius:2, background:step==='done'?'#22c55e':'linear-gradient(90deg,#6366f1,#8b5cf6,#6366f1)', backgroundSize:'200% 100%', width:(step==='done'?100:Math.max(10,(ci/(steps.length-1))*100))+'%', transition:'width 0.6s ease', animation:step!=='done'?'shimP 1.5s infinite':'none' }} />
      </div>
    </div>
  )
}
