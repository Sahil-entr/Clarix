'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Contact = { id:string; name:string; email:string; role:string|null; avatar_color:string }

const TIMEZONES = [
  { label:'India (IST)',           value:'Asia/Kolkata'        },
  { label:'US Eastern (EST)',      value:'America/New_York'    },
  { label:'US Pacific (PST)',      value:'America/Los_Angeles' },
  { label:'UK (GMT)',              value:'Europe/London'       },
  { label:'Europe Central (CET)', value:'Europe/Paris'        },
  { label:'Singapore (SGT)',      value:'Asia/Singapore'      },
  { label:'Japan (JST)',          value:'Asia/Tokyo'          },
  { label:'Australia (AEST)',     value:'Australia/Sydney'    },
  { label:'UAE (GST)',            value:'Asia/Dubai'          },
]

const LANGUAGES = [
  { label:'🇬🇧 English', value:'en' },
  { label:'🇮🇳 Hindi',   value:'hi' },
  { label:'🇮🇳 Telugu',  value:'te' },
  { label:'🇪🇸 Spanish', value:'es' },
  { label:'🇫🇷 French',  value:'fr' },
  { label:'🇩🇪 German',  value:'de' },
  { label:'🇨🇳 Chinese', value:'zh' },
  { label:'🇸🇦 Arabic',  value:'ar' },
]

const AVATAR_COLORS = ['#6366f1','#8b5cf6','#a855f7','#ec4899','#f59e0b','#22c55e','#06b6d4','#f97316']

export default function SettingsPage() {
  const [time, setTime]         = useState('09:00')
  const [enabled, setEnabled]   = useState(false)
  const [timezone, setTimezone] = useState('Asia/Kolkata')
  const [saving, setSaving]     = useState(false)
  const [saved, setSaved]       = useState(false)
  const [email, setEmail]       = useState('')
  const [language, setLanguage]         = useState('en')
  const [langSaving, setLangSaving]     = useState(false)
  const [langSaved, setLangSaved]       = useState(false)
  const [contacts, setContacts]         = useState<Contact[]>([])
  const [showAdd, setShowAdd]           = useState(false)
  const [newName, setNewName]           = useState('')
  const [newEmail, setNewEmail]         = useState('')
  const [newRole, setNewRole]           = useState('')
  const [addingContact, setAddingContact] = useState(false)
  const [contactSaved, setContactSaved]   = useState(false)
  const supabase = createClient()

  useEffect(() => {
    const load = async () => {
      const { data:{user} } = await supabase.auth.getUser()
      if (!user) return
      setEmail(user.email||'')
      const [reminderRes, {data:cd}, {data:pd}] = await Promise.all([
        fetch('/api/reminders/schedule'),
        supabase.from('contacts').select('*').eq('user_id',user.id).order('created_at'),
        supabase.from('profiles').select('preferred_language').eq('id',user.id).single(),
      ])
      const rd = await reminderRes.json()
      setTime(rd.reminder_time||'09:00')
      setEnabled(rd.reminder_enabled??false)
      setTimezone(rd.reminder_timezone||'Asia/Kolkata')
      setContacts(cd||[])
      if (pd?.preferred_language) setLanguage(pd.preferred_language)
    }
    load()
  }, [])

  const saveSettings = async () => {
    setSaving(true)
    await fetch('/api/reminders/schedule',{ method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({time,enabled,timezone}) })
    setSaving(false); setSaved(true); setTimeout(()=>setSaved(false),3000)
  }

  const saveLanguage = async () => {
    setLangSaving(true)
    const { data:{user} } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('profiles').update({preferred_language:language}).eq('id',user.id)
    document.cookie = `preferred_language=${language}; path=/; max-age=31536000`
    setLangSaving(false); setLangSaved(true); setTimeout(()=>setLangSaved(false),3000)
    window.location.reload()
  }

  const addContact = async () => {
    if (!newName.trim()||!newEmail.trim()) return
    setAddingContact(true)
    const { data:{user} } = await supabase.auth.getUser()
    if (!user) return
    const color = AVATAR_COLORS[contacts.length%AVATAR_COLORS.length]
    const { data, error } = await supabase.from('contacts').insert({ user_id:user.id, name:newName.trim(), email:newEmail.trim(), role:newRole.trim()||null, avatar_color:color }).select().single()
    setAddingContact(false)
    if (!error&&data) { setContacts(p=>[...p,data]); setNewName(''); setNewEmail(''); setNewRole(''); setShowAdd(false); setContactSaved(true); setTimeout(()=>setContactSaved(false),3000) }
  }

  const deleteContact = async (id: string) => {
    await supabase.from('contacts').delete().eq('id',id)
    setContacts(p=>p.filter(c=>c.id!==id))
  }

  const card: React.CSSProperties = {
    background:'rgba(255,255,255,0.025)',
    border:'1px solid rgba(255,255,255,0.07)',
    borderRadius:18, padding:24,
  }
  const secTitle: React.CSSProperties = { fontFamily:"'Syne',sans-serif", color:'#fff', fontSize:15, fontWeight:700, marginBottom:16 }
  const lbl: React.CSSProperties = { display:'block', color:'#4b5563', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.08em', marginBottom:8 }
  const inp: React.CSSProperties = { width:'100%', padding:'10px 14px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, color:'#fff', fontSize:14, fontFamily:"'DM Sans',sans-serif" }

  return (
    <div style={{ padding:'36px 40px', minHeight:'100vh', color:'#e2e8f0' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@700;800&display=swap');
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes slideIn{ from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        select option { background:#0f0f1a; color:#fff; }
        input::placeholder { color:#374151!important; }
        input:focus,select:focus,textarea:focus { outline:none!important; border-color:rgba(99,102,241,0.5)!important; box-shadow:0 0 0 3px rgba(99,102,241,0.1)!important; }
      `}</style>

      {/* Header */}
      <div style={{ marginBottom:32, animation:'fadeUp 0.5s ease both' }}>
        <h1 style={{ fontFamily:"'Syne',sans-serif", fontSize:32, fontWeight:800, color:'#fff', letterSpacing:'-1px', marginBottom:4 }}>Settings</h1>
        <p style={{ color:'#4b5563', fontSize:14 }}>Manage your preferences and team</p>
      </div>

      <div style={{ maxWidth:600, display:'flex', flexDirection:'column', gap:16 }}>

        {/* Account */}
        <div style={{ ...card, animation:'fadeUp 0.5s 0.05s ease both' }}>
          <h2 style={secTitle}>👤 Account</h2>
          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <div style={{ width:48, height:48, borderRadius:'50%', background:'linear-gradient(135deg,#6366f1,#8b5cf6)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, fontWeight:700, color:'#fff', boxShadow:'0 0 20px rgba(99,102,241,0.4)' }}>
              {email.charAt(0).toUpperCase()}
            </div>
            <div>
              <div style={{ color:'#fff', fontSize:14, fontWeight:500 }}>{email}</div>
              <div style={{ color:'#4b5563', fontSize:12 }}>Signed in via magic link</div>
            </div>
          </div>
        </div>

        {/* Language */}
        <div style={{ ...card, animation:'fadeUp 0.5s 0.1s ease both' }}>
          <div style={{ marginBottom:20 }}>
            <h2 style={{ ...secTitle, marginBottom:4 }}>🌐 Language Preference</h2>
            <p style={{ color:'#4b5563', fontSize:13 }}>Choose your language for email notifications and AI summaries</p>
          </div>
          <div style={{ marginBottom:16 }}>
            <label style={lbl}>Preferred Language</label>
            <select value={language} onChange={e=>setLanguage(e.target.value)} style={{ ...inp, colorScheme:'dark' }}>
              {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
            </select>
          </div>
          <div style={{ background:'rgba(99,102,241,0.08)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:12, padding:'10px 14px', marginBottom:16 }}>
            <p style={{ color:'#a78bfa', fontSize:13, margin:0 }}>
              🌐 Meetings will be summarized in <strong>{LANGUAGES.find(l=>l.value===language)?.label}</strong> and task emails will be sent in your selected language.
            </p>
          </div>
          <button onClick={saveLanguage} disabled={langSaving} style={{
            padding:'10px 20px', borderRadius:10, fontSize:14, fontWeight:500, cursor:'pointer',
            background: langSaved ? 'rgba(34,197,94,0.15)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
            border: langSaved ? '1px solid rgba(34,197,94,0.3)' : 'none',
            color: langSaved ? '#22c55e' : '#fff',
            opacity:langSaving?0.7:1, transition:'all 0.2s', fontFamily:"'DM Sans',sans-serif",
          }}>
            {langSaved?'✅ Language saved!':langSaving?'Saving...':'Save Language'}
          </button>
        </div>

        {/* Team Contacts */}
        <div style={{ ...card, animation:'fadeUp 0.5s 0.15s ease both' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
            <div>
              <h2 style={{ ...secTitle, marginBottom:4 }}>👥 Team Contacts</h2>
              <p style={{ color:'#4b5563', fontSize:13 }}>Add teammates so they get notified when assigned tasks</p>
            </div>
            <button onClick={()=>setShowAdd(!showAdd)} style={{
              padding:'8px 16px', borderRadius:10, fontSize:13, fontWeight:500, cursor:'pointer',
              background: showAdd ? 'rgba(239,68,68,0.1)' : 'rgba(99,102,241,0.15)',
              border: '1px solid '+(showAdd?'rgba(239,68,68,0.3)':'rgba(99,102,241,0.3)'),
              color: showAdd ? '#ef4444' : '#a78bfa', transition:'all 0.2s',
              fontFamily:"'DM Sans',sans-serif",
            }}>{showAdd?'✕ Cancel':'+ Add Contact'}</button>
          </div>

          {showAdd && (
            <div style={{ background:'rgba(99,102,241,0.06)', border:'1px solid rgba(99,102,241,0.15)', borderRadius:14, padding:20, marginBottom:20, animation:'slideIn 0.3s ease both' }}>
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
                  <div>
                    <label style={lbl}>Full Name *</label>
                    <input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Sarah Chen" style={inp} />
                  </div>
                  <div>
                    <label style={lbl}>Email *</label>
                    <input value={newEmail} onChange={e=>setNewEmail(e.target.value)} placeholder="sarah@company.com" type="email" style={inp} />
                  </div>
                </div>
                <div>
                  <label style={lbl}>Role (optional)</label>
                  <input value={newRole} onChange={e=>setNewRole(e.target.value)} placeholder="Product Designer" style={inp} />
                </div>
                <button onClick={addContact} disabled={!newName.trim()||!newEmail.trim()||addingContact} style={{
                  padding:'10px 20px', borderRadius:10, alignSelf:'flex-start', cursor:'pointer',
                  background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
                  border:'none', color:'#fff', fontSize:14, fontWeight:500,
                  opacity:!newName.trim()||!newEmail.trim()?0.5:1, fontFamily:"'DM Sans',sans-serif",
                }}>{addingContact?'Adding...':'+ Add to Team'}</button>
              </div>
            </div>
          )}

          {contacts.length===0 ? (
            <div style={{ textAlign:'center', padding:'32px 0', color:'#374151' }}>
              <div style={{ fontSize:36, marginBottom:10 }}>👥</div>
              <p style={{ fontSize:14, color:'#4b5563' }}>No contacts yet</p>
              <p style={{ fontSize:12, marginTop:4, color:'#374151' }}>Add teammates to send task notifications</p>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
              {contacts.map((c,i) => (
                <div key={c.id} style={{ display:'flex', alignItems:'center', gap:14, padding:'12px 16px', borderRadius:12, background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)', animation:'fadeUp 0.4s '+(i*0.05)+'s ease both' }}>
                  <div style={{ width:38, height:38, borderRadius:'50%', flexShrink:0, background:c.avatar_color+'20', border:'1px solid '+c.avatar_color+'40', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:c.avatar_color }}>
                    {c.name.charAt(0).toUpperCase()}
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ color:'#fff', fontSize:14, fontWeight:500 }}>{c.name}</div>
                    <div style={{ color:'#4b5563', fontSize:12 }}>{c.email}{c.role?` · ${c.role}`:''}</div>
                  </div>
                  <button onClick={()=>deleteContact(c.id)} style={{ width:30, height:30, borderRadius:8, background:'rgba(239,68,68,0.08)', border:'1px solid rgba(239,68,68,0.15)', color:'#ef4444', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', transition:'all 0.15s' }}>🗑️</button>
                </div>
              ))}
            </div>
          )}

          {contactSaved && (
            <div style={{ marginTop:12, padding:'10px 14px', borderRadius:10, background:'rgba(34,197,94,0.1)', border:'1px solid rgba(34,197,94,0.2)', color:'#22c55e', fontSize:13, animation:'slideIn 0.3s ease both' }}>
              ✅ Contact added! They'll be notified when assigned tasks.
            </div>
          )}
        </div>

        {/* Daily Digest */}
        <div style={{ ...card, animation:'fadeUp 0.5s 0.2s ease both' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
            <div>
              <h2 style={{ ...secTitle, marginBottom:4 }}>🔔 Daily Email Digest</h2>
              <p style={{ color:'#4b5563', fontSize:13 }}>Get a daily summary of pending action items</p>
            </div>
            <div onClick={()=>setEnabled(!enabled)} style={{
              width:48, height:26, borderRadius:13, flexShrink:0, cursor:'pointer',
              background: enabled ? 'linear-gradient(135deg,#6366f1,#8b5cf6)' : 'rgba(255,255,255,0.08)',
              position:'relative', transition:'all 0.2s',
              boxShadow: enabled ? '0 0 16px rgba(99,102,241,0.4)' : 'none',
            }}>
              <div style={{ position:'absolute', top:3, left:enabled?25:3, width:20, height:20, borderRadius:'50%', background:'#fff', transition:'left 0.2s', boxShadow:'0 1px 4px rgba(0,0,0,0.4)' }} />
            </div>
          </div>

          {enabled && (
            <div style={{ display:'flex', flexDirection:'column', gap:14, animation:'slideIn 0.3s ease both' }}>
              <div>
                <label style={lbl}>Send email at</label>
                <input type="time" value={time} onChange={e=>setTime(e.target.value)} style={{ ...inp, width:'auto', colorScheme:'dark' }} />
              </div>
              <div>
                <label style={lbl}>Your timezone</label>
                <select value={timezone} onChange={e=>setTimezone(e.target.value)} style={{ ...inp, colorScheme:'dark' }}>
                  {TIMEZONES.map(tz => <option key={tz.value} value={tz.value}>{tz.label}</option>)}
                </select>
              </div>
              <div style={{ background:'rgba(99,102,241,0.08)', border:'1px solid rgba(99,102,241,0.2)', borderRadius:10, padding:'10px 14px' }}>
                <p style={{ color:'#a78bfa', fontSize:13, margin:0 }}>
                  📧 Daily digest at <strong>{time}</strong> — {TIMEZONES.find(t=>t.value===timezone)?.label}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Save */}
        <button onClick={saveSettings} disabled={saving} style={{
          width:'100%', padding:'13px 24px',
          background: saved ? 'rgba(34,197,94,0.15)' : 'linear-gradient(135deg,#6366f1,#8b5cf6)',
          border: saved ? '1px solid rgba(34,197,94,0.35)' : 'none',
          borderRadius:14, color:saved?'#22c55e':'#fff',
          fontSize:15, fontWeight:600, cursor:'pointer',
          boxShadow: saved ? 'none' : '0 4px 24px rgba(99,102,241,0.35)',
          opacity:saving?0.7:1, transition:'all 0.2s', fontFamily:"'DM Sans',sans-serif",
          animation:'fadeUp 0.5s 0.25s ease both',
        }}>
          {saved?'✅ Settings saved!':saving?'Saving...':'Save Settings'}
        </button>
      </div>
    </div>
  )
}
