'use client'

import React, { useEffect, useState } from 'react'
import type { ErpMatterMetadata, ErpTimeEntryReceipt } from '@/lib/erp/types'

type ErpTimeEntryModalProps = {
  open: boolean
  onClose: () => void
  matterName: string
  erpMeta?: ErpMatterMetadata
  erpUrl: string
  defaultSummary?: string
  recentEntries: ErpTimeEntryReceipt[]
  onEntryRecorded: (receipt: ErpTimeEntryReceipt) => void
}

export function ErpTimeEntryModal({
  open,
  onClose,
  matterName,
  erpMeta,
  erpUrl,
  defaultSummary,
  recentEntries,
  onEntryRecorded,
}: ErpTimeEntryModalProps) {
  const [durationMinutes, setDurationMinutes] = useState(30)
  const [billable, setBillable] = useState(true)
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [workSummary, setWorkSummary] = useState(defaultSummary || '')
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setWorkSummary(
        defaultSummary ||
          `Legal research and case preparation for ${matterName}${erpMeta?.caseNumber ? ` (${erpMeta.caseNumber})` : ''}.`,
      )
      setFeedback(null)
    }
  }, [open, matterName, erpMeta?.caseNumber, defaultSummary])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setFeedback(null)
    try {
      const res = await fetch('/api/erp/time-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          erpUrl,
          matterName,
          caseNumber: erpMeta?.caseNumber,
          durationMinutes,
          workSummary,
          billable,
          entryDate,
        }),
      })
      const data = (await res.json()) as {
        ok: boolean
        message?: string
        receipt?: ErpTimeEntryReceipt
      }
      if (!data.ok || !data.receipt) {
        setFeedback(data.message || 'Could not log time entry.')
        return
      }
      onEntryRecorded(data.receipt)
      setFeedback(`Logged ${data.receipt.durationMinutes} min to ERP (${data.receipt.id}).`)
    } catch {
      setFeedback('Network error while logging ERP time entry.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-[220] flex items-center justify-center bg-[#1a1917]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
    >
      <div className="max-h-[90vh] w-full max-w-[520px] overflow-y-auto rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-6 text-[#1a1917] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e4dfd5] pb-3.5">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#a64927]">
              ERP Billing &amp; Timekeeping
            </span>
            <h2 className="mt-0.5 text-lg font-semibold text-[#1a1917]">
              Log Work to ERP
            </h2>
            <p className="mt-0.5 text-xs text-[#6f685d]">
              {matterName}
              {erpMeta?.caseNumber ? ` • ${erpMeta.caseNumber}` : ''}
            </p>
          </div>
          <button
            aria-label="Close time entry modal"
            className="rounded-lg border border-[#e4dfd5] bg-white px-2.5 py-1 text-xs text-[#4a4439] hover:bg-[#f0ece2]"
            onClick={onClose}
            type="button"
          >
            ✕
          </button>
        </div>

        <form className="mt-4 space-y-3.5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-duration">
                Duration (minutes)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm outline-none focus:border-[#a64927]"
                id="erp-duration"
                min={1}
                onChange={(e) => setDurationMinutes(Number(e.target.value) || 15)}
                required
                type="number"
                value={durationMinutes}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-date">
                Date
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm outline-none focus:border-[#a64927]"
                id="erp-date"
                onChange={(e) => setEntryDate(e.target.value)}
                required
                type="date"
                value={entryDate}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-summary">
              Work Narrative
            </label>
            <textarea
              className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm outline-none focus:border-[#a64927]"
              id="erp-summary"
              onChange={(e) => setWorkSummary(e.target.value)}
              required
              rows={3}
              value={workSummary}
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-[#38332b]">
            <input
              checked={billable}
              onChange={(e) => setBillable(e.target.checked)}
              type="checkbox"
            />
            <span>Mark as billable time entry</span>
          </label>

          {feedback && (
            <div className="rounded-xl border border-[#a64927]/30 bg-[#a64927]/5 px-3 py-2 text-xs text-[#7c341a]">
              {feedback}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              className="rounded-xl border border-[#ddd7cd] bg-white px-4 py-2 text-xs font-medium text-[#4a4439] hover:bg-[#f0ece2]"
              onClick={onClose}
              type="button"
            >
              Close
            </button>
            <button
              className="rounded-xl bg-[#a64927] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8d3c1f] disabled:opacity-60"
              disabled={submitting}
              type="submit"
            >
              {submitting ? 'Logging...' : 'Push to ERP'}
            </button>
          </div>
        </form>

        {recentEntries.length > 0 && (
          <div className="mt-4 border-t border-[#e4dfd5] pt-3">
            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#8c8273]">
              Recent ERP Time Entries
            </div>
            <div className="mt-2 space-y-1.5">
              {recentEntries.slice(0, 3).map((entry) => (
                <div
                  className="flex items-center justify-between rounded-lg border border-[#e4dfd5] bg-white px-3 py-2 text-xs"
                  key={entry.id}
                >
                  <span className="truncate pr-2 text-[#38332b]">{entry.workSummary}</span>
                  <span className="shrink-0 font-semibold text-[#a64927]">
                    {entry.durationMinutes}m
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
