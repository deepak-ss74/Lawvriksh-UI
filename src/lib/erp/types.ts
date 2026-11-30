export type ErpSyncOptions = {
  syncMatters: boolean
  syncDocuments: boolean
  syncHearings: boolean
  enableTimeEntry: boolean
}

export type ErpRoleScope = 'firm-admin' | 'associate'

export type ErpMatterMetadata = {
  caseNumber: string
  matterName: string
  court: string
  bench?: string
  nextHearingDate: string
  stage: string
  opposingParty?: string
  assignedRole?: string
  sourceUrl: string
  lastSyncedAt: string
}

export type ErpSyncedDocument = {
  name: string
  matter: string
  detail: string
  tone: 'neutral' | 'accent' | 'warm'
  size?: string
  sourceUrl?: string
  docKind?: 'document' | 'order-sheet' | 'sop'
}

export type ErpCauseListItem = {
  id: string
  serialNo: string
  caseNumber: string
  caseTitle: string
  court: string
  bench: string
  hearingDate: string
  stage: string
  orderPdfName?: string
  hasNewOrder?: boolean
}

export type ErpCaseRecord = {
  id: string
  caseNumber: string
  matterName: string
  court: string
  bench: string
  nextHearingDate: string
  stage: string
  opposingParty?: string
  assignedRole?: string
  sourceUrl: string
  lastSyncedAt: string
  documents: ErpSyncedDocument[]
}

export type ErpCaseUpdate = {
  id: string
  caseNumber: string
  matterName: string
  bench: string
  updateType: 'order' | 'hearing' | 'listing' | 'compliance'
  title: string
  detail: string
  timestamp: string
  pdfName?: string
}

export type ErpTimeEntryPayload = {
  erpUrl: string
  matterName: string
  caseNumber?: string
  durationMinutes: number
  workSummary: string
  billable: boolean
  entryDate: string
}

export type ErpTimeEntryReceipt = {
  id: string
  status: 'recorded' | 'queued'
  matterName: string
  caseNumber?: string
  durationMinutes: number
  workSummary: string
  billable: boolean
  entryDate: string
  recordedAt: string
}

export type ErpConnectResponse = {
  ok: boolean
  mode: 'live' | 'error'
  code?:
    | 'INVALID_INPUT'
    | 'UNREACHABLE'
    | 'CAPTCHA_REQUIRED'
    | 'JS_ENCRYPTION_REQUIRED'
    | 'AUTH_FAILED'
    | 'NO_DATA_FOUND'
  message: string
  erpUrl: string
  userId?: string
  syncedAt?: string
  matters?: ErpMatterMetadata[]
  documents?: ErpSyncedDocument[]
  causeList?: ErpCauseListItem[]
  myCases?: ErpCaseRecord[]
  caseUpdates?: ErpCaseUpdate[]
  stats?: {
    mattersCount: number
    documentsCount: number
    hearingsCount: number
  }
}
