import { notFound } from 'next/navigation'
import { db, diagnosticSessions, gapResults, actionItems } from '@/lib/db'
import { eq } from 'drizzle-orm'
import ReportView from '@/components/report/ReportView'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ session_id: string }>
}) {
  return {
    title: 'AI Representation Diagnostic Report',
    description: 'Structural eligibility analysis for your Shopify store',
  }
}

export default async function ReportPage({
  params,
}: {
  params: Promise<{ session_id: string }>
}) {
  const { session_id } = await params

  const [session] = await db
    .select()
    .from(diagnosticSessions)
    .where(eq(diagnosticSessions.id, session_id))
    .limit(1)

  if (!session) notFound()

  const gaps = await db
    .select()
    .from(gapResults)
    .where(eq(gapResults.sessionId, session_id))

  const actions = await db
    .select()
    .from(actionItems)
    .where(eq(actionItems.sessionId, session_id))
    .orderBy(actionItems.priority)

  return <ReportView session={session} gaps={gaps} actions={actions} />
}
