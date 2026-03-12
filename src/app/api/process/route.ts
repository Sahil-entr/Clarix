import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import Groq from 'groq-sdk'
import { AssemblyAI } from 'assemblyai'

const groq     = new Groq({ apiKey: process.env.GROQ_API_KEY })
const assembly = new AssemblyAI({ apiKey: process.env.ASSEMBLYAI_API_KEY! })

export async function POST(req: NextRequest) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { meetingId, audioUrl, transcript: manualTranscript } = await req.json()

  try {
    let transcript = manualTranscript as string | null
    let detectedLanguage = 'en' // ── NEW: default language

    // ── Audio transcription with speaker diarization ──
    if (audioUrl && !transcript) {
      const result = await assembly.transcripts.transcribe({
        audio_url:         audioUrl,
        speaker_labels:    true,
        speakers_expected: 5,
        language_detection: true, // ── NEW: auto detect language
      })

      // ── NEW: save detected language ──
      detectedLanguage = result.language_code || 'en'
      console.log('Detected language:', detectedLanguage)

      // Build rich transcript with speaker labels
      if (result.utterances && result.utterances.length > 0) {
        transcript = result.utterances
          .map(u => `Speaker ${u.speaker}: ${u.text}`)
          .join('\n')
      } else {
        transcript = result.text || ''
      }
    }

    if (!transcript) {
      await supabase.from('meetings').update({ status: 'failed' }).eq('id', meetingId)
      return NextResponse.json({ error: 'No transcript' }, { status: 400 })
    }

    // ── NEW: get user preferred language from profile ──
    const { data: profile } = await supabase
      .from('profiles')
      .select('preferred_language')
      .eq('id', user.id)
      .single()

    const userLanguage = profile?.preferred_language || detectedLanguage || 'en'

    // ── AI Analysis ──────────────────────────────────
    const chat = await groq.chat.completions.create({
      model:       'llama-3.3-70b-versatile',
      temperature: 0.1,
      messages: [
        {
          role: 'system',
          // ── NEW: added language instruction to prompt ──
          content: `You are an expert meeting analyst. The meeting language is "${userLanguage}". 
Return ONLY valid JSON with no markdown, no backticks, no explanation.
Write the title and summary in "${userLanguage}" language if it is not English.
{
  "title": "concise meeting title max 8 words",
  "summary": "2-3 sentence executive summary",
  "action_items": [
    { "title": "action description", "assignee": "person name or null", "due_date": "YYYY-MM-DD or null" }
  ],
  "decisions": ["decision 1", "decision 2"],
  "participants": [
    { "name": "Full Name or Speaker A", "role": "their role or title if mentioned else null", "initials": "XX" }
  ],
  "topics": ["topic1", "topic2", "topic3"],
  "sentiment": "positive or neutral or negative",
  "duration_estimate": 30
}

IMPORTANT for participants:
- If transcript has "Speaker A:", "Speaker B:" etc, name them "Speaker A", "Speaker B"
- If real names are mentioned like "John:", use the real name
- Try to infer role from context (who is managing, who is designing, etc)`,
        },
        {
          role: 'user',
          content: `Analyze this meeting transcript:\n\n${transcript.slice(0, 12000)}`,
        },
      ],
    })

    const raw    = chat.choices[0].message.content || '{}'
    const parsed = JSON.parse(raw.replace(/```json|```/g, '').trim())

    // ── Save meeting ─────────────────────────────────
    await supabase.from('meetings').update({
      transcript,
      summary:           parsed.summary           || null,
      title:             parsed.title             || 'Untitled Meeting',
      duration_minutes:  parsed.duration_estimate || null,
      status:            'ready',
      detected_language: detectedLanguage, // ── NEW: save detected language
    }).eq('id', meetingId)

    // ── Save action items ────────────────────────────
    if (parsed.action_items?.length) {
      await supabase.from('action_items').insert(
        parsed.action_items.map((item: any) => ({
          meeting_id: meetingId,
          user_id:    user.id,
          title:      item.title,
          assignee:   item.assignee || null,
          due_date:   item.due_date || null,
        }))
      )
    }

    // ── Save decisions ───────────────────────────────
    if (parsed.decisions?.length) {
      await supabase.from('decisions').insert(
        parsed.decisions.map((content: string) => ({
          meeting_id: meetingId,
          user_id:    user.id,
          content,
        }))
      )
    }

    // ── Save participants ────────────────────────────
    if (parsed.participants?.length) {
      await supabase.from('participants').insert(
        parsed.participants.map((p: any) => ({
          meeting_id: meetingId,
          user_id:    user.id,
          name:       p.name,
          role:       p.role     || null,
          initials:   p.initials || p.name.slice(0, 2).toUpperCase(),
        }))
      )
    }

    // ── Save topics ──────────────────────────────────
    if (parsed.topics?.length) {
      await supabase.from('topics').insert(
        parsed.topics.map((t: string) => ({
          meeting_id: meetingId,
          user_id:    user.id,
          name:       t,
        }))
      )
    }

    return NextResponse.json({ success: true, language: detectedLanguage })

  } catch (err) {
    console.error('Processing error:', err)
    await supabase.from('meetings').update({ status: 'failed' }).eq('id', meetingId)
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}