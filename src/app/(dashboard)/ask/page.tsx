'use client'
import { useState, useRef, useEffect } from 'react'

type Message = { role:'user'|'assistant'; content:string; sources?:{title:string;date:string}[] }

const SUGGESTIONS = [
  'What did we decide about the budget?',
  'Who owns the API integration?',
  'Summarize decisions from last week',
  'What action items are still pending?',
  'What were the key topics in our last meeting?',
]

export default function AskPage() {
  const [messages, setMessages] = useState<Message[]>([{
    role:'assistant',
    content:"Hi! I have access to all your meetings, decisions, and action items. Ask me anything — like \"What did we decide about the budget?\" or \"Who owns the auth feature?\"",
  }])
  const [input, setInput]     = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior:'smooth' }) }, [messages])

  const send = async (text: string) => {
    if (!text.trim()||loading) return
    setMessages(prev => [...prev,{role:'user',content:text}])
    setInput('')
    setLoading(true)
    const res  = await fetch('/api/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:text})})
    const data = await res.json()
    setMessages(prev => [...prev,{role:'assistant',content:data.answer,sources:data.sources}])
    setLoading(false)
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', height:'100vh', background:'#04040a' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp  { from{opacity:0;transform:translateY(10px)} to{opacity:1;transform:translateY(0)} }
        @keyframes bounce  { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
        textarea::placeholder { color:#374151!important; }
        textarea:focus { outline:none!important; }
      `}</style>

      {/* Header */}
      <div style={{ padding:'22px 40px 18px', borderBottom:'1px solid rgba(255,255,255,0.06)', background:'rgba(8,8,18,0.9)', backdropFilter:'blur(12px)' }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:24, fontWeight:800, color:'#fff', display:'flex', alignItems:'center', gap:10, letterSpacing:'-0.5px' }}>
          <span style={{ background:'linear-gradient(135deg,#6366f1,#8b5cf6)', borderRadius:8, padding:'3px 10px', fontSize:12, fontFamily:"'DM Sans',sans-serif", fontWeight:700, color:'#fff', letterSpacing:'0.02em' }}>AI</span>
          Ask your Clarix
        </h1>
        <p style={{ color:'#4b5563', fontSize:13, marginTop:4 }}>Natural language search across all your meetings</p>
      </div>

      {/* Messages */}
      <div style={{ flex:1, overflowY:'auto', padding:'28px 40px' }}>
        {messages.length===1 && (
          <div style={{ marginBottom:28, animation:'fadeUp 0.5s ease both' }}>
            <p style={{ color:'#374151', fontSize:11, fontWeight:700, letterSpacing:'0.08em', textTransform:'uppercase', marginBottom:10 }}>Try asking…</p>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              {SUGGESTIONS.map((s,i) => (
                <button key={i} onClick={()=>send(s)} style={{
                  padding:'8px 16px', borderRadius:100, fontSize:13, cursor:'pointer',
                  background:'rgba(99,102,241,0.1)', border:'1px solid rgba(99,102,241,0.2)',
                  color:'#a78bfa', transition:'all 0.15s', fontFamily:"'DM Sans',sans-serif",
                }}
                onMouseEnter={e=>{(e.currentTarget as HTMLButtonElement).style.background='rgba(99,102,241,0.18)'}}
                onMouseLeave={e=>{(e.currentTarget as HTMLButtonElement).style.background='rgba(99,102,241,0.1)'}}
                >{s}</button>
              ))}
            </div>
          </div>
        )}

        <div style={{ display:'flex', flexDirection:'column', gap:20, maxWidth:720 }}>
          {messages.map((msg,i) => (
            <div key={i} style={{ display:'flex', justifyContent:msg.role==='user'?'flex-end':'flex-start', animation:'fadeUp 0.4s ease both' }}>
              {msg.role==='assistant' && (
                <div style={{ width:34, height:34, borderRadius:10, background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, marginRight:10, flexShrink:0, alignSelf:'flex-start', boxShadow:'0 4px 16px rgba(99,102,241,0.35)' }}>🧠</div>
              )}
              <div style={{ maxWidth:'75%' }}>
                <div style={{
                  padding:'13px 18px',
                  background: msg.role==='user' ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.04)',
                  border: msg.role==='user' ? 'none' : '1px solid rgba(255,255,255,0.07)',
                  borderRadius: msg.role==='user' ? '18px 18px 4px 18px' : '4px 18px 18px 18px',
                  color: msg.role==='user' ? '#fff' : '#e2e8f0',
                  fontSize:14, lineHeight:1.75,
                  boxShadow: msg.role==='user' ? '0 4px 20px rgba(99,102,241,0.3)' : 'none',
                }}>{msg.content}</div>
                {msg.sources && msg.sources.length > 0 && (
                  <div style={{ marginTop:10 }}>
                    <p style={{ color:'#374151', fontSize:10, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.07em', marginBottom:6 }}>Sources</p>
                    <div style={{ display:'flex', flexWrap:'wrap', gap:6 }}>
                      {msg.sources.map((s,j) => (
                        <span key={j} style={{ padding:'4px 10px', background:'rgba(99,102,241,0.1)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:8, color:'#a78bfa', fontSize:12 }}>
                          📋 {s.title} · {new Date(s.date).toLocaleDateString('en-US',{month:'short',day:'numeric'})}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          {loading && (
            <div style={{ display:'flex', alignItems:'center', gap:10, animation:'fadeUp 0.3s ease both' }}>
              <div style={{ width:34, height:34, borderRadius:10, background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:16, boxShadow:'0 4px 16px rgba(99,102,241,0.35)' }}>🧠</div>
              <div style={{ display:'flex', gap:5, padding:'14px 18px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'4px 18px 18px 18px' }}>
                {[0,1,2].map(i => <div key={i} style={{ width:7, height:7, borderRadius:'50%', background:'#6366f1', animation:`bounce 0.8s ${i*0.15}s infinite` }} />)}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* Input */}
      <div style={{ padding:'16px 40px 28px', borderTop:'1px solid rgba(255,255,255,0.06)', background:'rgba(8,8,18,0.9)', backdropFilter:'blur(12px)' }}>
        <div style={{ display:'flex', gap:10, alignItems:'flex-end', maxWidth:720, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:18, padding:'12px 14px', transition:'all 0.2s' }}
          onFocus={e=>{(e.currentTarget as HTMLDivElement).style.borderColor='rgba(99,102,241,0.4)';(e.currentTarget as HTMLDivElement).style.boxShadow='0 0 0 3px rgba(99,102,241,0.1)'}}
          onBlur={e=>{(e.currentTarget as HTMLDivElement).style.borderColor='rgba(255,255,255,0.08)';(e.currentTarget as HTMLDivElement).style.boxShadow='none'}}
        >
          <textarea value={input} onChange={e=>setInput(e.target.value)}
            onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();send(input)}}}
            placeholder="Ask anything about your meetings…"
            rows={1}
            style={{ flex:1, background:'transparent', border:'none', color:'#fff', fontSize:15, lineHeight:1.5, fontFamily:"'DM Sans',sans-serif", resize:'none', maxHeight:120 }}
          />
          <button onClick={()=>send(input)} disabled={!input.trim()||loading} style={{
            width:38, height:38, borderRadius:10, flexShrink:0,
            background: input.trim() ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.06)',
            border:'none', display:'flex', alignItems:'center', justifyContent:'center',
            fontSize:16, color:input.trim()?'#fff':'#374151',
            cursor:input.trim()?'pointer':'not-allowed',
            transition:'all 0.2s',
            boxShadow: input.trim() ? '0 4px 14px rgba(99,102,241,0.4)' : 'none',
          }}>↑</button>
        </div>
        <p style={{ color:'#1f2937', fontSize:11, textAlign:'center', marginTop:10 }}>
          Powered by Groq LLaMA 3.3 · Searches across all your meetings
        </p>
      </div>
    </div>
  )
}
