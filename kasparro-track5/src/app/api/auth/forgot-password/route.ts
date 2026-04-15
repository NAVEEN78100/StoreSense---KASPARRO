export const runtime = 'nodejs'
import { NextRequest, NextResponse } from 'next/server'
import { db, users, passwordResetTokens } from '@/lib/db'
import { eq } from 'drizzle-orm'
import { randomBytes, createHash } from 'crypto'
import { randomUUID } from 'crypto'
import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)

export async function POST(req: NextRequest) {
  try {
    const { email } = await req.json()
    const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
    // Always return success — don't leak whether email exists
    if (!user) return NextResponse.json({ success: true })

    const rawToken = randomBytes(32).toString('hex')
    const tokenHash = createHash('sha256').update(rawToken).digest('hex')
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    await db.insert(passwordResetTokens).values({
      id: randomUUID(),
      userId: user.id,
      tokenHash,
      expiresAt,
      used: false,
    })

    const resetUrl = `${process.env.NEXT_PUBLIC_APP_URL}/auth/reset-password?token=${rawToken}`

    await resend.emails.send({
      from: 'noreply@yourdomain.com',
      to: email,
      subject: 'Reset your password — Kasparro Diagnostic',
      html: `<p>Click to reset your password: <a href="${resetUrl}">${resetUrl}</a></p><p>Expires in 1 hour.</p>`,
    })

    return NextResponse.json({ success: true })
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 })
  }
}
