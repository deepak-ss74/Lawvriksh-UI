'use client'

import React, { useMemo, useState } from 'react'
import type { ErpCaseUpdate, ErpMatterMetadata } from '@/lib/erp/types'

export type StandaloneTrackedCase = ErpCaseUpdate & {
  cnrNumber?: string
  hearingDate?: string
  hearingStatement?: string
  sourceType?: 'cnr' | 'erp'
}

type GlobalCaseTrackingWorkspaceProps = {
  connected: boolean
  matters: string[]
  updates: StandaloneTrackedCase[]
  autoSyncedCases: string[]
  importedMattersMap: Record<string, ErpMatterMetadata>
  onAddTrackedCase: (entry: StandaloneTrackedCase) => void
  onOpenErpManagement: () => void
  onOpenMatterTracking: (matterName: string) => void
}

export function GlobalCaseTrackingWorkspace({
  connected,
  matters,
  updates,
  autoSyncedCases,
  importedMattersMap,
  onAddTrackedCase,
  onOpenErpManagement,
  onOpenMatterTracking,
}: GlobalCaseTrackingWorkspaceProps) {
  const [search, setSearch] = useState('')
  const [benchFilter, setBenchFilter] = useState('All')
  const [sourceFilter, setSourceFilter] = useState<'all' | 'cnr' | 'erp'>('all')
  const [showAddForm, setShowAddForm] = useState(false)
  const [newMatterName, setNewMatterName] = useState(matters[0] || '')
  const [newCnrOrFileNo, setNewCnrOrFileNo] = useState('')
  const [newCourtBench, setNewCourtBench] = useState('Commercial Court / eCourts')
  const [newHearingDate, setNewHearingDate] = useState('2026-12-15')
  const [oneDayEarlierIds, setOneDayEarlierIds] = useState<string[]>(() => updates.map((u) => u.id))
  const [sentLog, setSentLog] = useState<Record<string, string>>({})

  const benches = useMemo(() => {
    const set = new Set<string>(['All'])
    updates.forEach((u) => u.bench && set.add(u.bench))
    return Array.from(set)
  }, [updates])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return updates.filter((u) => {
      const src = u.sourceType || 'erp'
      if (sourceFilter !== 'all' && src !== sourceFilter) return false
      const matchesBench = benchFilter === 'All' || u.bench === benchFilter
      const matchesSearch =
        !q ||
        u.caseNumber.toLowerCase().includes(q) ||
        (u.cnrNumber || '').toLowerCase().includes(q) ||
        u.matterName.toLowerCase().includes(q) ||
        u.title.toLowerCase().includes(q)
      return matchesBench && matchesSearch
    })
  }, [updates, benchFilter, sourceFilter, search])

  function buildClientMessage(u: StandaloneTrackedCase, remindOneDayEarlier: boolean) {
    const reminderNote = remindOneDayEarlier
      ? 'Reminder scheduled: 1 day prior to the hearing date.'
      : 'Immediate case status update.'
    const cnrPart = u.cnrNumber ? ` | CNR: ${u.cnrNumber}` : ''
    const hearingPart = u.hearingDate ? ` | Next Hearing: ${u.hearingDate}` : ''
    return `Case Update — ${u.matterName} (${u.caseNumber}${cnrPart}, ${u.bench}${hearingPart}): ${u.title}. ${u.detail} [${reminderNote}]`
  }

  function handleSendWhatsApp(u: StandaloneTrackedCase) {
    const remindEarlier = oneDayEarlierIds.includes(u.id)
    const text = encodeURIComponent(buildClientMessage(u, remindEarlier))
    window.open(`https://wa.me/?text=${text}`, '_blank', 'noopener,noreferrer')
    setSentLog((prev) => ({
      ...prev,
      [u.id]: remindEarlier ? 'Sent to WhatsApp (1-day earlier reminder)' : 'Sent to WhatsApp',
    }))
  }

  function handleSendClient(u: StandaloneTrackedCase) {
    const remindEarlier = oneDayEarlierIds.includes(u.id)
    const msg = buildClientMessage(u, remindEarlier)
    if (navigator.clipboard) {
      navigator.clipboard.writeText(msg).catch(() => {})
    }
    setSentLog((prev) => ({
      ...prev,
      [u.id]: remindEarlier
        ? 'Client alert queued (1 day earlier)'
        : 'Client update copied & queued',
    }))
  }

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!newCnrOrFileNo.trim()) return
    const targetMatter = newMatterName.trim() || 'Tracked Matter'
    const id = `cnr-${Date.now()}`
    onAddTrackedCase({
      id,
      caseNumber: newCnrOrFileNo.trim(),
      cnrNumber: newCnrOrFileNo.trim().toUpperCase(),
      matterName: targetMatter,
      bench: newCourtBench.trim() || 'eCourts',
      updateType: 'hearing',
      title: `Case Tracker Enabled (${newCnrOrFileNo.trim().toUpperCase()})`,
      detail: `Tracking hearing dates, order PDFs, and daily case statements for ${targetMatter}.`,
      hearingDate: newHearingDate,
      hearingStatement: 'Awaiting next court order / cause-list statement.',
      timestamp: 'Just now',
      sourceType: 'cnr',
    })
    setOneDayEarlierIds((prev) => [...prev, id])
    setNewCnrOrFileNo('')
    setShowAddForm(false)
  }

  return (
    <div className="erp-mgmt-workspace">
      <div className="erp-mgmt-compact-title">
        <div>
          <h1>Case Tracking</h1>
          <p>
            Independent court &amp; CNR case tracker — monitor hearing dates, order PDFs, and
            hearing statements across Matters{connected ? ' (including synced ERP cases)' : ''}.
          </p>
        </div>
        <div className="erp-mgmt-header-actions">
          <button
            className="erp-btn-secondary"
            onClick={onOpenErpManagement}
            type="button"
          >
            ERP Management
          </button>
          <button
            className="erp-btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
            type="button"
          >
            {showAddForm ? 'Close' : '+ Track by CNR / File No.'}
          </button>
        </div>
      </div>

      {showAddForm && (
        <form className="erp-mgmt-header-card" onSubmit={handleAddSubmit} style={{ gap: 12 }}>
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="block text-[11px] font-semibold text-[#5a5348]" htmlFor="ct-matter">
                Matter
              </label>
              <select
                className="erp-mgmt-select mt-1 w-full"
                id="ct-matter"
                onChange={(e) => setNewMatterName(e.target.value)}
                value={newMatterName}
              >
                {matters.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#5a5348]" htmlFor="ct-cnr">
                CNR or Case File Number
              </label>
              <input
                className="erp-mgmt-search mt-1 w-full"
                id="ct-cnr"
                onChange={(e) => setNewCnrOrFileNo(e.target.value)}
                placeholder="e.g. MPJB01-014820-2026"
                required
                style={{ minWidth: 0 }}
                type="text"
                value={newCnrOrFileNo}
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-[#5a5348]" htmlFor="ct-bench">
                Court / Bench
              </label>
              <input
                className="erp-mgmt-search mt-1 w-full"
                id="ct-bench"
                onChange={(e) => setNewCourtBench(e.target.value)}
                placeholder="e.g. Bhopal Bench"
                style={{ minWidth: 0 }}
                type="text"
                value={newCourtBench}
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="block text-[11px] font-semibold text-[#5a5348]" htmlFor="ct-date">
                  Next Hearing
                </label>
                <input
                  className="erp-mgmt-search mt-1 w-full"
                  id="ct-date"
                  onChange={(e) => setNewHearingDate(e.target.value)}
                  style={{ minWidth: 0 }}
                  type="date"
                  value={newHearingDate}
                />
              </div>
              <button className="erp-btn-primary" type="submit">
                Enable Tracker
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="erp-mgmt-toolbar">
        <div className="erp-mgmt-tabs">
          <button
            className={sourceFilter === 'all' ? 'active' : ''}
            onClick={() => setSourceFilter('all')}
            type="button"
          >
            All Tracked <span>{updates.length}</span>
          </button>
          <button
            className={sourceFilter === 'cnr' ? 'active' : ''}
            onClick={() => setSourceFilter('cnr')}
            type="button"
          >
            CNR / Court Tracker <span>{updates.filter((u) => (u.sourceType || 'erp') === 'cnr').length}</span>
          </button>
          <button
            className={sourceFilter === 'erp' ? 'active' : ''}
            onClick={() => setSourceFilter('erp')}
            type="button"
          >
            ERP Synced <span>{updates.filter((u) => (u.sourceType || 'erp') === 'erp').length}</span>
          </button>
        </div>

        <div className="erp-mgmt-filters">
          <input
            className="erp-mgmt-search"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search CNR, case file no., matter..."
            type="search"
            value={search}
          />
          <select
            aria-label="Filter updates by bench"
            className="erp-mgmt-select"
            onChange={(e) => setBenchFilter(e.target.value)}
            value={benchFilter}
          >
            {benches.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Courts / Benches' : b}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="case-tracking-grid">
        {filtered.map((u) => {
          const isAuto = autoSyncedCases.includes(u.caseNumber)
          const remindEarlier = oneDayEarlierIds.includes(u.id)
          const isImported = Boolean(importedMattersMap[u.matterName]) || matters.includes(u.matterName)
          return (
            <div className="case-tracking-card" key={u.id}>
              <div className="erp-update-top">
                <div className="erp-update-badges">
                  <span className={`erp-type-pill ${u.updateType}`}>
                    {u.sourceType === 'cnr' ? 'CNR TRACKER' : u.updateType.toUpperCase()}
                  </span>
                  <span className="erp-case-no">{u.cnrNumber || u.caseNumber}</span>
                  <span className="erp-bench-pill">{u.bench}</span>
                </div>
                <span className="erp-muted">{u.timestamp}</span>
              </div>

              <div className="case-tracking-card-body">
                <div className="case-tracking-matter-name">{u.matterName}</div>
                <h4>{u.title}</h4>
                <p>{u.detail}</p>
                {u.hearingDate && (
                  <p style={{ marginTop: 6 }}>
                    <strong>Next Hearing:</strong> {u.hearingDate}
                  </p>
                )}
                {u.hearingStatement && (
                  <p style={{ marginTop: 4 }}>
                    <strong>Hearing Statement:</strong> {u.hearingStatement}
                  </p>
                )}
                {u.pdfName && (
                  <div style={{ marginTop: 6 }}>
                    <span className="erp-order-badge">{u.pdfName}</span>
                  </div>
                )}
              </div>

              <div className="case-tracking-meta-row">
                <span className={`erp-mini-btn ${isAuto ? 'is-active' : ''}`} style={{ cursor: 'default' }}>
                  {u.sourceType === 'cnr'
                    ? 'Court Tracker Active'
                    : isAuto
                      ? 'Automatically Sync'
                      : 'Manually Sync'}
                </span>
                <label className="case-tracking-reminder-check">
                  <input
                    checked={remindEarlier}
                    onChange={() =>
                      setOneDayEarlierIds((prev) =>
                        prev.includes(u.id) ? prev.filter((id) => id !== u.id) : [...prev, u.id],
                      )
                    }
                    type="checkbox"
                  />
                  <span>Send 1 day earlier</span>
                </label>
              </div>

              <div className="case-tracking-actions">
                <button
                  className="erp-mini-btn accent"
                  onClick={() => handleSendWhatsApp(u)}
                  type="button"
                >
                  Send to WhatsApp
                </button>
                <button
                  className="erp-mini-btn"
                  onClick={() => handleSendClient(u)}
                  type="button"
                >
                  Send to Client
                </button>
                {isImported && (
                  <button
                    className="erp-mini-btn"
                    onClick={() => onOpenMatterTracking(u.matterName)}
                    type="button"
                  >
                    Matter View →
                  </button>
                )}
              </div>

              {sentLog[u.id] && (
                <div className="case-tracking-sent-note">{sentLog[u.id]}</div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
