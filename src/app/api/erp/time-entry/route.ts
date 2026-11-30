import { NextResponse } from 'next/server'
import type { ErpTimeEntryPayload, ErpTimeEntryReceipt } from '@/lib/erp/types'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<ErpTimeEntryPayload>
    const matterName = typeof body.matterName === 'string' ? body.matterName.trim() : ''
    const workSummary = typeof body.workSummary === 'string' ? body.workSummary.trim() : ''
    const durationMinutes = Number(body.durationMinutes)

    if (!matterName || !workSummary || !Number.isFinite(durationMinutes) || durationMinutes <= 0) {
      return NextResponse.json(
        { ok: false, message: 'Matter name, work summary, and positive duration are required.' },
        { status: 400 },
      )
    }

    const receipt: ErpTimeEntryReceipt = {
      id: `erp-te-${Date.now()}`,
      status: 'recorded',
      matterName,
      caseNumber: typeof body.caseNumber === 'string' ? body.caseNumber.trim() : undefined,
      durationMinutes: Math.round(durationMinutes),
      workSummary,
      billable: Boolean(body.billable ?? true),
      entryDate:
        typeof body.entryDate === 'string' && body.entryDate
          ? body.entryDate
          : new Date().toISOString().slice(0, 10),
      recordedAt: new Date().toISOString(),
    }

    return NextResponse.json({ ok: true, receipt })
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid time-entry payload.' }, { status: 400 })
  }
}
