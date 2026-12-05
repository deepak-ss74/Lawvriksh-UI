'use client'

import React, { useEffect, useState } from 'react'

export type OfficeReportIA = {
  iaNumber: string
  name: string
  status: string
  filingDate: string
  filedBy: string
}

export type OfficeReportData = {
  fil_no: string
  case_no: string
  badge?: string
  filingInfo?: string
  lastOrderSummary?: string
  statutoryInfo?: string
  prayer?: string
  ias: OfficeReportIA[]
  rawLines?: string[]
  fetchedAt?: string
}

export function OfficeReportSection({
  filNo,
  caseNumber,
}: {
  filNo?: string
  caseNumber?: string
}) {
  const [report, setReport] = useState<OfficeReportData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadOfficeReport(forceRefresh = false) {
    if (!filNo) return
    setLoading(true)
    setError(null)
    try {
      const credsRaw = window.localStorage.getItem('lawvriksh-erp-creds')
      const creds = credsRaw
        ? (JSON.parse(credsRaw) as { userId?: string; password?: string })
        : {}

      const res = await fetch('/api/erp/office-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fil_no: filNo,
          case_no: caseNumber || filNo,
          userId: creds.userId || '',
          password: creds.password || '',
          forceRefresh,
        }),
      })
      const payload = (await res.json()) as {
        ok?: boolean
        report?: OfficeReportData
        message?: string
      }
      if (!payload.ok || !payload.report) {
        setError(payload.message || 'Office Report not available for this case.')
      } else {
        setReport(payload.report)
      }
    } catch {
      setError('Could not load Office Report from ERP.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setReport(null)
    setError(null)
    if (filNo) {
      loadOfficeReport(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filNo])

  if (!filNo) {
    return (
      <div className="rounded-xl border border-dashed border-[#d6cfc4] bg-white p-6 text-center text-xs text-[#6f685d]">
        Link or import this matter from MPHC ERP to view its live Registry Office Report.
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-[#e4dfd5] bg-white p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#eee9df] pb-2.5">
        <div className="flex items-center gap-2">
          <h3 className="text-sm font-bold text-[#1a1714]">Office Report</h3>
          {report?.badge && (
            <span className="rounded-full bg-[#eef3f9] px-2.5 py-0.5 text-[10px] font-bold text-[#1e3a5f]">
              {report.badge}
            </span>
          )}
        </div>
        <button
          className="erp-btn-secondary"
          disabled={loading}
          onClick={() => loadOfficeReport(true)}
          type="button"
        >
          {loading ? 'Fetching...' : 'Refresh Office Report'}
        </button>
      </div>

      {loading && !report ? (
        <div className="py-6 text-center text-xs text-[#6f685d]">
          Fetching live Office Report from erp.mphc.gov.in...
        </div>
      ) : error && !report ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
          {error}
        </div>
      ) : report ? (
        <div className="space-y-3 text-xs text-[#1a1714]">
          {report.filingInfo && (
            <div>
              <span className="font-bold">1. Filing &amp; Counsel: </span>
              <span>{report.filingInfo}</span>
            </div>
          )}

          {report.lastOrderSummary && (
            <div className="rounded-lg bg-[#f4f8fc] px-3 py-2">
              <span className="font-bold text-[#1e3a5f]">2. Summary of Last Order: </span>
              <span>{report.lastOrderSummary}</span>
            </div>
          )}

          {report.statutoryInfo && (
            <div>
              <span className="font-bold">3. Statutory Info &amp; Defects: </span>
              <span>{report.statutoryInfo}</span>
            </div>
          )}

          {report.prayer && (
            <div>
              <span className="font-bold">4. Prayer: </span>
              <span>{report.prayer}</span>
            </div>
          )}

          {report.ias && report.ias.length > 0 && (
            <div>
              <div className="mb-1.5 font-bold">5. Interlocutory Applications ({report.ias.length})</div>
              <div className="overflow-x-auto rounded-lg border border-[#e4dfd5]">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#fbf8f2] text-[10px] uppercase text-[#6f685d]">
                    <tr>
                      <th className="px-3 py-2">IA Number</th>
                      <th className="px-3 py-2">Name of the IA</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Filing Date</th>
                      <th className="px-3 py-2">Filed By</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eee9df]">
                    {report.ias.map((ia, idx) => (
                      <tr key={`${ia.iaNumber}-${idx}`}>
                        <td className="px-3 py-2 font-semibold">{ia.iaNumber}</td>
                        <td className="px-3 py-2">{ia.name}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              ia.status.toLowerCase().includes('pending')
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-zinc-100 text-zinc-700'
                            }`}
                          >
                            {ia.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-[#6f685d]">{ia.filingDate}</td>
                        <td className="px-3 py-2 text-[#6f685d]">{ia.filedBy || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {!report.filingInfo && !report.prayer && report.ias.length === 0 && (
            <div className="text-[#6f685d]">
              {report.rawLines && report.rawLines.length > 0
                ? report.rawLines.map((l, i) => <p key={i}>{l}</p>)
                : 'No Office Report details published for this case on the portal yet.'}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
