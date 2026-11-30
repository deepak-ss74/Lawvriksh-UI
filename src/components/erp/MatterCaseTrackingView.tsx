'use client'

import React from 'react'
import type { ErpCaseUpdate, ErpMatterMetadata } from '@/lib/erp/types'

type MatterCaseTrackingViewProps = {
  matterName: string
  erpMeta?: ErpMatterMetadata
  updates: ErpCaseUpdate[]
  onOpenErpManagement: () => void
  onSyncNow: () => void
}

export function MatterCaseTrackingView({
  matterName,
  erpMeta,
  updates,
  onOpenErpManagement,
  onSyncNow,
}: MatterCaseTrackingViewProps) {
  const matterUpdates = updates.filter(
    (u) =>
      u.matterName === matterName ||
      (erpMeta?.caseNumber && u.caseNumber === erpMeta.caseNumber),
  )

  return (
    <div className="matter-tracking-workspace">
      <div className="erp-mgmt-header-card">
        <div className="erp-mgmt-header-left">
          <div className="erp-mgmt-eyebrow">
            <span className={`erp-status-dot ${erpMeta ? 'online' : ''}`} />
            <span>Matter Case Tracking {erpMeta?.bench ? `• ${erpMeta.bench}` : ''}</span>
          </div>
          <h1>{matterName}</h1>
          <p>
            {erpMeta
              ? `${erpMeta.caseNumber} • ${erpMeta.court} • Stage: ${erpMeta.stage} • Next Hearing: ${erpMeta.nextHearingDate}`
              : 'This matter is not linked to an ERP case yet. Connect and import from ERP Management to receive live tracking updates.'}
          </p>
        </div>
        <div className="erp-mgmt-header-actions">
          <button className="erp-btn-secondary" onClick={onOpenErpManagement} type="button">
            Open ERP Management
          </button>
          <button className="erp-btn-primary" onClick={onSyncNow} type="button">
            Sync Updates
          </button>
        </div>
      </div>

      {matterUpdates.length === 0 ? (
        <div className="erp-empty-card">
          <h3>No ERP tracking updates recorded for this matter</h3>
          <p>
            Once this matter is synced via the ERP Case Tracker API, all order sheet uploads,
            hearing date changes, and cause-list appearances for this case will appear here.
          </p>
          <button className="erp-btn-primary" onClick={onOpenErpManagement} type="button">
            Go to ERP Management
          </button>
        </div>
      ) : (
        <div className="erp-tracker-feed">
          {matterUpdates.map((upd) => (
            <div className="erp-update-card" key={upd.id}>
              <div className="erp-update-top">
                <div className="erp-update-badges">
                  <span className={`erp-type-pill ${upd.updateType}`}>{upd.updateType.toUpperCase()}</span>
                  <span className="erp-case-no">{upd.caseNumber}</span>
                  <span className="erp-bench-pill">{upd.bench}</span>
                </div>
                <span className="erp-muted">{upd.timestamp}</span>
              </div>
              <h4>{upd.title}</h4>
              <p>{upd.detail}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
