import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// ── NEW: Language map for email subjects ──────────────
const LANGUAGE_LABELS: Record<string, {
  greeting:  string
  assigned:  string
  tasks:     string
  subject:   (count: number, title: string) => string
  meetingDetails: string
  viewMeeting: string
  sentBy:    string
  dueDate:   string
  noDueDate: string
}> = {
  en: {
    greeting:       "You've been assigned tasks",
    assigned:       "You've been assigned",
    tasks:          "action items",
    subject:        (c, t) => `📋 You have ${c} new task${c > 1 ? 's' : ''} from "${t}"`,
    meetingDetails: "Meeting Details",
    viewMeeting:    "View Full Meeting Summary →",
    sentBy:         "Sent by",
    dueDate:        "Due",
    noDueDate:      "No due date set",
  },
  hi: {
    greeting:       "आपको कार्य सौंपे गए हैं",
    assigned:       "आपको सौंपे गए हैं",
    tasks:          "कार्य",
    subject:        (c, t) => `📋 "${t}" मीटिंग से आपके ${c} नए कार्य हैं`,
    meetingDetails: "मीटिंग विवरण",
    viewMeeting:    "पूरी मीटिंग सारांश देखें →",
    sentBy:         "द्वारा भेजा गया",
    dueDate:        "नियत तारीख",
    noDueDate:      "कोई नियत तारीख नहीं",
  },
  te: {
    greeting:       "మీకు పనులు అప్పగించబడ్డాయి",
    assigned:       "అప్పగించబడ్డాయి",
    tasks:          "చర్యలు",
    subject:        (c, t) => `📋 "${t}" మీటింగ్ నుండి ${c} కొత్త పనులు ఉన్నాయి`,
    meetingDetails: "మీటింగ్ వివరాలు",
    viewMeeting:    "పూర్తి మీటింగ్ సారాంశం చూడండి →",
    sentBy:         "పంపినవారు",
    dueDate:        "గడువు తేదీ",
    noDueDate:      "గడువు తేదీ లేదు",
  },
  es: {
    greeting:       "Se te han asignado tareas",
    assigned:       "Se te han asignado",
    tasks:          "tareas",
    subject:        (c, t) => `📋 Tienes ${c} nueva${c > 1 ? 's' : ''} tarea${c > 1 ? 's' : ''} de "${t}"`,
    meetingDetails: "Detalles de la reunión",
    viewMeeting:    "Ver resumen completo →",
    sentBy:         "Enviado por",
    dueDate:        "Fecha límite",
    noDueDate:      "Sin fecha límite",
  },
  fr: {
    greeting:       "Des tâches vous ont été assignées",
    assigned:       "vous ont été assignées",
    tasks:          "tâches",
    subject:        (c, t) => `📋 Vous avez ${c} nouvelle${c > 1 ? 's' : ''} tâche${c > 1 ? 's' : ''} de "${t}"`,
    meetingDetails: "Détails de la réunion",
    viewMeeting:    "Voir le résumé complet →",
    sentBy:         "Envoyé par",
    dueDate:        "Échéance",
    noDueDate:      "Pas de date limite",
  },
  de: {
    greeting:       "Ihnen wurden Aufgaben zugewiesen",
    assigned:       "wurden zugewiesen",
    tasks:          "Aufgaben",
    subject:        (c, t) => `📋 Sie haben ${c} neue Aufgabe${c > 1 ? 'n' : ''} aus "${t}"`,
    meetingDetails: "Meeting-Details",
    viewMeeting:    "Vollständige Zusammenfassung anzeigen →",
    sentBy:         "Gesendet von",
    dueDate:        "Fälligkeitsdatum",
    noDueDate:      "Kein Fälligkeitsdatum",
  },
}

export async function POST(req: NextRequest) {
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: 'Email not configured' }, { status: 500 })
  }

  const { Resend } = await import('resend')
  const resend   = new Resend(process.env.RESEND_API_KEY)
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { meetingId } = await req.json()

  // Get meeting details
  const { data: meeting } = await supabase
    .from('meetings')
    .select('*')
    .eq('id', meetingId)
    .single()

  if (!meeting) return NextResponse.json({ error: 'Meeting not found' }, { status: 404 })

  // ── NEW: get user preferred language ──────────────
  const { data: profile } = await supabase
    .from('profiles')
    .select('preferred_language')
    .eq('id', user.id)
    .single()

  const userLanguage = profile?.preferred_language
    || meeting.detected_language
    || 'en'

  // ── NEW: get labels for this language (fallback to English) ──
  const labels = LANGUAGE_LABELS[userLanguage] || LANGUAGE_LABELS['en']

  // Get action items with assignees
  const { data: actionItems } = await supabase
    .from('action_items')
    .select('*')
    .eq('meeting_id', meetingId)
    .not('assignee', 'is', null)

  if (!actionItems || actionItems.length === 0) {
    return NextResponse.json({ message: 'No assigned action items' })
  }

  // Get user's contacts
  const { data: contacts } = await supabase
    .from('contacts')
    .select('*')
    .eq('user_id', user.id)

  if (!contacts || contacts.length === 0) {
    return NextResponse.json({ message: 'No contacts found' })
  }

  // Group action items by assignee
  const assigneeMap: Record<string, typeof actionItems> = {}
  for (const item of actionItems) {
    const name = item.assignee?.toLowerCase().trim()
    if (!name) continue
    if (!assigneeMap[name]) assigneeMap[name] = []
    assigneeMap[name].push(item)
  }

  let notificationsSent = 0
  const results: string[] = []

  // Send email to each matched contact
  for (const [assigneeName, tasks] of Object.entries(assigneeMap)) {
    // Fuzzy match contact name
    const contact = contacts.find(c =>
      c.name.toLowerCase().includes(assigneeName) ||
      assigneeName.includes(c.name.toLowerCase())
    )

    if (!contact) {
      results.push(`No contact found for: ${assigneeName}`)
      continue
    }

    // ── NEW: translate task titles if language is not English ──
    let translatedTasks = tasks
    if (userLanguage !== 'en') {
      try {
        const translationChat = await groq.chat.completions.create({
          model: 'llama-3.3-70b-versatile',
          temperature: 0.1,
          messages: [
            {
              role: 'system',
              content: `You are a translator. Translate the given JSON array of task titles to "${userLanguage}" language. 
              Return ONLY a JSON array of translated strings. No explanation, no markdown.
              Example input:  ["Fix the login bug", "Update the dashboard"]
              Example output: ["लॉगिन बग ठीक करें", "डैशबोर्ड अपडेट करें"]`
            },
            {
              role: 'user',
              content: JSON.stringify(tasks.map(t => t.title))
            }
          ]
        })

        const raw = translationChat.choices[0].message.content || '[]'
        const translatedTitles = JSON.parse(raw.replace(/```json|```/g, '').trim())

        // merge translated titles back
        translatedTasks = tasks.map((t, i) => ({
          ...t,
          title: translatedTitles[i] || t.title
        }))
      } catch (e) {
        // if translation fails, use original titles
        console.log('Translation failed, using original titles')
        translatedTasks = tasks
      }
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, sans-serif; background: #f9fafb; margin: 0; padding: 40px 20px; }
    .container { max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 36px; border-radius: 16px 16px 0 0; text-align: center; }
    .body { background: white; padding: 36px; border-radius: 0 0 16px 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); }
    .task { background: #f8f7ff; border: 1px solid #e0e7ff; border-radius: 10px; padding: 14px 18px; margin-bottom: 10px; }
    .task-title { font-size: 15px; font-weight: 600; color: #111827; margin-bottom: 6px; }
    .task-meta  { font-size: 13px; color: #6b7280; }
    .cta a { background: linear-gradient(135deg, #6366f1, #8b5cf6); color: white; padding: 13px 32px; border-radius: 10px; text-decoration: none; font-size: 15px; font-weight: 500; }
    .footer { text-align: center; margin-top: 24px; color: #9ca3af; font-size: 12px; line-height: 1.8; }
  </style>
</head>
<body>
  <div class="container">

    <div class="header">
      <div style="font-size:48px;margin-bottom:12px;">📋</div>
      <h1 style="color:white;font-size:22px;margin:0 0 8px;">${labels.greeting}</h1>
      <p style="color:rgba(255,255,255,0.85);font-size:14px;margin:0;">
        from the <strong>${meeting.title}</strong> meeting
      </p>
    </div>

    <div class="body">
      <p style="color:#374151;font-size:15px;line-height:1.7;margin-bottom:24px;">
        Hey <strong>${contact.name.split(' ')[0]}</strong>! 👋<br><br>
        ${translatedTasks.length} <strong>${labels.tasks}</strong> ${labels.assigned}
        <strong>"${meeting.title}"</strong>
      </p>

      <!-- Tasks -->
      ${translatedTasks.map((t, i) => `
        <div class="task">
          <div class="task-title">${i + 1}. ${t.title}</div>
          <div class="task-meta">
            ${t.due_date
              ? `📅 ${labels.dueDate}: <strong>${new Date(t.due_date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</strong>`
              : `📅 ${labels.noDueDate}`
            }
          </div>
        </div>
      `).join('')}

      <!-- Meeting context -->
      <div style="background:#f9fafb;border-radius:10px;padding:16px;margin:24px 0;">
        <p style="color:#6b7280;font-size:13px;margin:0 0 6px;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;">
          ${labels.meetingDetails}
        </p>
        <p style="color:#374151;font-size:14px;margin:0;line-height:1.6;">
          📅 ${new Date(meeting.date).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}<br>
          ${meeting.summary ? `💬 ${meeting.summary}` : ''}
        </p>
      </div>

      <!-- CTA -->
      <div class="cta" style="text-align:center;margin-top:28px;">
        <a href="${process.env.NEXT_PUBLIC_APP_URL}/meetings/${meetingId}">
          ${labels.viewMeeting}
        </a>
      </div>
    </div>

    <div class="footer">
      🧠 <strong>Memora</strong> — Meeting Intelligence<br>
      ${labels.sentBy} ${user.email} via Memora<br>
      <a href="${process.env.NEXT_PUBLIC_APP_URL}" style="color:#6366f1;text-decoration:none;">Open App</a>
    </div>

  </div>
</body>
</html>`

    const { error } = await resend.emails.send({
      from:    'Memora <onboarding@resend.dev>',
      to:      contact.email,
      subject: labels.subject(tasks.length, meeting.title),
      html,
    })

    if (!error) {
      notificationsSent++
      results.push(`✅ Notified ${contact.name} (${contact.email}) in ${userLanguage}`)
    } else {
      results.push(`❌ Failed to notify ${contact.name}: ${error.message}`)
    }
  }

  return NextResponse.json({ success: true, notificationsSent, results })
}