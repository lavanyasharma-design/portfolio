/*
 * Sends a drawing from the play window (lavanya's paint) to Lavanya, anonymously (hers, 2026-12-17).
 * The page posts { image: 'data:image/png;base64,...', on: 'me' | 'paint' }; this mails it through Resend's
 * REST API as an attachment. Needs two settings in Vercel (Project, Settings, Environment Variables), never
 * in code: RESEND_API_KEY, and DRAWING_TO (the address the drawings go to). Optional DRAWING_FROM, once a
 * domain is verified in Resend; until then Resend's own test sender is used, which can only mail the
 * account's own address.
 * Nothing about the sender is kept or sent on: no name, no address, no IP in the mail.
 */

const MAX_BYTES = 3 * 1024 * 1024     // a 1400 px PNG of crayon is well under this
const PER_HOUR = 6                    // per visitor (by IP, held in memory only while this instance lives)
const seen = new Map()

function tooMany(ip) {
  const now = Date.now(), hour = 3600e3
  const list = (seen.get(ip) ?? []).filter((t) => now - t < hour)
  list.push(now)
  seen.set(ip, list)
  if (seen.size > 5000) seen.clear()
  return list.length > PER_HOUR
}

export default async function handler(req, res) {
  if (req.method !== 'POST') { res.setHeader('allow', 'POST'); return res.status(405).end() }
  const key = process.env.RESEND_API_KEY, to = process.env.DRAWING_TO
  if (!key || !to) return res.status(503).json({ error: 'not set up' })

  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'unknown'
  if (tooMany(ip)) return res.status(429).json({ error: 'slow down' })

  let body = req.body
  if (typeof body === 'string') { try { body = JSON.parse(body) } catch { body = null } }
  const image = body?.image
  const m = typeof image === 'string' && image.match(/^data:image\/png;base64,([A-Za-z0-9+/=]+)$/)
  if (!m) return res.status(400).json({ error: 'a PNG, please' })
  const png = Buffer.from(m[1], 'base64')
  // a real PNG, of a sensible size
  if (png.length > MAX_BYTES || png.length < 100 || png.readUInt32BE(0) !== 0x89504e47) return res.status(400).json({ error: 'a PNG, please' })

  const onHer = body?.on === 'me'
  const when = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: process.env.DRAWING_FROM || 'lavanya’s paint <onboarding@resend.dev>',
      to: [to],
      subject: onHer ? 'Someone drew on your portrait' : 'Someone drew you something',
      html: `<p>A visitor to your play page ${onHer ? 'drew on your portrait' : 'drew on a blank canvas'} and sent it over, ${when} IST.</p><p><img src="cid:drawing" alt="their drawing" style="max-width:100%;border:1px solid #ddd;border-radius:8px"></p>`,
      attachments: [{ filename: 'drawing.png', content: m[1], content_id: 'drawing' }],
    }),
  })
  if (!r.ok) return res.status(502).json({ error: 'mail failed' })
  return res.status(200).json({ ok: true })
}
