'use client'

import React, { useMemo, useState } from 'react'
import type {
  ErpCaseRecord,
  ErpCauseListItem,
  ErpMatterMetadata,
} from '@/lib/erp/types'

type ErpManagementWorkspaceProps = {
  connected: boolean
  erpUrl: string
  userId: string
  lastSyncedAt: string | null
  causeList: ErpCauseListItem[]
  myCases: ErpCaseRecord[]
  autoSyncedCases: string[]
  importedMattersMap: Record<string, ErpMatterMetadata>
  onOpenConnectModal: () => void
  onOpenImportModal: () => void
  onToggleAutoSync: (caseNumber: string) => void
  onManualSyncCase: (item: ErpCaseRecord) => void
  onQuickImportSingleCase: (item: ErpCaseRecord) => void
  onOpenMatterOverview: (matterName: string) => void
}

export function ErpManagementWorkspace({
  connected,
  erpUrl,
  userId,
  lastSyncedAt,
  causeList,
  myCases,
  autoSyncedCases,
  importedMattersMap,
  onOpenConnectModal,
  onOpenImportModal,
  onToggleAutoSync,
  onManualSyncCase,
  onQuickImportSingleCase,
  onOpenMatterOverview,
}: ErpManagementWorkspaceProps) {
  const PAGE_SIZE = 8
  const [activeTab, setActiveTab] = useState<'my-cases' | 'cause-list'>('my-cases')
  const [search, setSearch] = useState('')
  const [benchFilter, setBenchFilter] = useState('All')
  const [caseTypeFilter, setCaseTypeFilter] = useState('All')
  const [casesPage, setCasesPage] = useState(1)
  const [causeListPage, setCauseListPage] = useState(1)
  const [manualSyncNotice, setManualSyncNotice] = useState<string | null>(null)

  const getCasePrefix = (caseNumber: string) => {
    const match = caseNumber.trim().match(/^([A-Za-z]+)/)
    return match ? match[1].toUpperCase() : 'OTHER'
  }

  const CASE_TYPE_LABELS: Record<string, string> = {
    WP: 'WP (Writ)',
    MCRC: 'MCRC (Criminal)',
    CRA: 'CRA (Criminal Appeal)',
    CRR: 'CRR (Criminal Rev.)',
    FA: 'FA (First Appeal)',
    MP: 'MP (Misc. Petition)',
    WA: 'WA (Writ Appeal)',
    AA: 'AA (Arbitration)',
    CONC: 'CONC (Contempt)',
  }

  const caseTypes = useMemo(() => {
    const set = new Set<string>()
    myCases.forEach((c) => set.add(getCasePrefix(c.caseNumber)))
    causeList.forEach((c) => set.add(getCasePrefix(c.caseNumber)))
    return ['All', 'Criminal', ...Array.from(set).sort()]
  }, [myCases, causeList])

  const matchesCaseType = (caseNumber: string) => {
    if (caseTypeFilter === 'All') return true
    const prefix = getCasePrefix(caseNumber)
    if (caseTypeFilter === 'Criminal') {
      return ['MCRC', 'CRA', 'CRR', 'CR', 'BA', 'ST'].includes(prefix)
    }
    return prefix === caseTypeFilter
  }

  const benches = useMemo(() => {
    const set = new Set<string>(['All'])
    myCases.forEach((c) => c.bench && set.add(c.bench))
    causeList.forEach((c) => c.bench && set.add(c.bench))
    return Array.from(set)
  }, [causeList, myCases])

  const filteredMyCases = useMemo(() => {
    const q = search.trim().toLowerCase()
    return myCases.filter((item) => {
      const matchesBench = benchFilter === 'All' || item.bench === benchFilter
      const matchesType = matchesCaseType(item.caseNumber)
      const matchesSearch =
        !q ||
        item.caseNumber.toLowerCase().includes(q) ||
        item.matterName.toLowerCase().includes(q) ||
        item.bench.toLowerCase().includes(q)
      return matchesBench && matchesType && matchesSearch
    })
  }, [myCases, search, benchFilter, caseTypeFilter])

  const filteredCauseList = useMemo(() => {
    const q = search.trim().toLowerCase()
    return causeList.filter((item) => {
      const matchesBench = benchFilter === 'All' || item.bench === benchFilter
      const matchesType = matchesCaseType(item.caseNumber)
      const matchesSearch =
        !q ||
        item.caseNumber.toLowerCase().includes(q) ||
        item.caseTitle.toLowerCase().includes(q) ||
        item.bench.toLowerCase().includes(q)
      return matchesBench && matchesType && matchesSearch
    })
  }, [causeList, search, benchFilter, caseTypeFilter])

  const totalCasesPages = Math.max(1, Math.ceil(filteredMyCases.length / PAGE_SIZE))
  const safeCasesPage = Math.min(casesPage, totalCasesPages)
  const pagedMyCases = filteredMyCases.slice((safeCasesPage - 1) * PAGE_SIZE, safeCasesPage * PAGE_SIZE)

  const totalCausePages = Math.max(1, Math.ceil(filteredCauseList.length / PAGE_SIZE))
  const safeCausePage = Math.min(causeListPage, totalCausePages)
  const pagedCauseList = filteredCauseList.slice((safeCausePage - 1) * PAGE_SIZE, safeCausePage * PAGE_SIZE)

  return (
    <div className="erp-mgmt-workspace">
      {/* Compact Title Header (status is shown in the top-right app header) */}
      <div className="erp-mgmt-compact-title">
        <h1>ERP Management</h1>
        <p>
          Manage your ERP My Cases and Cause List
          {connected && userId ? ` • ${userId}` : ''}
          {lastSyncedAt ? ` • Synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
        </p>
      </div>

      {/* Only Two Tabs: My Cases (1st) & Cause List (2nd) */}
      <div className="erp-mgmt-toolbar">
        <div className="erp-mgmt-tabs">
          <button
            className={activeTab === 'my-cases' ? 'active' : ''}
            onClick={() => setActiveTab('my-cases')}
            type="button"
          >
            My Cases <span>{myCases.length}</span>
          </button>
          <button
            className={activeTab === 'cause-list' ? 'active' : ''}
            onClick={() => setActiveTab('cause-list')}
            type="button"
          >
            Cause List <span>{causeList.length}</span>
          </button>
        </div>

        <div className="erp-mgmt-filters">
          <input
            className="erp-mgmt-search"
            onChange={(e) => {
              setSearch(e.target.value)
              setCasesPage(1)
              setCauseListPage(1)
            }}
            placeholder="Search case number, title, bench..."
            type="search"
            value={search}
          />
          <select
            aria-label="Filter by case type short code"
            className="erp-mgmt-select"
            onChange={(e) => {
              setCaseTypeFilter(e.target.value)
              setCasesPage(1)
              setCauseListPage(1)
            }}
            value={caseTypeFilter}
          >
            {caseTypes.map((ct) => (
              <option key={ct} value={ct}>
                {ct === 'All'
                  ? 'All Case Types'
                  : ct === 'Criminal'
                    ? 'Criminal (MCRC / CRA / CRR)'
                    : CASE_TYPE_LABELS[ct] || ct}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by bench"
            className="erp-mgmt-select"
            onChange={(e) => {
              setBenchFilter(e.target.value)
              setCasesPage(1)
              setCauseListPage(1)
            }}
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

      {manualSyncNotice && (
        <div className="erp-info-banner" style={{ borderRadius: 10, border: '1px solid #e4dfd5' }}>
          {manualSyncNotice}
        </div>
      )}

      {/* Empty State if Not Connected */}
      {!connected && myCases.length === 0 && causeList.length === 0 ? (
        <div className="erp-empty-card">
          <h3>Connect your ERP to view My Cases &amp; Cause List</h3>
          <p>
            Establish your ERP connection above using your ERP portal credentials (or load the sample
            MPHC ERP preview) to fetch your cases and daily cause lists.
          </p>
          <button className="erp-btn-primary" onClick={onOpenConnectModal} type="button">
            Connect ERP System
          </button>
        </div>
      ) : (
        <>
          {/* Tab 1: My Cases (Auto Sync vs Manual Sync) */}
          {activeTab === 'my-cases' && (
            <div className="erp-table-card">
              <div className="erp-info-banner">
                Showing ERP case directory only. Documents, Order Sheets, and SOPs are added to
                LawVriksh Matters only when you import them via <strong>Import from ERP</strong>.
              </div>
              <div className="erp-table-row erp-table-head erp-cases-cols">
                <span>Case Number</span>
                <span>Case Name</span>
                <span>Bench</span>
                <span>Stage</span>
                <span>Next Hearing</span>
                <span>Sync Mode &amp; Import</span>
              </div>
              {pagedMyCases.map((item) => {
                const isImported = Boolean(importedMattersMap[item.matterName])
                const isAutoSync = autoSyncedCases.includes(item.caseNumber)
                const totalCasesPages = Math.max(1, Math.ceil(filteredMyCases.length / PAGE_SIZE))
  const safeCasesPage = Math.min(casesPage, totalCasesPages)
  const pagedMyCases = filteredMyCases.slice((safeCasesPage - 1) * PAGE_SIZE, safeCasesPage * PAGE_SIZE)

  const totalCausePages = Math.max(1, Math.ceil(filteredCauseList.length / PAGE_SIZE))
  const safeCausePage = Math.min(causeListPage, totalCausePages)
  const pagedCauseList = filteredCauseList.slice((safeCausePage - 1) * PAGE_SIZE, safeCausePage * PAGE_SIZE)

  return (
                  <div className="erp-table-row erp-cases-cols" key={item.id}>
                    <span className="erp-case-no">{item.caseNumber}</span>
                    <div className="erp-cell-stack">
                      <strong>{item.matterName}</strong>
                      <small>{item.court} • {item.documents.length} ERP files available on import</small>
                    </div>
                    <span>{item.bench}</span>
                    <span>{item.stage}</span>
                    <span>{item.nextHearingDate}</span>
                    <div className="erp-row-actions">
                      <button
                        className={`erp-mini-btn ${isAutoSync ? 'is-active' : ''}`}
                        onClick={() => onToggleAutoSync(item.caseNumber)}
                        title={isAutoSync ? 'Click to switch to Manually Sync' : 'Click to enable Automatically Sync'}
                        type="button"
                      >
                        {isAutoSync ? 'Automatically Sync' : 'Manually Sync'}
                      </button>
                      {!isAutoSync && (
                        <button
                          className="erp-mini-btn"
                          onClick={() => {
                            onManualSyncCase(item)
                            setManualSyncNotice(`Manually synced latest ERP updates for ${item.caseNumber}.`)
                          }}
                          title="Run manual sync now"
                          type="button"
                        >
                          Sync Now
                        </button>
                      )}
                      {isImported ? (
                        <button
                          className="erp-mini-btn"
                          onClick={() => onOpenMatterOverview(item.matterName)}
                          type="button"
                        >
                          Open Matter →
                        </button>
                      ) : (
                        <button
                          className="erp-mini-btn accent"
                          onClick={() => onQuickImportSingleCase(item)}
                          type="button"
                        >
                          Import
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
              {totalCasesPages > 1 && (
                <div className="erp-pagination-bar">
                  <span className="erp-muted">
                    Showing {(safeCasesPage - 1) * PAGE_SIZE + 1}–{Math.min(safeCasesPage * PAGE_SIZE, filteredMyCases.length)} of {filteredMyCases.length} cases
                  </span>
                  <div className="erp-pagination-controls">
                    <button
                      className="erp-mini-btn"
                      disabled={safeCasesPage <= 1}
                      onClick={() => setCasesPage(safeCasesPage - 1)}
                      type="button"
                    >
                      Prev
                    </button>
                    {Array.from({ length: totalCasesPages }, (_, idx) => idx + 1).map((p) => (
                      <button
                        className={`erp-mini-btn ${safeCasesPage === p ? 'accent' : ''}`}
                        key={p}
                        onClick={() => setCasesPage(p)}
                        type="button"
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      className="erp-mini-btn"
                      disabled={safeCasesPage >= totalCasesPages}
                      onClick={() => setCasesPage(safeCasesPage + 1)}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Cause List */}
          {activeTab === 'cause-list' && (
            <div className="erp-table-card">
              <div className="erp-table-row erp-table-head erp-cause-cols">
                <span>Item</span>
                <span>Case &amp; Title</span>
                <span>Bench</span>
                <span>Hearing Date</span>
                <span>Order / PDF Update</span>
                <span>Action</span>
              </div>
              {pagedCauseList.map((item) => {
                const matchingCase = myCases.find((c) => c.caseNumber === item.caseNumber)
                const isImported = matchingCase ? Boolean(importedMattersMap[matchingCase.matterName]) : false
                return (
                  <div className="erp-table-row erp-cause-cols" key={item.id}>
                    <span className="erp-serial-pill">{item.serialNo}</span>
                    <div className="erp-cell-stack">
                      <strong>{item.caseTitle}</strong>
                      <small>{item.caseNumber} • {item.stage}</small>
                    </div>
                    <span>{item.bench}</span>
                    <span>{item.hearingDate}</span>
                    <div>
                      {item.orderPdfName ? (
                        <span className="erp-order-badge">{item.orderPdfName}</span>
                      ) : (
                        <span className="erp-muted">No new order</span>
                      )}
                    </div>
                    <div className="erp-row-actions">
                      {matchingCase && !isImported ? (
                        <button
                          className="erp-mini-btn accent"
                          onClick={() => onQuickImportSingleCase(matchingCase)}
                          type="button"
                        >
                          Import
                        </button>
                      ) : matchingCase ? (
                        <button
                          className="erp-mini-btn"
                          onClick={() => onOpenMatterOverview(matchingCase.matterName)}
                          type="button"
                        >
                          Open Matter →
                        </button>
                      ) : null}
                    </div>
                  </div>
                )
              })}
              {totalCausePages > 1 && (
                <div className="erp-pagination-bar">
                  <span className="erp-muted">
                    Showing {(safeCausePage - 1) * PAGE_SIZE + 1}–{Math.min(safeCausePage * PAGE_SIZE, filteredCauseList.length)} of {filteredCauseList.length} items
                  </span>
                  <div className="erp-pagination-controls">
                    <button
                      className="erp-mini-btn"
                      disabled={safeCausePage <= 1}
                      onClick={() => setCauseListPage(safeCausePage - 1)}
                      type="button"
                    >
                      Prev
                    </button>
                    {Array.from({ length: totalCausePages }, (_, idx) => idx + 1).map((p) => (
                      <button
                        className={`erp-mini-btn ${safeCausePage === p ? 'accent' : ''}`}
                        key={p}
                        onClick={() => setCauseListPage(p)}
                        type="button"
                      >
                        {p}
                      </button>
                    ))}
                    <button
                      className="erp-mini-btn"
                      disabled={safeCausePage >= totalCausePages}
                      onClick={() => setCauseListPage(safeCausePage + 1)}
                      type="button"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
