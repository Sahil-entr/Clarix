'use client'
import messages from '../../../messages/en.json'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { NextIntlClientProvider } from 'next-intl'

const NAV = [
  { href: '/dashboard',    icon: '🗂️', label: 'Meetings'     },
  { href: '/analytics',    icon: '📊', label: 'Analytics'    },
  { href: '/action-items', icon: '✅', label: 'Action Items' },
  { href: '/search',       icon: '🔍', label: 'Search'       },
  { href: '/ask',          icon: '💬', label: 'Ask Brain'    },
  { href: '/settings',     icon: '⚙️', label: 'Settings'     },
]

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router   = useRouter()
  const supabase = createClient()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <NextIntlClientProvider locale="en" messages={messages} timeZone="Asia/Kolkata">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:wght@300;400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #04040a; font-family: 'DM Sans', sans-serif; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.3); border-radius: 4px; }
        @keyframes orb1 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(20px,-15px)} }
        @keyframes orb2 { 0%,100%{transform:translate(0,0)} 50%{transform:translate(-15px,20px)} }
        @keyframes sidebarIn { from{opacity:0;transform:translateX(-10px)} to{opacity:1;transform:translateX(0)} }
      `}</style>

      <div style={{ display: 'flex', minHeight: '100vh', background: '#04040a' }}>

        {/* Sidebar */}
        <aside style={{
          position: 'fixed', left: 0, top: 0, bottom: 0, width: 240,
          background: 'rgba(8,8,18,0.97)',
          borderRight: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', flexDirection: 'column',
          padding: '24px 12px', zIndex: 50,
          backdropFilter: 'blur(20px)',
        }}>
          {/* ambient orbs */}
          <div style={{ position:'absolute', top:30, left:10, width:140, height:140, borderRadius:'50%', background:'radial-gradient(circle,rgba(99,102,241,0.12),transparent 70%)', animation:'orb1 7s ease-in-out infinite', pointerEvents:'none' }} />
          <div style={{ position:'absolute', bottom:60, right:0, width:110, height:110, borderRadius:'50%', background:'radial-gradient(circle,rgba(139,92,246,0.10),transparent 70%)', animation:'orb2 9s ease-in-out infinite', pointerEvents:'none' }} />

          {/* Logo */}
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:36, padding:'4px 8px', position:'relative', zIndex:1 }}>
            <div style={{
              width:40, height:40, borderRadius:12, flexShrink:0,
              background:'linear-gradient(135deg,#6366f1,#8b5cf6)',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:20,
              boxShadow:'0 0 24px rgba(99,102,241,0.5)',
            }}>🧠</div>
            <div>
              <div style={{ fontFamily:"'Syne',sans-serif", color:'#fff', fontSize:17, fontWeight:800, letterSpacing:'-0.5px' }}>Clarix</div>
              <div style={{ color:'#374151', fontSize:11 }}>Meeting Intelligence</div>
            </div>
          </div>

          {/* Nav links */}
          <nav style={{ display:'flex', flexDirection:'column', gap:3, position:'relative', zIndex:1 }}>
            {NAV.map(({ href, icon, label }, i) => {
              const active = pathname === href
              return (
                <Link key={href} href={href} style={{
                  display:'flex', alignItems:'center', gap:10,
                  padding:'10px 12px', borderRadius:12, textDecoration:'none',
                  background: active ? 'rgba(99,102,241,0.15)' : 'transparent',
                  border: active ? '1px solid rgba(99,102,241,0.3)' : '1px solid transparent',
                  transition:'all 0.18s', position:'relative', overflow:'hidden',
                  animation:'sidebarIn 0.4s ' + (i*0.05) + 's ease both',
                }}
                onMouseEnter={e => {
                  if (active) return
                  const el = e.currentTarget as HTMLAnchorElement
                  el.style.background = 'rgba(99,102,241,0.08)'
                  el.style.borderColor = 'rgba(99,102,241,0.18)'
                  el.style.transform = 'translateX(4px)'
                }}
                onMouseLeave={e => {
                  if (active) return
                  const el = e.currentTarget as HTMLAnchorElement
                  el.style.background = 'transparent'
                  el.style.borderColor = 'transparent'
                  el.style.transform = 'translateX(0)'
                }}
                >
                  {active && <div style={{ position:'absolute', left:0, top:'20%', bottom:'20%', width:3, borderRadius:2, background:'linear-gradient(to bottom,#6366f1,#8b5cf6)', boxShadow:'0 0 8px rgba(99,102,241,0.8)' }} />}
                  <span style={{ fontSize:16 }}>{icon}</span>
                  <span style={{ fontSize:14, fontWeight:500, color: active ? '#a78bfa' : '#6b7280' }}>{label}</span>
                  {active && <div style={{ marginLeft:'auto', width:6, height:6, borderRadius:'50%', background:'#6366f1', boxShadow:'0 0 6px rgba(99,102,241,0.9)' }} />}
                </Link>
              )
            })}
          </nav>

          <div style={{ flex:1 }} />

          {/* Sign out */}
          <button onClick={handleSignOut} style={{
            display:'flex', alignItems:'center', gap:10,
            padding:'10px 12px', borderRadius:12, width:'100%',
            color:'#4b5563', fontSize:14, background:'transparent',
            border:'1px solid transparent', cursor:'pointer', transition:'all 0.18s',
            fontFamily:"'DM Sans',sans-serif", position:'relative', zIndex:1,
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLButtonElement
            el.style.background = 'rgba(239,68,68,0.08)'
            el.style.borderColor = 'rgba(239,68,68,0.2)'
            el.style.color = '#ef4444'
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLButtonElement
            el.style.background = 'transparent'
            el.style.borderColor = 'transparent'
            el.style.color = '#4b5563'
          }}
          >
            <span style={{ fontSize:16 }}>🚪</span> Sign out
          </button>
        </aside>

        {/* Main */}
        <main style={{ marginLeft:240, flex:1, minHeight:'100vh', background:'#04040a', position:'relative' }}>
          {/* ambient bg orbs */}
          <div style={{ position:'fixed', top:'5%', right:'10%', width:600, height:600, borderRadius:'50%', background:'radial-gradient(circle,rgba(99,102,241,0.05),transparent 70%)', pointerEvents:'none', zIndex:0 }} />
          <div style={{ position:'fixed', bottom:'15%', right:'5%', width:400, height:400, borderRadius:'50%', background:'radial-gradient(circle,rgba(139,92,246,0.04),transparent 70%)', pointerEvents:'none', zIndex:0 }} />
          <div style={{ position:'relative', zIndex:1 }}>{children}</div>
        </main>
      </div>
    </NextIntlClientProvider>
  )
}
