'use client'

import React, { useMemo, useState } from 'react'
import type { ErpCaseRecord } from '@/lib/erp/types'

type ErpImportModalProps = {
  open: boolean
  onClose: () => void
  cases: ErpCaseRecord[]
  importedMatterNames: string[]
  onImportCases: (selected: ErpCaseRecord[]) => void
}

export function ErpImportModal({
  open,
  onClose,
  cases,
  importedMatterNames,
  onImportCases,
}: ErpImportModalProps) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'not-imported' | 'imported'>('not-imported')
  const [benchFilter, setBenchFilter] = useState('All')
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const benches = useMemo(() => {
    const set = new Set<string>(['All'])
    cases.forEach((c) => c.bench && set.add(c.bench))
    return Array.from(set)
  }, [cases])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return cases.filter((c) => {
      const isImported = importedMatterNames.includes(c.matterName)
      if (statusFilter === 'not-imported' && isImported) return false
      if (statusFilter === 'imported' && !isImported) return false
      if (benchFilter !== 'All' && c.bench !== benchFilter) return false
      if (!q) return true
      return (
        c.matterName.toLowerCase().includes(q) ||
        c.caseNumber.toLowerCase().includes(q) ||
        c.bench.toLowerCase().includes(q)
      )
    })
  }, [cases, importedMatterNames, statusFilter, benchFilter, search])

  if (!open) return null

  const allChecked = filtered.length > 0 && filtered.every((c) => selectedIds.includes(c.id))

  function toggleAll() {
    if (allChecked) {
      const visibleSet = new Set(filtered.map((c) => c.id))
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)))
    } else {
      const next = new Set(selectedIds)
      filtered.forEach((c) => next.add(c.id))
      setSelectedIds(Array.from(next))
    }
  }

  function handleConfirmImport() {
    const chosen = cases.filter((c) => selectedIds.includes(c.id))
    if (chosen.length === 0) return
    onImportCases(chosen)
    setSelectedIds([])
    onClose()
  }

  function handleImportAll() {
    if (filtered.length === 0) return
    onImportCases(filtered)
    setSelectedIds([])
    onClose()
  }

  return (
    <div
      aria-modal="true"
      className="fixed inset-0 z-[230] flex items-center justify-center bg-[#1a1917]/45 p-4 backdrop-blur-[2px]"
      role="dialog"
    >
      <div className="flex max-h-[88vh] w-full max-w-[700px] flex-col rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-6 text-[#1a1917] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[#e4dfd5] pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#a64927]">
              Import from ERP System
            </span>
            <h2 className="mt-1 text-xl font-semibold text-[#1a1917]">
              Select Cases to Import as Matters
            </h2>
            <p className="mt-1 text-xs text-[#6f685d]">
              Filter out already-imported cases, select specific cases, or click{' '}
              <strong>Import All</strong> to create Matters with their Order Sheets, Documents, and SOPs.
            </p>
          </div>
          <button
            aria-label="Close import modal"
            className="rounded-lg border border-[#e4dfd5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#4a4439] hover:bg-[#f0ece2]"
            onClick={onClose}
            type="button"
          >
            ✕
          </button>
        </div>

        {/* Search & Filters */}
        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <input
            className="min-w-[200px] flex-1 rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-xs text-[#1a1917] outline-none focus:border-[#a64927]"
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ERP cases by name, case number, or bench..."
            type="search"
            value={search}
          />
          <select
            aria-label="Filter by import status"
            className="rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-xs text-[#1a1917] outline-none"
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'not-imported' | 'imported')}
            value={statusFilter}
          >
            <option value="not-imported">Hide Already Imported</option>
            <option value="all">All ERP Cases</option>
            <option value="imported">Already Imported Only</option>
          </select>
          <select
            aria-label="Filter by bench"
            className="rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-xs text-[#1a1917] outline-none"
            onChange={(e) => setBenchFilter(e.target.value)}
            value={benchFilter}
          >
            {benches.map((b) => (
              <option key={b} value={b}>
                {b === 'All' ? 'All Benches' : b}
              </option>
            ))}
          </select>
          <button
            className="rounded-xl border border-[#ddd7cd] bg-white px-3 py-2 text-xs font-semibold text-[#38332b] hover:bg-[#f0ece2]"
            onClick={toggleAll}
            type="button"
          >
            {allChecked ? 'Deselect All' : `Select All (${filtered.length})`}
          </button>
        </div>

        <div className="mt-3 flex-1 space-y-2 overflow-y-auto pr-1">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[#d6cfc2] bg-white p-8 text-center text-xs text-[#6f685d]">
              No matching cases for the current filters. Try switching to &ldquo;All ERP Cases&rdquo; or connect ERP first.
            </div>
          ) : (
            filtered.map((item) => {
              const checked = selectedIds.includes(item.id)
              const alreadyImported = importedMatterNames.includes(item.matterName)
              return (
                <label
                  className={`flex cursor-pointer items-start justify-between gap-3 rounded-xl border p-3.5 transition ${
                    checked
                      ? 'border-[#a64927] bg-[#fdf2ed]'
                      : 'border-[#e4dfd5] bg-white hover:border-[#c8bfb0]'
                  }`}
                  key={item.id}
                >
                  <div className="flex items-start gap-3">
                    <input
                      checked={checked}
                      className="mt-1"
                      onChange={() =>
                        setSelectedIds((prev) =>
                          prev.includes(item.id)
                            ? prev.filter((id) => id !== item.id)
                            : [...prev, item.id],
                        )
                      }
                      type="checkbox"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1a1714]">
                          {item.matterName}
                        </span>
                        {alreadyImported && (
                          <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700">
                            Already in Matters
                          </span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-3 text-[11.5px] text-[#6f685d]">
                        <span><strong>Case:</strong> {item.caseNumber}</span>
                        <span><strong>Bench:</strong> {item.bench}</span>
                        <span><strong>Next Hearing:</strong> {item.nextHearingDate}</span>
                        <span><strong>Files:</strong> {item.documents.length} (Docs, Orders &amp; SOPs)</span>
                      </div>
                    </div>
                  </div>
                </label>
              )
            })
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e4dfd5] pt-4">
          <span className="text-xs text-[#6f685d]">
            {selectedIds.length} {selectedIds.length === 1 ? 'case' : 'cases'} selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              className="rounded-xl border border-[#ddd7cd] bg-white px-4 py-2 text-xs font-medium text-[#4a4439] hover:bg-[#f0ece2]"
              onClick={onClose}
              type="button"
            >
              Cancel
            </button>
            <button
              className="rounded-xl border border-[#a64927] bg-white px-4 py-2 text-xs font-semibold text-[#a64927] hover:bg-[#fdf2ed] disabled:opacity-50"
              disabled={filtered.length === 0}
              onClick={handleImportAll}
              type="button"
            >
              Import All ({filtered.length})
            </button>
            <button
              className="rounded-xl bg-[#a64927] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8d3c1f] disabled:opacity-50"
              disabled={selectedIds.length === 0}
              onClick={handleConfirmImport}
              type="button"
            >
              Import Selected ({selectedIds.length})
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
