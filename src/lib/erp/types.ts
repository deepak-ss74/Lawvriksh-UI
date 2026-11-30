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
  stats?: {
    mattersCount: number
    documentsCount: number
    hearingsCount: number
  }
}
