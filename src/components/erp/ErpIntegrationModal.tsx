'use client'

import React, { useState } from 'react'
import type {
  ErpConnectResponse,
  ErpMatterMetadata,
  ErpRoleScope,
  ErpSyncOptions,
  ErpSyncedDocument,
} from '@/lib/erp/types'

type ErpIntegrationModalProps = {
  open: boolean
  onClose: () => void
  connected: boolean
  erpUrl: string
  userId: string
  lastSyncedAt: string | null
  syncOptions: ErpSyncOptions
  roleScope: ErpRoleScope
  syncedMattersCount: number
  syncedDocsCount: number
  onSyncSuccess: (payload: {
    erpUrl: string
    userId: string
    syncedAt: string
    syncOptions: ErpSyncOptions
    roleScope: ErpRoleScope
    matters: ErpMatterMetadata[]
    documents: ErpSyncedDocument[]
    isSample?: boolean
  }) => void
  onDisconnect: () => void
}

const SAMPLE_MPHC_MATTERS: ErpMatterMetadata[] = [
  {
    caseNumber: 'WP/14820/2026',
    matterName: 'MPHC WP 14820/2026 — Verma Infrastructure',
    court: 'High Court of MP (Jabalpur Bench)',
    nextHearingDate: '2026-12-08',
    stage: 'Arguments / Interim Relief',
    opposingParty: 'State of Madhya Pradesh & Ors.',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
  },
  {
    caseNumber: 'CRA/4192/2026',
    matterName: 'MPHC CRA 4192/2026 — Narmada Logistics',
    court: 'High Court of MP (Indore Bench)',
    nextHearingDate: '2026-12-14',
    stage: 'Admission & Stay Application',
    opposingParty: 'Commercial Tax Dept.',
    assignedRole: 'Assigned Associate',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
  },
]

const SAMPLE_MPHC_DOCUMENTS: ErpSyncedDocument[] = [
  {
    name: 'MPHC_WP_14820_2026_Order_Sheet.pdf',
    matter: 'MPHC WP 14820/2026 — Verma Infrastructure',
    detail: 'Synced from erp.mphc.gov.in • Certified Order',
    tone: 'accent',
    size: '412 KB',
    sourceUrl: 'https://erp.mphc.gov.in/',
  },
  {
    name: 'Cause_List_Notice_WP_14820.pdf',
    matter: 'MPHC WP 14820/2026 — Verma Infrastructure',
    detail: 'Synced from erp.mphc.gov.in • Cause List',
    tone: 'warm',
    size: '188 KB',
    sourceUrl: 'https://erp.mphc.gov.in/',
  },
  {
    name: 'CRA_4192_Stay_Petition_Copy.pdf',
    matter: 'MPHC CRA 4192/2026 — Narmada Logistics',
    detail: 'Synced from erp.mphc.gov.in • Petition',
    tone: 'neutral',
    size: '960 KB',
    sourceUrl: 'https://erp.mphc.gov.in/',
  },
]

export function ErpIntegrationModal({
  open,
  onClose,
  connected,
  erpUrl: initialUrl,
  userId: initialUserId,
  lastSyncedAt,
  syncOptions: initialSyncOptions,
  roleScope: initialRoleScope,
  syncedMattersCount,
  syncedDocsCount,
  onSyncSuccess,
  onDisconnect,
}: ErpIntegrationModalProps) {
  const [erpUrl, setErpUrl] = useState(initialUrl || 'https://erp.mphc.gov.in/login')
  const [userId, setUserId] = useState(initialUserId || '')
  const [password, setPassword] = useState('')
  const [syncOptions, setSyncOptions] = useState<ErpSyncOptions>(initialSyncOptions)
  const [roleScope, setRoleScope] = useState<ErpRoleScope>(initialRoleScope)
  const [loading, setLoading] = useState(false)
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error' | 'info'
    text: string
  } | null>(null)

  if (!open) return null

  async function handleConnect(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setStatusMessage(null)

    try {
      const res = await fetch('/api/erp/connect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          erpUrl,
          userId,
          password,
          syncOptions,
          roleScope,
        }),
      })
      const data = (await res.json()) as ErpConnectResponse

      if (!data.ok) {
        setStatusMessage({
          type: 'error',
          text: data.message || 'Unable to connect to ERP portal.',
        })
        return
      }

      setPassword('')
      setStatusMessage({
        type: 'success',
        text: data.message,
      })

      onSyncSuccess({
        erpUrl: data.erpUrl || erpUrl,
        userId: data.userId || userId,
        syncedAt: data.syncedAt || new Date().toISOString(),
        syncOptions,
        roleScope,
        matters: data.matters || [],
        documents: data.documents || [],
      })
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Network error while contacting the ERP connector.',
      })
    } finally {
      setLoading(false)
    }
  }

  function handleLoadSampleSync() {
    const filteredMatters =
      roleScope === 'associate'
        ? SAMPLE_MPHC_MATTERS.filter((m) => m.assignedRole === 'Assigned Associate')
        : SAMPLE_MPHC_MATTERS

    const allowedMatterNames = new Set(filteredMatters.map((m) => m.matterName))
    const filteredDocs = syncOptions.syncDocuments
      ? SAMPLE_MPHC_DOCUMENTS.filter((d) => allowedMatterNames.has(d.matter))
      : []

    onSyncSuccess({
      erpUrl,
      userId: userId || 'advocate@mphc-erp',
      syncedAt: new Date().toISOString(),
      syncOptions,
      roleScope,
      matters: syncOptions.syncMatters ? filteredMatters : [],
      documents: filteredDocs,
      isSample: true,
    })

    setStatusMessage({
      type: 'info',
      text: `Loaded sample MPHC ERP sync (${filteredMatters.length} matters, ${filteredDocs.length} documents) for workspace preview.`,
    })
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-[220] flex items-center justify-center bg-[#1a1917]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
    >
      <div className="max-h-[90vh] w-full max-w-[620px] overflow-y-auto rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-6 text-[#1a1917] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e4dfd5] pb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-[#a64927]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8c8273]">
                Firm Workspace • ERP &amp; Portal Connector
              </span>
            </div>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-[#1a1917]">
              Connect Your ERP System
            </h2>
            <p className="mt-1 text-xs text-[#6f685d]">
              Scrape and sync matters, hearing dates, and case documents from your firm or court ERP
              using your credentials. Passwords are used only for the server-side session and never saved.
            </p>
          </div>
          <button
            aria-label="Close ERP settings"
            className="rounded-lg border border-[#e4dfd5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4a4439] hover:bg-[#f0ece2]"
            onClick={onClose}
            type="button"
          >
            ✕
          </button>
        </div>

        {connected && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#d6cfc2] bg-white px-4 py-3 text-xs">
            <div>
              <div className="font-semibold text-[#1a1917]">
                Connected to <span className="text-[#a64927]">{initialUrl}</span>
              </div>
              <div className="mt-0.5 text-[#6f685d]">
                Account: {initialUserId || 'Authorized User'} • {syncedMattersCount} matters •{' '}
                {syncedDocsCount} documents
                {lastSyncedAt ? ` • Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
              </div>
            </div>
            <button
              className="rounded-lg border border-[#dc2626]/30 bg-[#dc2626]/5 px-3 py-1.5 font-medium text-[#dc2626] hover:bg-[#dc2626]/10"
              onClick={() => {
                onDisconnect()
                setStatusMessage({ type: 'info', text: 'Disconnected ERP integration.' })
              }}
              type="button"
            >
              Disconnect
            </button>
          </div>
        )}

        <form className="mt-4 space-y-4" onSubmit={handleConnect}>
          <div>
            <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-url">
              ERP Login URL
            </label>
            <input
              className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm text-[#1a1917] outline-none focus:border-[#a64927]"
              id="erp-url"
              onChange={(e) => setErpUrl(e.target.value)}
              placeholder="https://erp.mphc.gov.in/login"
              required
              type="url"
              value={erpUrl}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-userid">
                User ID / Email
              </label>
              <input
                autoComplete="off"
                className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm text-[#1a1917] outline-none focus:border-[#a64927]"
                id="erp-userid"
                onChange={(e) => setUserId(e.target.value)}
                placeholder="advocate@firm.in"
                required
                type="text"
                value={userId}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#38332b]" htmlFor="erp-password">
                Password
              </label>
              <input
                autoComplete="new-password"
                className="mt-1 w-full rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-sm text-[#1a1917] outline-none focus:border-[#a64927]"
                id="erp-password"
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                type="password"
                value={password}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#e4dfd5] bg-white p-3.5">
            <div className="text-xs font-semibold text-[#1a1917]">Sync Scope</div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.syncMatters}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, syncMatters: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>Matters &amp; Case Metadata</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.syncDocuments}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, syncDocuments: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>Case Documents &amp; Orders</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.syncHearings}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, syncHearings: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>Hearing Dates &amp; Milestones</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.enableTimeEntry}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, enableTimeEntry: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>1-Click Time Entry Push</span>
              </label>
            </div>
          </div>

          <div className="rounded-xl border border-[#e4dfd5] bg-white p-3.5">
            <div className="text-xs font-semibold text-[#1a1917]">Role &amp; Permission Mirroring</div>
            <div className="mt-2 flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={roleScope === 'firm-admin'}
                  name="erp-role-scope"
                  onChange={() => setRoleScope('firm-admin')}
                  type="radio"
                />
                <span>Firm Admin (All ERP Matters)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={roleScope === 'associate'}
                  name="erp-role-scope"
                  onChange={() => setRoleScope('associate')}
                  type="radio"
                />
                <span>Associate (Assigned Matters Only)</span>
              </label>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                statusMessage.type === 'error'
                  ? 'border-[#dc2626]/30 bg-[#dc2626]/5 text-[#b91c1c]'
                  : statusMessage.type === 'success'
                    ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800'
                    : 'border-[#a64927]/30 bg-[#a64927]/5 text-[#7c341a]'
              }`}
            >
              {statusMessage.text}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              className="rounded-xl border border-[#ddd7cd] bg-white px-3.5 py-2 text-xs font-medium text-[#38332b] hover:bg-[#f0ece2]"
              onClick={handleLoadSampleSync}
              type="button"
            >
              Load Sample MPHC ERP Sync (Preview)
            </button>
            <div className="flex items-center gap-2">
              <button
                className="rounded-xl border border-[#ddd7cd] bg-white px-4 py-2 text-xs font-medium text-[#4a4439] hover:bg-[#f0ece2]"
                onClick={onClose}
                type="button"
              >
                Cancel
              </button>
              <button
                className="rounded-xl bg-[#a64927] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8d3c1f] disabled:opacity-60"
                disabled={loading}
                type="submit"
              >
                {loading ? 'Scraping ERP...' : 'Connect & Scrape Now'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
