'use client'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const [email, setEmail]     = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent]       = useState(false)
  const [error, setError]     = useState('')

  const handleLogin = async () => {
    if (!email.trim()) return
    setLoading(true)
    setError('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    })

    setLoading(false)
    if (error) {
      setError(error.message)
    } else {
      setSent(true)
    }
  }

  if (sent) return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={{ fontSize: 48, marginBottom: 16 }}>✉️</div>
        <h2 style={styles.heading}>Check your inbox</h2>
        <p style={styles.sub}>Magic link sent to <strong style={{ color: '#a78bfa' }}>{email}</strong></p>
        <p style={{ color: '#4b5563', fontSize: 13, marginTop: 12, textAlign: 'center' }}>
          Click the link in your email to sign in instantly
        </p>
        <button onClick={() => setSent(false)} style={{ ...styles.link, marginTop: 20 }}>
          Use a different email
        </button>
      </div>
    </div>
  )

  return (
    <div style={styles.page}>
      <Particles />
      <div style={styles.glow1} />
      <div style={styles.glow2} />
      <div style={styles.card}>
        <div style={styles.logo}>🧠</div>
        <h1 style={styles.title}>
          Your Second <em style={{ color: '#a78bfa' }}>Brain</em>
        </h1>
        <p style={styles.sub}>
          Every meeting remembered. Every decision at your fingertips.
        </p>

        <div style={{ width: '100%', marginTop: 32 }}>
          <label style={styles.label}>Work Email</label>
          <input
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleLogin()}
            placeholder="you@company.com"
            style={styles.input}
          />

          {error && (
            <p style={{ color: '#ef4444', fontSize: 13, marginBottom: 12, textAlign: 'center' }}>
              ⚠️ {error}
            </p>
          )}

          <button
            onClick={handleLogin}
            disabled={loading || !email.trim()}
            style={{
              ...styles.button,
              opacity: loading || !email.trim() ? 0.6 : 1,
            }}
          >
            {loading ? 'Sending magic link...' : 'Continue with Magic Link →'}
          </button>
        </div>

        <p style={{ color: '#374151', fontSize: 12, marginTop: 20, textAlign: 'center' }}>
          🔒 No password needed · End-to-end encrypted
        </p>
      </div>
    </div>
  )
}
function Particles() {
    const [mounted, setMounted] = useState(false)
  
    useEffect(() => {
      setMounted(true)
    }, [])
  
    if (!mounted) return null
  
    const particles = Array.from({ length: 20 }, (_, i) => ({
      id:    i,
      size:  Math.random() * 3 + 1,
      x:     Math.random() * 100,
      delay: Math.random() * 8,
      dur:   Math.random() * 6 + 6,
      dx:    (Math.random() - 0.5) * 100,
      dy:    -(Math.random() * 200 + 100),
    }))
  
    return (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {particles.map(p => (
          <div key={p.id} style={{
            position: 'absolute',
            bottom: '-10px',
            left: `${p.x}%`,
            width: p.size, height: p.size,
            borderRadius: '50%',
            background: `rgba(${p.id % 2 === 0 ? '168,85,247' : '236,72,153'},0.38)`,
            animation: `particleDrift ${p.dur}s ${p.delay}s ease-in-out infinite`,
            '--dx': `${p.dx}px`,
            '--dy': `${p.dy}px`,
          } as React.CSSProperties} />
        ))}
      </div>
    )
  }
const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: '100vh',
    background:
      'radial-gradient(1200px 700px at 18% 0%, rgba(168,85,247,0.20) 0%, rgba(168,85,247,0) 62%), radial-gradient(900px 600px at 85% 12%, rgba(236,72,153,0.12) 0%, rgba(236,72,153,0) 58%), linear-gradient(180deg, #fbf7ff 0%, #f1f5ff 45%, #f8fafc 100%)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    padding: 24, position: 'relative', overflow: 'hidden',
  },
  glow1: {
    position: 'absolute', top: '10%', left: '5%',
    width: 500, height: 500, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(168,85,247,0.14) 0%, transparent 70%)',
    filter: 'blur(40px)', pointerEvents: 'none',
  },
  glow2: {
    position: 'absolute', bottom: '10%', right: '5%',
    width: 400, height: 400, borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(168,85,247,0.08) 0%, transparent 70%)',
    filter: 'blur(40px)', pointerEvents: 'none',
  },
  card: {
    width: '100%', maxWidth: 420,
    position: 'relative', zIndex: 10,
    background: '#ffffff',
    border: '1px solid rgba(0,0,0,0.1)',
    borderRadius: 24, padding: 40,
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    backdropFilter: 'blur(20px)',
  },
  logo: {
    width: 64, height: 64, borderRadius: 18, fontSize: 28,
    background: 'linear-gradient(135deg, #a855f7, #8b5cf6)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    marginBottom: 24, boxShadow: '0 10px 34px rgba(168,85,247,0.28)',
  },
  title: {
    fontFamily: "'DM Serif Display', serif",
    fontSize: 36, fontWeight: 400, color: '#111827',
    textAlign: 'center', letterSpacing: '-0.5px', marginBottom: 10,
  },
  heading: {
    fontSize: 22, fontWeight: 600, color: '#111827', marginBottom: 8,
  },
  sub: {
    color: '#6b7280', fontSize: 14, textAlign: 'center', lineHeight: 1.6,
  },
  label: {
    display: 'block', color: '#9ca3af', fontSize: 11,
    fontWeight: 500, letterSpacing: '0.08em',
    textTransform: 'uppercase', marginBottom: 8,
  },
  input: {
    width: '100%', padding: '13px 16px',
    background: '#ffffff',
    border: '1px solid rgba(0,0,0,0.12)',
    borderRadius: 12, color: '#111827', fontSize: 15,
    marginBottom: 14, display: 'block',
    fontFamily: "'DM Sans', sans-serif",
  },
  button: {
    width: '100%', padding: '13px 24px',
    background: 'linear-gradient(135deg, #a855f7, #8b5cf6)',
    borderRadius: 12, color: '#fff', fontSize: 15,
    fontWeight: 500, fontFamily: "'DM Sans', sans-serif",
    boxShadow: '0 6px 24px rgba(168,85,247,0.26)',
    cursor: 'pointer', border: 'none', transition: 'opacity 0.2s',
  },
  link: {
    color: '#a855f7', fontSize: 13,
    textDecoration: 'underline', cursor: 'pointer',
    background: 'none', border: 'none',
  },
}