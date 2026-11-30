'use client'

import React, { useState } from 'react'
import type {
  ErpCaseRecord,
  ErpCaseUpdate,
  ErpCauseListItem,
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
    causeList: ErpCauseListItem[]
    myCases: ErpCaseRecord[]
    caseUpdates: ErpCaseUpdate[]
    isSample?: boolean
  }) => void
  onDisconnect: () => void
}

export const SAMPLE_MPHC_CASES: ErpCaseRecord[] = [
  {
    id: 'case-wp-14820',
    caseNumber: 'WP/14820/2026',
    matterName: 'MPHC WP 14820/2026 — Verma Infrastructure',
    court: 'High Court of Madhya Pradesh',
    bench: 'Jabalpur Bench',
    nextHearingDate: '2026-12-08',
    stage: 'Arguments / Interim Relief',
    opposingParty: 'State of Madhya Pradesh & Ors.',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'MPHC_WP_14820_2026_Order_Sheet.pdf',
        matter: 'MPHC WP 14820/2026 — Verma Infrastructure',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '412 KB',
        docKind: 'order-sheet',
      },
      {
        name: 'Cause_List_Notice_WP_14820.pdf',
        matter: 'MPHC WP 14820/2026 — Verma Infrastructure',
        detail: 'Synced from erp.mphc.gov.in • Case Document',
        tone: 'warm',
        size: '188 KB',
        docKind: 'document',
      },
      {
        name: 'MPHC_Writ_Compliance_SOP.pdf',
        matter: 'MPHC WP 14820/2026 — Verma Infrastructure',
        detail: 'Synced from erp.mphc.gov.in • SOP',
        tone: 'neutral',
        size: '240 KB',
        docKind: 'sop',
      },
    ],
  },
  {
    id: 'case-bpl-7712',
    caseNumber: 'MCRC/7712/2026',
    matterName: 'MPHC MCRC 7712/2026 — Bhopal Smart Infra',
    court: 'District & High Court Bench',
    bench: 'Bhopal Bench',
    nextHearingDate: '2026-12-11',
    stage: 'Final Arguments & Compliance',
    opposingParty: 'Bhopal Municipal Authority',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'Bhopal_MCRC_7712_Interim_Order.pdf',
        matter: 'MPHC MCRC 7712/2026 — Bhopal Smart Infra',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '355 KB',
        docKind: 'order-sheet',
      },
      {
        name: 'Bhopal_Hearing_SOP_Checklist.pdf',
        matter: 'MPHC MCRC 7712/2026 — Bhopal Smart Infra',
        detail: 'Synced from erp.mphc.gov.in • SOP',
        tone: 'warm',
        size: '196 KB',
        docKind: 'sop',
      },
    ],
  },
  {
    id: 'case-cra-4192',
    caseNumber: 'CRA/4192/2026',
    matterName: 'MPHC CRA 4192/2026 — Narmada Logistics',
    court: 'High Court of Madhya Pradesh',
    bench: 'Indore Bench',
    nextHearingDate: '2026-12-14',
    stage: 'Admission & Stay Application',
    opposingParty: 'Commercial Tax Dept.',
    assignedRole: 'Assigned Associate',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'CRA_4192_Stay_Petition_Copy.pdf',
        matter: 'MPHC CRA 4192/2026 — Narmada Logistics',
        detail: 'Synced from erp.mphc.gov.in • Petition',
        tone: 'neutral',
        size: '960 KB',
        docKind: 'document',
      },
    ],
  },
  {
    id: 'case-wp-15204',
    caseNumber: 'WP/15204/2026',
    matterName: 'MPHC WP 15204/2026 — Malwa Solar Energy',
    court: 'High Court of Madhya Pradesh',
    bench: 'Indore Bench',
    nextHearingDate: '2026-12-15',
    stage: 'Notice & Reply Filing',
    opposingParty: 'MPPMCL & State Power Grid',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'WP_15204_Notice_Order.pdf',
        matter: 'MPHC WP 15204/2026 — Malwa Solar Energy',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '310 KB',
        docKind: 'order-sheet',
      },
    ],
  },
  {
    id: 'case-fa-8841',
    caseNumber: 'FA/8841/2026',
    matterName: 'MPHC FA 8841/2026 — Vindhya Steel Works',
    court: 'High Court of Madhya Pradesh',
    bench: 'Jabalpur Bench',
    nextHearingDate: '2026-12-16',
    stage: 'Final Hearing',
    opposingParty: 'BHEL Ancillary Unit',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'FA_8841_Paperbook_Main.pdf',
        matter: 'MPHC FA 8841/2026 — Vindhya Steel Works',
        detail: 'Synced from erp.mphc.gov.in • Case Document',
        tone: 'neutral',
        size: '1.8 MB',
        docKind: 'document',
      },
    ],
  },
  {
    id: 'case-mcrc-9103',
    caseNumber: 'MCRC/9103/2026',
    matterName: 'MPHC MCRC 9103/2026 — Chambal Agro Traders',
    court: 'High Court of Madhya Pradesh',
    bench: 'Gwalior Bench',
    nextHearingDate: '2026-12-17',
    stage: 'Quashing Petition (482)',
    opposingParty: 'Economic Offences Wing',
    assignedRole: 'Assigned Associate',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'MCRC_9103_Status_Quo_Order.pdf',
        matter: 'MPHC MCRC 9103/2026 — Chambal Agro Traders',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '275 KB',
        docKind: 'order-sheet',
      },
    ],
  },
  {
    id: 'case-mp-3310',
    caseNumber: 'MP/3310/2026',
    matterName: 'MPHC MP 3310/2026 — Betwa Builders Pvt Ltd',
    court: 'High Court of Madhya Pradesh',
    bench: 'Bhopal Bench',
    nextHearingDate: '2026-12-18',
    stage: 'Article 227 Supervisory',
    opposingParty: 'RERA Appellate Respondent',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'MP_3310_RERA_Compliance_SOP.pdf',
        matter: 'MPHC MP 3310/2026 — Betwa Builders Pvt Ltd',
        detail: 'Synced from erp.mphc.gov.in • SOP',
        tone: 'warm',
        size: '220 KB',
        docKind: 'sop',
      },
    ],
  },
  {
    id: 'case-wa-1190',
    caseNumber: 'WA/1190/2026',
    matterName: 'MPHC WA 1190/2026 — Satpura Mining Corp',
    court: 'Division Bench • MPHC',
    bench: 'Jabalpur Bench',
    nextHearingDate: '2026-12-19',
    stage: 'Writ Appeal Admission',
    opposingParty: 'Dept. of Mineral Resources',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'WA_1190_Division_Bench_Order.pdf',
        matter: 'MPHC WA 1190/2026 — Satpura Mining Corp',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '390 KB',
        docKind: 'order-sheet',
      },
    ],
  },
  {
    id: 'case-aa-5402',
    caseNumber: 'AA/5402/2026',
    matterName: 'MPHC AA 5402/2026 — Rewa Expressway JV',
    court: 'Commercial Appellate Division',
    bench: 'Jabalpur Bench',
    nextHearingDate: '2026-12-21',
    stage: 'Section 37 Arbitration Appeal',
    opposingParty: 'MPRDC Authority',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'AA_5402_Arbitral_Award_Copy.pdf',
        matter: 'MPHC AA 5402/2026 — Rewa Expressway JV',
        detail: 'Synced from erp.mphc.gov.in • Case Document',
        tone: 'neutral',
        size: '1.4 MB',
        docKind: 'document',
      },
    ],
  },
  {
    id: 'case-wp-16105',
    caseNumber: 'WP/16105/2026',
    matterName: 'MPHC WP 16105/2026 — Ujjain Dairy Co-op',
    court: 'High Court of Madhya Pradesh',
    bench: 'Indore Bench',
    nextHearingDate: '2026-12-22',
    stage: 'Tax Assessment Challenge',
    opposingParty: 'Commissioner of GST',
    assignedRole: 'Assigned Associate',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'WP_16105_GST_ShowCause_SOP.pdf',
        matter: 'MPHC WP 16105/2026 — Ujjain Dairy Co-op',
        detail: 'Synced from erp.mphc.gov.in • SOP',
        tone: 'warm',
        size: '205 KB',
        docKind: 'sop',
      },
    ],
  },
  {
    id: 'case-conc-204',
    caseNumber: 'CONC/204/2026',
    matterName: 'MPHC CONC 204/2026 — Gwalior Textiles Ltd',
    court: 'High Court of Madhya Pradesh',
    bench: 'Gwalior Bench',
    nextHearingDate: '2026-12-23',
    stage: 'Contempt Notice Issued',
    opposingParty: 'Municipal Commissioner Gwalior',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'CONC_204_Contempt_Order.pdf',
        matter: 'MPHC CONC 204/2026 — Gwalior Textiles Ltd',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '295 KB',
        docKind: 'order-sheet',
      },
    ],
  },
  {
    id: 'case-wp-16990',
    caseNumber: 'WP/16990/2026',
    matterName: 'MPHC WP 16990/2026 — Bhopal MedTech Labs',
    court: 'High Court of Madhya Pradesh',
    bench: 'Bhopal Bench',
    nextHearingDate: '2026-12-26',
    stage: 'Tender Disqualification Stay',
    opposingParty: 'MP Health Services Corp',
    assignedRole: 'Lead Counsel',
    sourceUrl: 'https://erp.mphc.gov.in/',
    lastSyncedAt: new Date().toISOString(),
    documents: [
      {
        name: 'WP_16990_Tender_Stay_Order.pdf',
        matter: 'MPHC WP 16990/2026 — Bhopal MedTech Labs',
        detail: 'Synced from erp.mphc.gov.in • Order Sheet',
        tone: 'accent',
        size: '340 KB',
        docKind: 'order-sheet',
      },
    ],
  },
]

export const SAMPLE_MPHC_CAUSE_LIST: ErpCauseListItem[] = [
  {
    id: 'cl-1',
    serialNo: 'Item 14',
    caseNumber: 'WP/14820/2026',
    caseTitle: 'MPHC WP 14820/2026 — Verma Infrastructure',
    court: 'High Court of MP • Courtroom 4',
    bench: 'Jabalpur Bench',
    hearingDate: '2026-12-08',
    stage: 'Arguments / Interim Relief',
    orderPdfName: 'MPHC_WP_14820_2026_Order_Sheet.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-2',
    serialNo: 'Item 07',
    caseNumber: 'MCRC/7712/2026',
    caseTitle: 'MPHC MCRC 7712/2026 — Bhopal Smart Infra',
    court: 'Bhopal Commercial Bench • Hall 2',
    bench: 'Bhopal Bench',
    hearingDate: '2026-12-11',
    stage: 'Final Arguments & Compliance',
    orderPdfName: 'Bhopal_MCRC_7712_Interim_Order.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-3',
    serialNo: 'Item 29',
    caseNumber: 'CRA/4192/2026',
    caseTitle: 'MPHC CRA 4192/2026 — Narmada Logistics',
    court: 'High Court of MP • Courtroom 11',
    bench: 'Indore Bench',
    hearingDate: '2026-12-14',
    stage: 'Admission & Stay Application',
    hasNewOrder: false,
  },
  {
    id: 'cl-4',
    serialNo: 'Item 18',
    caseNumber: 'WP/15204/2026',
    caseTitle: 'MPHC WP 15204/2026 — Malwa Solar Energy',
    court: 'High Court of MP • Courtroom 6',
    bench: 'Indore Bench',
    hearingDate: '2026-12-15',
    stage: 'Notice & Reply Filing',
    orderPdfName: 'WP_15204_Notice_Order.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-5',
    serialNo: 'Item 03',
    caseNumber: 'FA/8841/2026',
    caseTitle: 'MPHC FA 8841/2026 — Vindhya Steel Works',
    court: 'High Court of MP • Courtroom 2',
    bench: 'Jabalpur Bench',
    hearingDate: '2026-12-16',
    stage: 'Final Hearing',
    hasNewOrder: false,
  },
  {
    id: 'cl-6',
    serialNo: 'Item 22',
    caseNumber: 'MCRC/9103/2026',
    caseTitle: 'MPHC MCRC 9103/2026 — Chambal Agro Traders',
    court: 'High Court of MP • Courtroom 8',
    bench: 'Gwalior Bench',
    hearingDate: '2026-12-17',
    stage: 'Quashing Petition (482)',
    orderPdfName: 'MCRC_9103_Status_Quo_Order.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-7',
    serialNo: 'Item 11',
    caseNumber: 'MP/3310/2026',
    caseTitle: 'MPHC MP 3310/2026 — Betwa Builders Pvt Ltd',
    court: 'Bhopal Commercial Bench • Hall 1',
    bench: 'Bhopal Bench',
    hearingDate: '2026-12-18',
    stage: 'Article 227 Supervisory',
    hasNewOrder: false,
  },
  {
    id: 'cl-8',
    serialNo: 'Item 05',
    caseNumber: 'WA/1190/2026',
    caseTitle: 'MPHC WA 1190/2026 — Satpura Mining Corp',
    court: 'Division Bench • Courtroom 1',
    bench: 'Jabalpur Bench',
    hearingDate: '2026-12-19',
    stage: 'Writ Appeal Admission',
    orderPdfName: 'WA_1190_Division_Bench_Order.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-9',
    serialNo: 'Item 16',
    caseNumber: 'AA/5402/2026',
    caseTitle: 'MPHC AA 5402/2026 — Rewa Expressway JV',
    court: 'Commercial Division • Courtroom 3',
    bench: 'Jabalpur Bench',
    hearingDate: '2026-12-21',
    stage: 'Section 37 Arbitration Appeal',
    hasNewOrder: false,
  },
  {
    id: 'cl-10',
    serialNo: 'Item 27',
    caseNumber: 'WP/16105/2026',
    caseTitle: 'MPHC WP 16105/2026 — Ujjain Dairy Co-op',
    court: 'High Court of MP • Courtroom 9',
    bench: 'Indore Bench',
    hearingDate: '2026-12-22',
    stage: 'Tax Assessment Challenge',
    hasNewOrder: false,
  },
  {
    id: 'cl-11',
    serialNo: 'Item 09',
    caseNumber: 'CONC/204/2026',
    caseTitle: 'MPHC CONC 204/2026 — Gwalior Textiles Ltd',
    court: 'High Court of MP • Courtroom 5',
    bench: 'Gwalior Bench',
    hearingDate: '2026-12-23',
    stage: 'Contempt Notice Issued',
    orderPdfName: 'CONC_204_Contempt_Order.pdf',
    hasNewOrder: true,
  },
  {
    id: 'cl-12',
    serialNo: 'Item 12',
    caseNumber: 'WP/16990/2026',
    caseTitle: 'MPHC WP 16990/2026 — Bhopal MedTech Labs',
    court: 'Bhopal Bench • Hall 3',
    bench: 'Bhopal Bench',
    hearingDate: '2026-12-26',
    stage: 'Tender Disqualification Stay',
    orderPdfName: 'WP_16990_Tender_Stay_Order.pdf',
    hasNewOrder: true,
  },
]

export const SAMPLE_MPHC_UPDATES: ErpCaseUpdate[] = [
  {
    id: 'upd-1',
    caseNumber: 'MCRC/7712/2026',
    matterName: 'MPHC MCRC 7712/2026 — Bhopal Smart Infra',
    bench: 'Bhopal Bench',
    updateType: 'order',
    title: 'New Order Sheet Uploaded: Bhopal_MCRC_7712_Interim_Order.pdf',
    detail: 'Interim compliance direction issued; next listing confirmed for 11 Dec 2026.',
    timestamp: '10 mins ago',
    pdfName: 'Bhopal_MCRC_7712_Interim_Order.pdf',
  },
  {
    id: 'upd-2',
    caseNumber: 'WP/14820/2026',
    matterName: 'MPHC WP 14820/2026 — Verma Infrastructure',
    bench: 'Jabalpur Bench',
    updateType: 'listing',
    title: 'Listed on Daily Cause List (Item 14)',
    detail: 'Courtroom 4 • Arguments / Interim Relief scheduled for 08 Dec 2026.',
    timestamp: '1 hr ago',
    pdfName: 'Cause_List_Notice_WP_14820.pdf',
  },
  {
    id: 'upd-3',
    caseNumber: 'CRA/4192/2026',
    matterName: 'MPHC CRA 4192/2026 — Narmada Logistics',
    bench: 'Indore Bench',
    updateType: 'hearing',
    title: 'Next Hearing Date Confirmed: 14 Dec 2026',
    detail: 'Admission & Stay Application listed before Courtroom 11.',
    timestamp: 'Yesterday',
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
        causeList: data.causeList || [],
        myCases: data.myCases || [],
        caseUpdates: data.caseUpdates || [],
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
    const filteredCases =
      roleScope === 'associate'
        ? SAMPLE_MPHC_CASES.filter((c) => c.assignedRole === 'Assigned Associate')
        : SAMPLE_MPHC_CASES

    const allowedMatterNames = new Set(filteredCases.map((c) => c.matterName))
    const filteredMatters: ErpMatterMetadata[] = filteredCases.map((c) => ({
      caseNumber: c.caseNumber,
      matterName: c.matterName,
      court: c.court,
      bench: c.bench,
      nextHearingDate: c.nextHearingDate,
      stage: c.stage,
      opposingParty: c.opposingParty,
      assignedRole: c.assignedRole,
      sourceUrl: c.sourceUrl,
      lastSyncedAt: c.lastSyncedAt,
    }))
    const filteredDocs = filteredCases.flatMap((c) => c.documents)
    const filteredCauseList = SAMPLE_MPHC_CAUSE_LIST.filter((cl) =>
      allowedMatterNames.has(cl.caseTitle),
    )
    const filteredUpdates = SAMPLE_MPHC_UPDATES.filter((u) =>
      allowedMatterNames.has(u.matterName),
    )

    onSyncSuccess({
      erpUrl,
      userId: userId || 'advocate@mphc-erp',
      syncedAt: new Date().toISOString(),
      syncOptions,
      roleScope,
      matters: filteredMatters,
      documents: filteredDocs,
      causeList: filteredCauseList,
      myCases: filteredCases,
      caseUpdates: filteredUpdates,
      isSample: true,
    })

    setStatusMessage({
      type: 'info',
      text: `Synced sample MPHC ERP (${filteredCases.length} cases, ${filteredCauseList.length} cause list items). Use "Import from ERP" to create Matters.`,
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
              Fetch Cause List, My Cases, and Case Tracker updates from your ERP. Documents stay in
              ERP Management until you import selected cases into Matters.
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
                Account: {initialUserId || 'Authorized User'} • {syncedMattersCount} imported matters •{' '}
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
                <span>My Cases &amp; Cause List</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.syncDocuments}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, syncDocuments: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>Order Sheets &amp; SOPs (on Import)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={syncOptions.syncHearings}
                  onChange={(e) =>
                    setSyncOptions((prev) => ({ ...prev, syncHearings: e.target.checked }))
                  }
                  type="checkbox"
                />
                <span>Case Tracker &amp; Hearing Dates</span>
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
                <span>Firm Admin (All ERP Cases)</span>
              </label>
              <label className="flex items-center gap-2 text-xs text-[#38332b]">
                <input
                  checked={roleScope === 'associate'}
                  name="erp-role-scope"
                  onChange={() => setRoleScope('associate')}
                  type="radio"
                />
                <span>Associate (Assigned Cases Only)</span>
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
                Close
              </button>
              <button
                className="rounded-xl bg-[#a64927] px-4 py-2 text-xs font-semibold text-white hover:bg-[#8d3c1f] disabled:opacity-60"
                disabled={loading}
                type="submit"
              >
                {loading ? 'Connecting ERP...' : 'Connect & Fetch ERP'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
