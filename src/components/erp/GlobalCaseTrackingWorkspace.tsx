'use client'

import React, { useMemo, useState } from 'react'
import type {
  ErpCaseRecord,
  ErpCaseUpdate,
  ErpCauseListItem,
  ErpMatterMetadata,
} from '@/lib/erp/types'
import { OfficeReportSection } from './OfficeReportSection'

export type StandaloneTrackedCase = ErpCaseUpdate & {
  cnrNumber?: string
  hearingDate?: string
  hearingStatement?: string
  sourceType?: 'cnr' | 'erp'
}

type TrackerDoc = {
  name: string
  matter: string
  detail: string
  size: string
  sourceUrl?: string
}

type CauseList7dEntry = {
  id: string
  filNo: string
  serialNo: string
  caseNumber: string
  caseTitle: string
  court: string
  bench: string
  hearingDate: string
  stage: string
  officeReportAvailable?: boolean
  orderDocs?: { name: string; detail: string; size: string; sourceUrl?: string; date?: string }[]
}

type GlobalCaseTrackingWorkspaceProps = {
  connected: boolean
  matters: string[]
  updates: StandaloneTrackedCase[]
  autoSyncedCases: string[]
  importedMattersMap: Record<string, ErpMatterMetadata>
  causeList?: ErpCauseListItem[]
  myCases?: ErpCaseRecord[]
  documents?: TrackerDoc[]
  onAddTrackedCase: (entry: StandaloneTrackedCase) => void
  onToggleTrackCase?: (caseNumber: string) => void
  onAddMatterFromCauseList?: (entry: CauseList7dEntry, partyName: string) => void
  onOpenErpManagement: () => void
  onOpenMatterTracking: (matterName: string) => void
  onOpenPdf?: (doc: { name: string; matter: string; detail: string; sourceUrl?: string }) => void
}

type UnifiedCase = {
  id: string
  caseNumber: string
  title: string
  matterName: string
  court: string
  bench: string
  stage: string
  nextDate: string | null // YYYY-MM-DD or null
  isDisposed: boolean
  causeListMatch?: ErpCauseListItem
  petitioner: string
  respondent: string
  sourceType: 'erp' | 'cnr'
  cnrNumber?: string
  documents: TrackerDoc[]
  updates: StandaloneTrackedCase[]
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
const SHORT_MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function toIsoDate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function isIsoDate(val?: string | null): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val))
}

function splitParties(matterName: string, opposingParty?: string): { petitioner: string; respondent: string } {
  const raw = matterName.includes('—') ? matterName.split('—').slice(1).join('—').trim() : matterName
  const vsParts = raw.split(/\s+(?:vs\.?|v\/s|versus|v\.?)\s+/i)
  if (vsParts.length >= 2 && vsParts[0].trim() && vsParts[1].trim()) {
    return { petitioner: vsParts[0].trim(), respondent: vsParts.slice(1).join(' vs ').trim() }
  }
  return { petitioner: raw || 'Petitioner', respondent: opposingParty || 'Respondent' }
}

function formatDayHeading(iso: string, todayIso: string): { main: string; sub: string; badgeDay: string; badgeMon: string } {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const [ty, tm, td] = todayIso.split('-').map(Number)
  const todayDt = new Date(ty, tm - 1, td)
  const diffDays = Math.round((dt.getTime() - todayDt.getTime()) / 86_400_000)

  const fullDay = `${WEEKDAYS[dt.getDay()]}, ${d} ${MONTH_NAMES[m - 1]}`
  let main = fullDay
  let sub = ''
  if (diffDays === 0) {
    main = 'Today'
    sub = fullDay
  } else if (diffDays === 1) {
    main = 'Tomorrow'
    sub = fullDay
  } else if (diffDays > 1) {
    sub = `in ${diffDays} days`
  } else {
    sub = `${Math.abs(diffDays)} days ago`
  }
  return {
    main,
    sub,
    badgeDay: String(d),
    badgeMon: SHORT_MONTHS[m - 1],
  }
}

function formatShortDate(iso: string | null): string {
  if (!iso) return 'No date'
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return `${SHORT_DAYS[dt.getDay()]}, ${d} ${MONTH_NAMES[m - 1].slice(0, 3)} ${y}`
}

function normalizeCaseKey(raw?: string): string {
  const s = (raw || '').trim().toUpperCase().replace(/^(IND|JBP|GWL)\//, '')
  const parts = s.split(/[\/\-]+/).filter(Boolean)
  if (parts.length === 3) {
    return `${parts[0]}-${String(Number(parts[1]) || parts[1])}-${parts[2]}`
  }
  return s.replace(/\//g, '-')
}

export function GlobalCaseTrackingWorkspace({
  connected,
  matters,
  updates,
  autoSyncedCases,
  importedMattersMap,
  causeList = [],
  myCases = [],
  documents = [],
  onAddTrackedCase,
  onToggleTrackCase,
  onAddMatterFromCauseList,
  onOpenErpManagement,
  onOpenMatterTracking,
  onOpenPdf,
}: GlobalCaseTrackingWorkspaceProps) {
  const todayIso = useMemo(() => toIsoDate(new Date()), [])
  const [calMonth, setCalMonth] = useState(() => {
    const now = new Date()
    return new Date(now.getFullYear(), now.getMonth(), 1)
  })
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [quickFilter, setQuickFilter] = useState<'all' | 'today' | 'next7' | 'nodate' | 'disposed' | 'display'>('all')
  const [activeTab, setActiveTab] = useState<'ecauselist' | 'mycases'>('ecauselist')
  const [search, setSearch] = useState('')
  const [benchFilter, setBenchFilter] = useState('All')
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null)
  const [detailTab, setDetailTab] = useState<'orders' | 'office_report' | 'history' | 'documents'>('orders')
  const [clDaysMap, setClDaysMap] = useState<Record<string, CauseList7dEntry[]>>({})
  const [clLoading, setClLoading] = useState(false)
  const [clOfficeReportModal, setClOfficeReportModal] = useState<{ filNo: string; caseNumber: string } | null>(null)

  async function fetchCauseListDays(opts?: { targetDate?: string; forceRefresh?: boolean }) {
    setClLoading(true)
    try {
      const credsRaw = window.localStorage.getItem('lawvriksh-erp-creds')
      const creds = credsRaw
        ? (JSON.parse(credsRaw) as { userId?: string; password?: string })
        : {}
      const res = await fetch('/api/erp/cause-list', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: creds.userId || '',
          password: creds.password || '',
          targetDate: opts?.targetDate || '',
          forceRefresh: Boolean(opts?.forceRefresh),
        }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        days?: Record<string, CauseList7dEntry[]>
        targetDate?: string
        targetItems?: CauseList7dEntry[]
      }
      if (data.ok) {
        if (data.targetDate && Array.isArray(data.targetItems)) {
          setClDaysMap((prev) => ({ ...(data.days || prev), [data.targetDate!]: data.targetItems! }))
        } else if (data.days) {
          setClDaysMap(data.days)
        }
      }
    } catch {
      // ignore network error
    } finally {
      setClLoading(false)
    }
  }

  React.useEffect(() => {
    fetchCauseListDays()
  }, [])

  // Add CNR form
  const [showAddForm, setShowAddForm] = useState(false)
  const [newMatterName, setNewMatterName] = useState(matters[0] || '')
  const [newCnrOrFileNo, setNewCnrOrFileNo] = useState('')
  const [newCourtBench, setNewCourtBench] = useState('High Court of Madhya Pradesh')
  const [newHearingDate, setNewHearingDate] = useState(todayIso)

  const [reminderIds, setReminderIds] = useState<string[]>([])
  const [sentLog, setSentLog] = useState<Record<string, string>>({})

  // Build unified case list ONLY from imported+tracked ERP matters and manual CNR cases
  const unifiedCases = useMemo<UnifiedCase[]>(() => {
    const clByCaseNo = new Map<string, ErpCauseListItem>()
    causeList.forEach((cl) => {
      clByCaseNo.set(cl.caseNumber, cl)
      clByCaseNo.set(normalizeCaseKey(cl.caseNumber), cl)
    })

    const importedCaseNos = new Set(
      Object.values(importedMattersMap).map((m) => m.caseNumber),
    )
    const trackedSet = new Set(autoSyncedCases)

    const docsByMatter = new Map<string, TrackerDoc[]>()
    documents.forEach((d) => {
      const arr = docsByMatter.get(d.matter) || []
      arr.push(d)
      docsByMatter.set(d.matter, arr)
    })

    const updatesByCaseNo = new Map<string, StandaloneTrackedCase[]>()
    updates.forEach((u) => {
      const arr = updatesByCaseNo.get(u.caseNumber) || []
      arr.push(u)
      updatesByCaseNo.set(u.caseNumber, arr)
    })

    const map = new Map<string, UnifiedCase>()

    // 1. Add ONLY imported & tracked ERP myCases
    for (const c of myCases) {
      const isImported = Boolean(importedMattersMap[c.matterName]) || importedCaseNos.has(c.caseNumber)
      const isTracked = trackedSet.has(c.caseNumber)
      if (!isImported || !isTracked) continue
      const cl = clByCaseNo.get(c.caseNumber) || clByCaseNo.get(normalizeCaseKey(c.caseNumber))
      const nextDate = cl && isIsoDate(cl.hearingDate)
        ? cl.hearingDate
        : isIsoDate(c.nextHearingDate)
          ? c.nextHearingDate
          : null
      const { petitioner, respondent } = splitParties(c.matterName, c.opposingParty)
      const mergedDocs = [
        ...(c.documents || []).map((d) => ({
          name: d.name,
          matter: d.matter,
          detail: d.detail,
          size: d.size || 'ERP PDF',
          sourceUrl: d.sourceUrl,
        })),
        ...(docsByMatter.get(c.matterName) || []),
      ]
      const seenDocNames = new Set<string>()
      const uniqueDocs = mergedDocs.filter((d) => {
        if (seenDocNames.has(d.name)) return false
        seenDocNames.add(d.name)
        return true
      })

      map.set(c.caseNumber, {
        id: c.id,
        caseNumber: c.caseNumber,
        title: `${petitioner} vs ${respondent}`,
        matterName: c.matterName,
        court: c.court || 'High Court of Madhya Pradesh',
        bench: cl?.bench || c.bench || 'MP High Court',
        stage: c.stage || 'Pending',
        nextDate,
        isDisposed: (c.stage || '').toLowerCase().includes('disposed'),
        causeListMatch: cl,
        petitioner,
        respondent,
        sourceType: 'erp',
        documents: uniqueDocs,
        updates: updatesByCaseNo.get(c.caseNumber) || [],
      })
    }

    // 2. Add standalone CNR entries (or imported+tracked ERP updates not in myCases)
    for (const u of updates) {
      if (map.has(u.caseNumber)) continue
      const isCnr = u.sourceType === 'cnr'
      const isImportedTracked =
        (Boolean(importedMattersMap[u.matterName]) || importedCaseNos.has(u.caseNumber)) &&
        trackedSet.has(u.caseNumber)
      if (!isCnr && !isImportedTracked) continue
      const cl = clByCaseNo.get(u.caseNumber) || clByCaseNo.get(normalizeCaseKey(u.caseNumber))
      const nextDate = cl && isIsoDate(cl.hearingDate)
        ? cl.hearingDate
        : isIsoDate(u.hearingDate)
          ? u.hearingDate
          : null
      const { petitioner, respondent } = splitParties(u.matterName)
      map.set(u.caseNumber, {
        id: u.id,
        caseNumber: u.caseNumber,
        title: `${petitioner} vs ${respondent}`,
        matterName: u.matterName,
        court: 'Court / eCourts',
        bench: cl?.bench || u.bench || 'Bench',
        stage: u.hearingStatement || u.title,
        nextDate,
        isDisposed: false,
        causeListMatch: cl,
        petitioner,
        respondent,
        sourceType: u.sourceType || 'cnr',
        cnrNumber: u.cnrNumber,
        documents: docsByMatter.get(u.matterName) || [],
        updates: updatesByCaseNo.get(u.caseNumber) || [u],
      })
    }

    return Array.from(map.values())
  }, [myCases, updates, causeList, documents])

  // Counts for calendar & left rail
  const dateCounts = useMemo(() => {
    const counts: Record<string, number> = {}
    if (activeTab === 'ecauselist') {
      Object.entries(clDaysMap).forEach(([iso, arr]) => {
        if (arr.length > 0) counts[iso] = arr.length
      })
    } else {
      unifiedCases.forEach((c) => {
        if (c.nextDate) counts[c.nextDate] = (counts[c.nextDate] || 0) + 1
      })
    }
    return counts
  }, [activeTab, clDaysMap, unifiedCases])

  const summaryCounts = useMemo(() => {
    const [ty, tm, td] = todayIso.split('-').map(Number)
    const todayDt = new Date(ty, tm - 1, td)
    const next7Iso = toIsoDate(new Date(todayDt.getTime() + 7 * 86_400_000))

    let today = 0
    let next7 = 0
    let noDate = 0
    let disposed = 0
    let displayToday = 0

    unifiedCases.forEach((c) => {
      if (c.isDisposed) disposed += 1
      if (c.causeListMatch && c.causeListMatch.hearingDate === todayIso) displayToday += 1
      if (!c.nextDate) {
        if (!c.isDisposed) noDate += 1
      } else {
        if (c.nextDate === todayIso) today += 1
        if (c.nextDate >= todayIso && c.nextDate <= next7Iso) next7 += 1
      }
    })
    return { today, next7, noDate, disposed, displayToday }
  }, [unifiedCases, todayIso])

  const benches = useMemo(() => {
    const set = new Set<string>(['All'])
    unifiedCases.forEach((c) => c.bench && set.add(c.bench))
    return Array.from(set)
  }, [unifiedCases])

  const filteredCases = useMemo(() => {
    const [ty, tm, td] = todayIso.split('-').map(Number)
    const todayDt = new Date(ty, tm - 1, td)
    const next7Iso = toIsoDate(new Date(todayDt.getTime() + 7 * 86_400_000))
    const q = search.trim().toLowerCase()

    return unifiedCases.filter((c) => {
      if (selectedDate && c.nextDate !== selectedDate) return false
      if (quickFilter === 'today' && c.nextDate !== todayIso) return false
      if (quickFilter === 'next7' && (!c.nextDate || c.nextDate < todayIso || c.nextDate > next7Iso)) return false
      if (quickFilter === 'nodate' && (c.nextDate || c.isDisposed)) return false
      if (quickFilter === 'disposed' && !c.isDisposed) return false
      if (quickFilter === 'display' && !c.causeListMatch) return false
      if (benchFilter !== 'All' && c.bench !== benchFilter) return false
      if (q) {
        const hay = `${c.caseNumber} ${c.title} ${c.matterName} ${c.bench} ${c.cnrNumber || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [unifiedCases, selectedDate, quickFilter, benchFilter, search, todayIso])

  // Group upcoming/dated hearings by date for the Hearings tab
  const groupedHearings = useMemo(() => {
    const dated = filteredCases
      .filter((c) => Boolean(c.nextDate))
      .sort((a, b) => (a.nextDate || '').localeCompare(b.nextDate || ''))

    // Default Hearings view shows today & upcoming first (unless user clicked a past date)
    const relevant = selectedDate
      ? dated
      : dated.filter((c) => (c.nextDate || '') >= todayIso)

    const groups: { date: string; items: UnifiedCase[] }[] = []
    for (const item of relevant) {
      const dt = item.nextDate!
      const last = groups[groups.length - 1]
      if (last && last.date === dt) {
        last.items.push(item)
      } else {
        groups.push({ date: dt, items: [item] })
      }
    }
    return groups
  }, [filteredCases, selectedDate, todayIso])

  // Calendar grid cells
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear()
    const month = calMonth.getMonth()
    const firstDow = new Date(year, month, 1).getDay()
    const start = new Date(year, month, 1 - firstDow)
    const cells: { iso: string; day: number; inMonth: boolean; count: number }[] = []
    for (let i = 0; i < 42; i++) {
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
      const iso = toIsoDate(d)
      cells.push({
        iso,
        day: d.getDate(),
        inMonth: d.getMonth() === month,
        count: dateCounts[iso] || 0,
      })
    }
    return cells
  }, [calMonth, dateCounts])

  const selectedCase = useMemo(
    () => unifiedCases.find((c) => c.id === selectedCaseId) || null,
    [unifiedCases, selectedCaseId],
  )

  function handleSendWhatsApp(c: UnifiedCase) {
    const remind = reminderIds.includes(c.id)
    const listPart = c.causeListMatch
      ? ` | Listed Serial #${c.causeListMatch.serialNo} (${c.causeListMatch.bench})`
      : ''
    const msg = `Case Update — ${c.title} (${c.caseNumber}, ${c.court}${listPart}) | Next Hearing: ${formatShortDate(c.nextDate)} | Stage: ${c.stage}${remind ? ' [1-day reminder set]' : ''}`
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer')
    setSentLog((prev) => ({ ...prev, [c.id]: 'Sent via WhatsApp' }))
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
      detail: `Tracking hearing dates and order PDFs for ${targetMatter}.`,
      hearingDate: newHearingDate,
      hearingStatement: 'Pending listing on court board',
      timestamp: 'Just now',
      sourceType: 'cnr',
    })
    setNewCnrOrFileNo('')
    setShowAddForm(false)
  }

  // Case Detail view: separate Court Orders & Notices (OS + B notices/checker) from Advocate Paper-Book (Adv)
  const isCourtUpdateDoc = (d: TrackerDoc) => {
    const hay = `${d.name} ${d.detail}`.toLowerCase()
    return /order[\s_]*sheet|judgment|_os_|checker|memorandum/.test(hay)
  }

  // ================= CASE DETAIL VIEW (NyayAssist Screenshots 3-5) =================
  if (selectedCase) {
    const isLinkedMatter = Boolean(importedMattersMap[selectedCase.matterName] || matters.includes(selectedCase.matterName))
    const hasReminder = reminderIds.includes(selectedCase.id)
    const courtOrderDocs = selectedCase.documents.filter(isCourtUpdateDoc)
    const matterFileDocs = selectedCase.documents.filter((d) => !isCourtUpdateDoc(d))

    return (
      <div className="erp-mgmt-workspace">
        <div className="mb-3 flex items-center justify-between gap-3">
          <button
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6f685d] hover:text-[#1a1917]"
            onClick={() => setSelectedCaseId(null)}
            style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
            type="button"
          >
            ← Back to Case Tracker
          </button>
        </div>

        {/* Header */}
        <div className="mb-4 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-[#1a1714]">{selectedCase.title}</h1>
            <p className="mt-1 text-xs text-[#6f685d]">
              {selectedCase.caseNumber} · {selectedCase.court}
              {selectedCase.cnrNumber ? ` · CNR ${selectedCase.cnrNumber}` : ''}
              {connected ? ' · Synced with MPHC ERP' : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="erp-btn-primary"
              onClick={() => handleSendWhatsApp(selectedCase)}
              type="button"
            >
              Send update to client
            </button>
            <button
              className="erp-btn-secondary"
              onClick={() =>
                setReminderIds((prev) =>
                  prev.includes(selectedCase.id)
                    ? prev.filter((id) => id !== selectedCase.id)
                    : [...prev, selectedCase.id],
                )
              }
              type="button"
            >
              {hasReminder ? 'Reminder Set (1d prior)' : 'Set reminder'}
            </button>
            {selectedCase.sourceType === 'erp' && onToggleTrackCase && (
              <button
                className="erp-btn-secondary"
                onClick={() => {
                  onToggleTrackCase(selectedCase.caseNumber)
                  setSelectedCaseId(null)
                }}
                type="button"
              >
                Untrack Case
              </button>
            )}
          </div>
        </div>

        {sentLog[selectedCase.id] && (
          <div className="mb-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
            {sentLog[selectedCase.id]}
          </div>
        )}

        {/* Summary Card */}
        <div className="mb-4 grid grid-cols-1 gap-4 rounded-xl border border-[#e4dfd5] bg-white p-4 sm:grid-cols-4">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c867c]">Next Hearing</div>
            <div className="mt-1 text-base font-bold text-[#1a1714]">{formatShortDate(selectedCase.nextDate)}</div>
            <div className="text-xs text-[#6f685d]">
              {selectedCase.causeListMatch ? 'Confirmed on Cause List' : 'Tentative (ERP)'}
            </div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c867c]">Court</div>
            <div className="mt-1 text-sm font-semibold text-[#1a1714]">{selectedCase.court}</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c867c]">Judge / Bench</div>
            <div className="mt-1 text-sm font-semibold text-[#1a1714]">{selectedCase.bench}</div>
          </div>
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#8c867c]">Stage</div>
            <div className="mt-1 text-sm font-semibold text-[#1a1714]">{selectedCase.stage}</div>
          </div>
        </div>

        {/* Cause-list / Today in Court Banner */}
        {selectedCase.causeListMatch ? (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#c7d7eb] bg-[#f4f8fc] p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wide text-[#1e3a5f]">
                Listed on E-Cause List · {selectedCase.causeListMatch.hearingDate}
              </div>
              <div className="mt-1 text-sm font-medium text-[#1a1714]">
                {selectedCase.causeListMatch.bench} · {selectedCase.causeListMatch.stage}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-lg border border-[#d6cfc4] bg-white px-3 py-1.5 text-center">
                <div className="text-[10px] font-semibold uppercase text-[#8c867c]">Item</div>
                <div className="text-sm font-bold text-[#1a1714]">{selectedCase.causeListMatch.serialNo}</div>
              </div>
              <button
                className="erp-btn-secondary"
                onClick={() => handleSendWhatsApp(selectedCase)}
                type="button"
              >
                Share to Client
              </button>
            </div>
          </div>
        ) : (
          <div className="mb-5 rounded-xl border border-[#e4dfd5] bg-[#fbf8f2] px-4 py-3 text-xs text-[#6f685d]">
            The cause list for <strong>{formatShortDate(selectedCase.nextDate)}</strong> appears when the court publishes it, usually 1–2 days before the hearing.
          </div>
        )}

        {/* 2-Column Body: Tabs Left + Parties/Matter Right */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <div className="mb-3 flex gap-4 overflow-x-auto whitespace-nowrap border-b border-[#e4dfd5]">
              <button
                className={`pb-2 text-xs font-semibold ${detailTab === 'orders' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setDetailTab('orders')}
                type="button"
              >
                Orders &amp; Notices ({courtOrderDocs.length})
              </button>
              <button
                className={`pb-2 text-xs font-semibold ${detailTab === 'office_report' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setDetailTab('office_report')}
                type="button"
              >
                Office Report
              </button>
              <button
                className={`pb-2 text-xs font-semibold ${detailTab === 'documents' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setDetailTab('documents')}
                type="button"
              >
                Advocate Paper-Book ({matterFileDocs.length})
              </button>
              <button
                className={`pb-2 text-xs font-semibold ${detailTab === 'history' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setDetailTab('history')}
                type="button"
              >
                Updates &amp; Proceedings ({selectedCase.updates.length})
              </button>
            </div>

            {detailTab === 'office_report' ? (
              <OfficeReportSection
                caseNumber={selectedCase.caseNumber}
                filNo={selectedCase.id.startsWith('erp-') ? selectedCase.id.replace(/^erp-/, '') : undefined}
              />
            ) : detailTab === 'orders' ? (
              courtOrderDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d6cfc4] bg-white p-6 text-center text-xs text-[#6f685d]">
                  No court orders or notices synced for this case yet.
                </div>
              ) : (
                <div className="space-y-2">
                  {courtOrderDocs.map((doc) => (
                    <div
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e4dfd5] bg-white px-4 py-3"
                      key={doc.name}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#1a1714]">{doc.name}</div>
                        <div className="truncate text-[11px] text-[#6f685d]">
                          {doc.size} · {doc.detail}
                        </div>
                      </div>
                      <button
                        className="erp-btn-secondary shrink-0"
                        onClick={() => onOpenPdf?.(doc)}
                        type="button"
                      >
                        Open PDF
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : detailTab === 'documents' ? (
              matterFileDocs.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d6cfc4] bg-white p-6 text-center text-xs text-[#6f685d]">
                  No advocate paper-book files synced for this case yet. Open <strong>Import from MPHC</strong> and re-import this case to fetch Adv &amp; B tabs.
                </div>
              ) : (
                <div className="space-y-2">
                  {matterFileDocs.map((doc) => (
                    <div
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#e4dfd5] bg-white px-4 py-3"
                      key={doc.name}
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#1a1714]">{doc.name}</div>
                        <div className="truncate text-[11px] text-[#6f685d]">
                          {doc.size} · {doc.detail}
                        </div>
                      </div>
                      <button
                        className="erp-btn-secondary shrink-0"
                        onClick={() => onOpenPdf?.(doc)}
                        type="button"
                      >
                        Open PDF
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : selectedCase.updates.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#d6cfc4] bg-white p-6 text-center text-xs text-[#6f685d]">
                No proceedings recorded yet for this case.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedCase.updates.map((u) => (
                  <div className="rounded-xl border border-[#e4dfd5] bg-white px-4 py-3" key={u.id}>
                    <div className="text-xs font-semibold text-[#1a1714]">{u.title}</div>
                    <div className="mt-0.5 text-[11px] text-[#6f685d]">{u.detail}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Rail */}
          <div className="space-y-4">
            <div className="rounded-xl border border-[#e4dfd5] bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8c867c]">Matter Workspace</span>
                <span className="text-[11px] font-medium text-emerald-700">{isLinkedMatter ? 'Linked' : 'Ready'}</span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-[#1a1714]">{selectedCase.matterName}</p>
              <button
                className="erp-btn-secondary mt-3 w-full"
                onClick={() => onOpenMatterTracking(selectedCase.matterName)}
                type="button"
              >
                Open Matter Tracking
              </button>
            </div>

            <div className="rounded-xl border border-[#e4dfd5] bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c867c]">Parties</div>
              <div className="mt-2 space-y-2 text-xs">
                <div>
                  <div className="text-[10px] font-semibold uppercase text-[#8c867c]">Petitioner</div>
                  <div className="font-medium text-[#1a1714]">{selectedCase.petitioner}</div>
                </div>
                <div>
                  <div className="text-[10px] font-semibold uppercase text-[#8c867c]">Respondent</div>
                  <div className="font-medium text-[#1a1714]">{selectedCase.respondent}</div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-[#e4dfd5] bg-white p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8c867c]">Clients</div>
              <p className="mt-1 text-xs text-[#6f685d]">Send hearing dates and order sheets directly on WhatsApp.</p>
              <button
                className="erp-btn-primary mt-3 w-full"
                onClick={() => handleSendWhatsApp(selectedCase)}
                type="button"
              >
                Send WhatsApp Update
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ================= MAIN CASE TRACKER (NyayAssist Screenshots 1-2) =================
  return (
    <div className="erp-mgmt-workspace">
      {/* Header */}
      <div className="erp-mgmt-compact-title">
        <div>
          <h1>Case Tracker</h1>
          <p>
            Track upcoming hearings, confirmed E-Cause List serial numbers, and court orders across all matters
            {connected ? ' · Connected to MPHC ERP' : ''}.
          </p>
        </div>
        <div className="erp-mgmt-header-actions">
          <button
            className={`erp-btn-secondary ${quickFilter === 'display' ? 'ring-2 ring-[#a64927]' : ''}`}
            onClick={() => {
              setSelectedDate(null)
              setQuickFilter((q) => (q === 'display' ? 'all' : 'display'))
            }}
            type="button"
          >
            <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-blue-600" />
            Display board{' '}
            <span className="ml-1 rounded-full bg-[#eef3f9] px-1.5 py-0.5 text-[10px] font-semibold text-[#1e3a5f]">
              {summaryCounts.displayToday} today
            </span>
          </button>
          <button
            className="erp-btn-primary"
            onClick={() => setShowAddForm(!showAddForm)}
            type="button"
          >
            {showAddForm ? 'Close' : '+ Track a case'}
          </button>
        </div>
      </div>

      {showAddForm && (
        <div className="mb-4 space-y-3 rounded-xl border border-[#e4dfd5] bg-white p-4">
          {(() => {
            const untrackedImported = Object.values(importedMattersMap).filter(
              (m) => !autoSyncedCases.includes(m.caseNumber),
            )
            if (untrackedImported.length === 0) return null
            return (
              <div className="border-b border-[#eee9df] pb-3">
                <div className="mb-2 text-xs font-bold text-[#1a1714]">
                  Imported ERP Matters (Enable Case Tracking)
                </div>
                <div className="flex flex-wrap gap-2">
                  {untrackedImported.map((m) => (
                    <button
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#d6cfc4] bg-[#fbf8f2] px-3 py-1.5 text-xs font-medium text-[#1a1714] hover:border-[#a64927] hover:bg-[#fbf4ef]"
                      key={m.caseNumber}
                      onClick={() => onToggleTrackCase?.(m.caseNumber)}
                      type="button"
                    >
                      <span>+ Track {m.caseNumber}</span>
                    </button>
                  ))}
                </div>
              </div>
            )
          })()}

          <form onSubmit={handleAddSubmit}>
            <div className="mb-2 text-xs font-bold text-[#1a1714]">
              Or Track Manually by CNR / Case No.
            </div>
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
                  CNR / Case No.
                </label>
                <input
                  className="erp-mgmt-search mt-1 w-full"
                  id="ct-cnr"
                  onChange={(e) => setNewCnrOrFileNo(e.target.value)}
                  placeholder="e.g. IND/WP/25663/2026"
                  required
                  value={newCnrOrFileNo}
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-[#5a5348]" htmlFor="ct-date">
                  Next Hearing Date
                </label>
                <input
                  className="erp-mgmt-search mt-1 w-full"
                  id="ct-date"
                  onChange={(e) => setNewHearingDate(e.target.value)}
                  type="date"
                  value={newHearingDate}
                />
              </div>
              <div className="flex items-end">
                <button className="erp-btn-primary w-full" type="submit">
                  Track Case
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* 2-Column Body: Left Calendar + Summary | Right Hearings / All Cases */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[260px_1fr]">
        {/* LEFT SIDEBAR: Calendar + Summary */}
        <aside className="space-y-4">
          <div className="rounded-xl border border-[#e4dfd5] bg-white p-3.5">
            <div className="mb-3 flex items-center justify-between">
              <button
                aria-label="Previous month"
                className="rounded px-2 py-0.5 text-xs text-[#6f685d] hover:bg-[#f4efe6]"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))}
                type="button"
              >
                ‹
              </button>
              <span className="text-xs font-bold text-[#1a1714]">
                {MONTH_NAMES[calMonth.getMonth()]} {calMonth.getFullYear()}
              </span>
              <button
                aria-label="Next month"
                className="rounded px-2 py-0.5 text-xs text-[#6f685d] hover:bg-[#f4efe6]"
                onClick={() => setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))}
                type="button"
              >
                ›
              </button>
            </div>
            <div className="mb-1 grid grid-cols-7 text-center text-[10px] font-semibold text-[#8c867c]">
              <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
              {calendarDays.map((cell) => {
                const isSelected = selectedDate === cell.iso
                const isToday = cell.iso === todayIso
                return (
                  <button
                    className={`flex flex-col items-center justify-center rounded-lg py-1.5 transition ${
                      isSelected
                        ? 'bg-[#a64927] text-white'
                        : isToday
                          ? 'bg-[#f4efe6] font-bold text-[#1a1714]'
                          : cell.inMonth
                            ? 'text-[#1a1714] hover:bg-[#f8f5ef]'
                            : 'text-[#c2bbb0]'
                    }`}
                    key={cell.iso}
                    onClick={() => {
                      setQuickFilter('all')
                      const nextDate = selectedDate === cell.iso ? null : cell.iso
                      setSelectedDate(nextDate)
                      if (nextDate && !clDaysMap[nextDate]) {
                        fetchCauseListDays({ targetDate: nextDate })
                      }
                    }}
                    type="button"
                  >
                    <span>{cell.day}</span>
                    {cell.count > 0 && (
                      <span
                        className={`mt-0.5 rounded-full px-1 text-[9px] font-bold leading-tight ${
                          isSelected ? 'bg-white text-[#a64927]' : 'bg-[#eef3f9] text-[#1e3a5f]'
                        }`}
                      >
                        {cell.count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="divide-y divide-[#eee9df] rounded-xl border border-[#e4dfd5] bg-white text-xs">
            <button
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#faf7f2] ${quickFilter === 'today' ? 'bg-[#fbf4ef] font-semibold' : ''}`}
              onClick={() => { setSelectedDate(null); setQuickFilter((q) => (q === 'today' ? 'all' : 'today')) }}
              type="button"
            >
              <span>Today</span>
              <span className="font-bold text-[#1a1714]">{summaryCounts.today}</span>
            </button>
            <button
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#faf7f2] ${quickFilter === 'next7' ? 'bg-[#fbf4ef] font-semibold' : ''}`}
              onClick={() => { setSelectedDate(null); setQuickFilter((q) => (q === 'next7' ? 'all' : 'next7')) }}
              type="button"
            >
              <span>Next 7 days</span>
              <span className="font-bold text-[#1a1714]">{summaryCounts.next7}</span>
            </button>
            <button
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#faf7f2] ${quickFilter === 'nodate' ? 'bg-[#fbf4ef] font-semibold' : ''}`}
              onClick={() => { setSelectedDate(null); setQuickFilter((q) => (q === 'nodate' ? 'all' : 'nodate')); setActiveTab('mycases') }}
              type="button"
            >
              <div>
                <div>No date yet</div>
                <div className="text-[10px] text-[#8c867c]">Pending, no next hearing listed</div>
              </div>
              <span className="font-bold text-[#1a1714]">{summaryCounts.noDate}</span>
            </button>
            <button
              className={`flex w-full items-center justify-between px-4 py-2.5 text-left hover:bg-[#faf7f2] ${quickFilter === 'disposed' ? 'bg-[#fbf4ef] font-semibold' : ''}`}
              onClick={() => { setSelectedDate(null); setQuickFilter((q) => (q === 'disposed' ? 'all' : 'disposed')); setActiveTab('mycases') }}
              type="button"
            >
              <span>Disposed</span>
              <span className="font-bold text-[#1a1714]">{summaryCounts.disposed}</span>
            </button>
          </div>
        </aside>

        {/* RIGHT PANEL: Tabs + E-Cause List / My Cases */}
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#e4dfd5] pb-2.5">
            <div className="flex items-center gap-5">
              <button
                className={`pb-1 text-sm font-semibold ${activeTab === 'ecauselist' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setActiveTab('ecauselist')}
                type="button"
              >
                E-Cause List{' '}
                <span className="ml-1 text-xs text-[#8c867c]">
                  {Object.values(clDaysMap).reduce((sum, arr) => sum + arr.length, 0)}
                </span>
              </button>
              <button
                className={`pb-1 text-sm font-semibold ${activeTab === 'mycases' ? 'border-b-2 border-[#a64927] text-[#1a1714]' : 'text-[#6f685d]'}`}
                onClick={() => setActiveTab('mycases')}
                type="button"
              >
                My Cases <span className="ml-1 text-xs text-[#8c867c]">{filteredCases.length}</span>
              </button>
              {(selectedDate || quickFilter !== 'all') && (
                <button
                  className="rounded-full bg-[#f4efe6] px-2.5 py-0.5 text-[11px] font-medium text-[#a64927]"
                  onClick={() => { setSelectedDate(null); setQuickFilter('all') }}
                  type="button"
                >
                  Clear filter ×
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeTab === 'ecauselist' && (
                <button
                  className="erp-btn-secondary"
                  disabled={clLoading}
                  onClick={() =>
                    fetchCauseListDays(
                      selectedDate ? { targetDate: selectedDate, forceRefresh: true } : { forceRefresh: true },
                    )
                  }
                  title="Refresh 7-day E-Cause List & Order Sheets"
                  type="button"
                >
                  {clLoading ? 'Syncing...' : '↻ Refresh 7d'}
                </button>
              )}
              <input
                className="erp-mgmt-search"
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search party, CNR, case no."
                type="search"
                value={search}
              />
              <select
                aria-label="Filter by bench"
                className="erp-mgmt-select"
                onChange={(e) => setBenchFilter(e.target.value)}
                value={benchFilter}
              >
                {benches.map((b) => (
                  <option key={b} value={b}>
                    {b === 'All' ? 'All Benches' : b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {activeTab === 'ecauselist' ? (
            (() => {
              const myCaseByFil = new Map<string, ErpCaseRecord>()
              const myCaseByNorm = new Map<string, ErpCaseRecord>()
              myCases.forEach((mc) => {
                myCaseByFil.set(mc.id.replace(/^erp-/, ''), mc)
                myCaseByNorm.set(normalizeCaseKey(mc.caseNumber), mc)
              })
              const importedNormKeys = new Set(
                Object.values(importedMattersMap).map((m) => normalizeCaseKey(m.caseNumber)),
              )

              const datesToShow = Object.keys(clDaysMap)
                .filter((d) => (!selectedDate || d === selectedDate))
                .sort((a, b) => b.localeCompare(a))

              const q = search.trim().toLowerCase()

              if (clLoading && datesToShow.length === 0) {
                return (
                  <div className="rounded-xl border border-[#e4dfd5] bg-white p-8 text-center text-xs text-[#6f685d]">
                    Fetching 7-day E-Cause List &amp; Order Sheets from erp.mphc.gov.in...
                  </div>
                )
              }

              const nonEmptyDays = datesToShow
                .map((d) => {
                  const entries = (clDaysMap[d] || []).filter((e) => {
                    if (benchFilter !== 'All' && e.bench !== benchFilter) return false
                    if (!q) return true
                    const mc = myCaseByFil.get(e.filNo) || myCaseByNorm.get(normalizeCaseKey(e.caseNumber))
                    const party = mc?.matterName || ''
                    return `${e.caseNumber} ${e.bench} ${party}`.toLowerCase().includes(q)
                  })
                  return { date: d, entries }
                })
                .filter((g) => g.entries.length > 0)

              if (nonEmptyDays.length === 0) {
                return (
                  <div className="rounded-xl border border-dashed border-[#d6cfc4] bg-white p-8 text-center text-xs text-[#6f685d]">
                    {selectedDate
                      ? `No E-Cause List entries found for ${formatShortDate(selectedDate)}.`
                      : 'Click "↻ Refresh 7d" above to load the last 7 days of E-Cause List entries, Office Reports & Order PDFs.'}
                  </div>
                )
              }

              return (
                <div className="space-y-6">
                  {nonEmptyDays.map((group) => {
                    const heading = formatDayHeading(group.date, todayIso)
                    return (
                      <div key={group.date}>
                        <div className="mb-3 flex items-center justify-between">
                          <div className="flex items-center gap-2 text-sm font-bold text-[#1a1714]">
                            <span>📅 {heading.badgeDay} {MONTH_NAMES[Number(group.date.split('-')[1]) - 1]} {group.date.split('-')[0]}</span>
                            <span className="text-xs font-normal text-[#6f685d]">
                              ({heading.main === 'Today' ? 'Today' : heading.sub})
                            </span>
                          </div>
                          <span className="text-xs text-[#8c867c]">
                            {group.entries.length} {group.entries.length === 1 ? 'listed case' : 'listed cases'}
                          </span>
                        </div>

                        <div className="space-y-3">
                          {group.entries.map((entry) => {
                            const matchedCase =
                              myCaseByFil.get(entry.filNo) ||
                              myCaseByNorm.get(normalizeCaseKey(entry.caseNumber))
                            const partyName = matchedCase
                              ? (matchedCase.matterName.includes('—')
                                  ? matchedCase.matterName.split('—').slice(1).join('—').trim()
                                  : matchedCase.matterName)
                              : 'High Court Listed Matter'
                            const matterExists = importedNormKeys.has(normalizeCaseKey(entry.caseNumber))

                            return (
                              <div
                                className="rounded-xl border border-[#e4dfd5] bg-white p-4 shadow-xs transition hover:border-[#d2c9ba]"
                                key={entry.id}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                  <div className="min-w-0 flex-1">
                                    <div className="text-xs font-semibold uppercase tracking-wide text-[#6f685d]">
                                      {entry.caseNumber}
                                    </div>
                                    <div className="mt-0.5 text-sm font-bold text-[#1a1714]">
                                      {partyName}
                                    </div>
                                    <div className="mt-1 text-xs text-[#6f685d]">
                                      {entry.bench} · <strong>Serial No. {entry.serialNo}</strong>
                                    </div>
                                  </div>

                                  <div>
                                    {matterExists ? (
                                      <button
                                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                                        onClick={() => {
                                          if (matchedCase) onOpenMatterTracking(matchedCase.matterName)
                                        }}
                                        type="button"
                                      >
                                        Matter exists
                                      </button>
                                    ) : (
                                      <button
                                        className="rounded-lg border border-[#d6cfc4] bg-[#fbf8f2] px-3 py-1 text-xs font-semibold text-[#1a1714] hover:border-[#a64927] hover:text-[#a64927]"
                                        onClick={() => onAddMatterFromCauseList?.(entry, partyName)}
                                        type="button"
                                      >
                                        + Add Matter
                                      </button>
                                    )}
                                  </div>
                                </div>

                                <div className="mt-3 space-y-1.5 border-t border-[#eee9df] pt-2.5 text-xs">
                                  <div className="flex items-center justify-between">
                                    <button
                                      className="inline-flex items-center gap-1.5 font-medium text-[#1a1714] hover:text-[#a64927] hover:underline"
                                      onClick={() =>
                                        setClOfficeReportModal({
                                          filNo: entry.filNo,
                                          caseNumber: entry.caseNumber,
                                        })
                                      }
                                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
                                      type="button"
                                    >
                                      <span>📄 Office report</span>
                                    </button>
                                    <span className="text-[#6f685d]">Available</span>
                                  </div>

                                  {entry.orderDocs && entry.orderDocs.length > 0 && (
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-medium text-[#1e3a5f]">
                                        ⚖️ Latest Order Sheet ({entry.orderDocs[0].date || 'Uploaded'})
                                      </span>
                                      <button
                                        className="rounded border border-[#c7d7eb] bg-[#f4f8fc] px-2.5 py-0.5 text-[11px] font-semibold text-[#1e3a5f] hover:bg-[#e8f0fa]"
                                        onClick={() =>
                                          onOpenPdf?.({
                                            name: entry.orderDocs![0].name,
                                            matter: matchedCase?.matterName || entry.caseNumber,
                                            detail: entry.orderDocs![0].detail,
                                            sourceUrl: entry.orderDocs![0].sourceUrl,
                                          })
                                        }
                                        type="button"
                                      >
                                        Open Order PDF
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )
            })()
          ) : (
            /* MY CASES TABLE */
            <div className="overflow-hidden rounded-xl border border-[#e4dfd5] bg-white">
              <div className="hidden grid-cols-[130px_1fr_180px] border-b border-[#e4dfd5] bg-[#fbf8f2] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#8c867c] sm:grid">
                <span>Next hearing</span>
                <span>Case</span>
                <span>Stage</span>
              </div>
              <div className="divide-y divide-[#eee9df]">
                {filteredCases.slice(0, 100).map((c) => (
                  <div
                    className="grid cursor-pointer grid-cols-1 items-start gap-1.5 px-4 py-3 text-xs hover:bg-[#faf7f2] sm:grid-cols-[130px_1fr_180px] sm:items-center sm:gap-3"
                    key={c.id}
                    onClick={() => setSelectedCaseId(c.id)}
                  >
                    <span className="font-semibold text-[#a64927] sm:font-medium sm:text-[#1a1714]">{formatShortDate(c.nextDate)}</span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#1a1714]">{c.title}</div>
                      <div className="truncate text-[11px] text-[#6f685d]">
                        {c.caseNumber} · {c.bench}
                        {c.causeListMatch ? ` · Listed Item #${c.causeListMatch.serialNo}` : ''}
                      </div>
                    </div>
                    <span className="truncate text-[#6f685d]">{c.stage}</span>
                  </div>
                ))}
                {filteredCases.length === 0 && (
                  <div className="p-8 text-center text-xs text-[#6f685d]">No matching cases.</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {clOfficeReportModal && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-[245] flex items-center justify-center bg-[#1a1917]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setClOfficeReportModal(null)}
          role="dialog"
        >
          <div
            className="max-h-[85vh] w-full max-w-[760px] overflow-y-auto rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-bold text-[#1a1714]">
                Office Report · {clOfficeReportModal.caseNumber}
              </div>
              <button
                className="erp-btn-secondary"
                onClick={() => setClOfficeReportModal(null)}
                type="button"
              >
                Close
              </button>
            </div>
            <OfficeReportSection
              caseNumber={clOfficeReportModal.caseNumber}
              filNo={clOfficeReportModal.filNo}
            />
          </div>
        </div>
      )}
    </div>
  )
}
