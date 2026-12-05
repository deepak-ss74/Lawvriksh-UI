'use client'

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { ErpIntegrationModal } from '@/components/erp/ErpIntegrationModal'
import { ErpImportModal } from '@/components/erp/ErpImportModal'
import { ErpTimeEntryModal } from '@/components/erp/ErpTimeEntryModal'
import { GlobalCaseTrackingWorkspace, type StandaloneTrackedCase } from '@/components/erp/GlobalCaseTrackingWorkspace'
import { MatterCaseTrackingView } from '@/components/erp/MatterCaseTrackingView'
import type {
  ErpCaseRecord,
  ErpCaseUpdate,
  ErpCauseListItem,
  ErpMatterMetadata,
  ErpRoleScope,
  ErpSyncOptions,
  ErpSyncedDocument,
  ErpTimeEntryReceipt,
} from '@/lib/erp/types'

type IconName =
  | 'arrow'
  | 'briefcase'
  | 'building'
  | 'chat'
  | 'chat-plus'
  | 'chevron'
  | 'chevron-right'
  | 'clock'
  | 'close'
  | 'draft'
  | 'expand'
  | 'file'
  | 'folder'
  | 'globe'
  | 'grip'
  | 'home'
  | 'library'
  | 'lock'
  | 'map'
  | 'menu'
  | 'mic'
  | 'monitor'
  | 'moon'
  | 'more'
  | 'more-vertical'
  | 'move'
  | 'note'
  | 'paperclip'
  | 'pin'
  | 'plus'
  | 'scale'
  | 'search'
  | 'settings'
  | 'share'
  | 'shield'
  | 'sidebar-collapsed'
  | 'sidebar-toggle'
  | 'spark'
  | 'sun'
  | 'table'
  | 'think'
  | 'trash'
  | 'tune'
  | 'user'

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>,
    briefcase: <><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2" /></>,
    building: <><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" /></>,
    chat: <path d="M21 14a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" />,
    'chat-plus': <><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /><path d="M12 7v6M9 10h6" /></>,
    chevron: <path d="m8 10 4 4 4-4" />,
    'chevron-right': <path d="m9 18 6-6-6-6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    close: <><path d="m6 6 12 12" /><path d="M18 6 6 18" /></>,
    draft: <><path d="M12 19l7-7 3 3-7 7-3-3z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z" /><path d="M2 2l7.586 7.586" /><circle cx="11" cy="11" r="2" /></>,
    expand: <><polyline points="15 3 21 3 21 9" /><polyline points="9 21 3 21 3 15" /><line x1="21" y1="3" x2="14" y2="10" /><line x1="3" y1="21" x2="10" y2="14" /></>,
    file: <><path d="M6 2h8l4 4v16H6z" /><path d="M14 2v5h5M9 13h6M9 17h6" /></>,
    folder: <path d="M3 7h7l2 2h9v10H3z" />,
    globe: <><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></>,
    grip: <><circle cx="8" cy="6" r="1.5" fill="currentColor" stroke="none" /><circle cx="16" cy="6" r="1.5" fill="currentColor" stroke="none" /><circle cx="8" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="16" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="8" cy="18" r="1.5" fill="currentColor" stroke="none" /><circle cx="16" cy="18" r="1.5" fill="currentColor" stroke="none" /></>,
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v11h14V10M9 21v-7h6v7" /></>,
    library: <><path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l3-1 3 15-3 1z" /></>,
    lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
    map: <><circle cx="7" cy="6" r="2" /><circle cx="17" cy="7" r="2" /><circle cx="12" cy="18" r="2" /><path d="M8.8 7 15 7M8 7.5l3 8.5M16 9l-3 7" /></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
    mic: <><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v4M8 23h8" /></>,
    monitor: <><rect x="2" y="3" width="20" height="14" rx="2" /><path d="M8 21h8M12 17v4" /></>,
    moon: <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />,
    more: <><circle cx="5" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.7" fill="currentColor" stroke="none" /></>,
    'more-vertical': <><circle cx="12" cy="5" r="1.8" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" /><circle cx="12" cy="19" r="1.8" fill="currentColor" stroke="none" /></>,
    move: <><path d="m5 9-3 3 3 3M9 5l3-3 3 3M15 19l-3 3-3-3M19 9l3 3-3 3M2 12h20M12 2v20" /></>,
    note: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 3v3M15 3v3M8 10h8M8 14h6" /></>,
    paperclip: <path d="m20 12-8.5 8.5a5 5 0 0 1-7-7L14 4a3 3 0 0 1 4 4l-9 9a1 1 0 0 1-2-2l8-8" />,
    pin: <><path d="m9 4 6 6" /><path d="m14 3 7 7-3 1-4 4-1 4-8-8 4-1 4-4z" /><path d="m8 16-5 5" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    scale: <><path d="M12 3v18M6 7l6-3 6 3" /><path d="M3 13l3-6 3 6a3 3 0 0 1-6 0zM15 13l3-6 3 6a3 3 0 0 1-6 0z" /><path d="M9 21h6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-4V21a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L4.2 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 3 14H2.8v-4H3a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L4.2 7 7 4.2l.1.1A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-1.6v-.2h4V3a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 7l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2v4H21a1.7 1.7 0 0 0-1.6 1z" /></>,
    share: <><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" /><polyline points="16 6 12 2 8 6" /><line x1="12" y1="2" x2="12" y2="15" /></>,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    'sidebar-collapsed': <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 3v18" /><path d="m13 9 3 3-3 3" /></>,
    'sidebar-toggle': <><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 3v18" /><path d="m15 9-3 3 3 3" /></>,
    spark: <><path d="m12 3 1.2 4.3a5 5 0 0 0 3.5 3.5L21 12l-4.3 1.2a5 5 0 0 0-3.5 3.5L12 21l-1.2-4.3a5 5 0 0 0-3.5-3.5L3 12l4.3-1.2a5 5 0 0 0 3.5-3.5z" /></>,
    sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" /></>,
    table: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16M15 4v16" /></>,
    think: <><path d="M9 18h6M10 22h4" /><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1 .23 2.23 1.5 3.5.76.76 1.23 1.52 1.41 2.5h6.18z" /></>,
    trash: <><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>,
    tune: <><path d="M4 8h8M16 8h4M4 16h4M12 16h8M12 5v6M8 13v6" /></>,
    user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  }

  return (
    <svg
      aria-hidden="true"
      className="icon"
      fill="none"
      height={size}
      viewBox="0 0 24 24"
      width={size}
    >
      {paths[name]}
    </svg>
  )
}

export type MatterChat = {
  id: string
  title: string
  time: string
  matter: string
  mode?: 'ask' | 'draft'
  pinned?: boolean
  updatedAt: number
  query?: string
  thinkingLabel?: string
  responseHeading?: string
  responseParagraphs?: string[]
  sources?: string[]
  files?: string[]
}

export type SavedNote = {
  id: string
  title: string
  body: string
  matter: string
  updated: string
}

export type DocumentCategory = 'case-record' | 'chat-attachment'

export interface AppDocument {
  name: string
  detail: string
  tone: string
  matter: string
  category: DocumentCategory
  size: string
  inChronology: boolean
  sourceUrl?: string
}

import {
  initialMatters,
  initialChats,
  initialDocuments,
  initialNotes,
  matterDetails,
  type MatterDetail,
} from './v4-sample-data'

const suggestions = [
  { title: 'Summarise this matter', hint: 'Get the key facts and risks', icon: 'spark' as IconName },
  { title: 'Draft a case update', hint: 'Create a client-ready note', icon: 'file' as IconName },
  { title: 'What needs attention?', hint: 'Find deadlines and gaps', icon: 'clock' as IconName },
]

const matterTools: { title: string; icon: IconName; prompt?: string; count?: string }[] = [
  { title: 'Overview', icon: 'briefcase', prompt: 'Give me a concise overview of this matter' },
  { title: 'Documents', icon: 'folder' },
  { title: 'Case mapping', icon: 'map', prompt: 'Map the parties, claims, issues, and evidence in this matter' },
  { title: 'Chronology', icon: 'clock', prompt: 'Build a chronology of the key events in this matter' },
  { title: 'Tabular review', icon: 'table', prompt: 'Create a table of the key documents and findings' },
  { title: 'Drafts', icon: 'file', prompt: 'Help me create a new legal draft for this matter' },
  { title: 'Notes', icon: 'note', prompt: 'Create a structured matter note' },
  { title: 'Hearing prep', icon: 'spark', prompt: 'Prepare a hearing checklist and argument outline' },
]

export type MobileToolsMode = 'default' | 'fab-sheet' | 'header-pill' | 'top-strip'

export default function App({
  mobileToolsMode = 'default',
}: {
  mobileToolsMode?: MobileToolsMode
} = {}) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [fileScope, setFileScope] = useState<'in-chat' | 'all' | 'matrix' | 'matter' | 'global'>('in-chat')
  const [drawerSearch, setDrawerSearch] = useState('')
  const [selectedMatrixMatter, setSelectedMatrixMatter] = useState<string | null>(null)
  const [allFilesLimit, setAllFilesLimit] = useState(12)
  const [newChatFiles, setNewChatFiles] = useState<string[]>([])
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [matterMenuOpen, setMatterMenuOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [matterMoreOpen, setMatterMoreOpen] = useState(false)
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false)
  const [pendingMatterTool, setPendingMatterTool] = useState('')
  const [activeTool, setActiveTool] = useState('Ask LawVriksh')
  const [allMattersSearch, setAllMattersSearch] = useState('')
  const [allMattersCategoryTab, setAllMattersCategoryTab] = useState<'All' | 'ERP Imported' | 'Litigation' | 'Arbitration' | 'Corporate & Regulatory' | 'IP & Tech'>('All')
  const [allMattersSort, setAllMattersSort] = useState<'modification_latest' | 'created_latest' | 'newest' | 'oldest'>('modification_latest')
  const [allMattersViewMode, setAllMattersViewMode] = useState<'grid' | 'table'>('grid')
  const [overviewInput, setOverviewInput] = useState('')
  const [matterHubTab, setMatterHubTab] = useState<'chats' | 'overview' | 'sources'>('chats')
  const [matterOverviewOnly, setMatterOverviewOnly] = useState(false)
  const [query, setQuery] = useState('')
  const [composerMode, setComposerMode] = useState<'ask' | 'draft'>('ask')
  const [researchMode, setResearchMode] = useState(false)
  const [attachedFile, setAttachedFile] = useState('')
  const [isComposerDragActive, setIsComposerDragActive] = useState(false)
  const [activeChat, setActiveChat] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [matters, setMatters] = useState(initialMatters)
  const [chats, setChats] = useState(initialChats)
  const [expandedMatter, setExpandedMatter] = useState('Asterix Precision Castings')
  const [matterActions, setMatterActions] = useState('')
  const [chatActions, setChatActions] = useState('')
  const [pinnedMatters, setPinnedMatters] = useState<string[]>([])
  const [matterSearchOpen, setMatterSearchOpen] = useState(false)
  const [matterSearch, setMatterSearch] = useState('')
  const [mattersSectionOpen, setMattersSectionOpen] = useState(true)
  const [recentSearchOpen, setRecentSearchOpen] = useState(false)
  const [recentSearch, setRecentSearch] = useState('')
  const [recentSectionOpen, setRecentSectionOpen] = useState(true)
  const [librarySearch, setLibrarySearch] = useState('')
  const [noteSearch, setNoteSearch] = useState('')
  const [notes, setNotes] = useState<SavedNote[]>(initialNotes)
  const [selectedNoteId, setSelectedNoteId] = useState(initialNotes[0].id)
  const [documents, setDocuments] = useState<AppDocument[]>(initialDocuments)
  const [docCategoryTab, setDocCategoryTab] = useState<'all' | 'case-record' | 'chat-attachment'>('all')
  const [selectedFolder, setSelectedFolder] = useState<string>('all')
  const [libraryViewMode, setLibraryViewMode] = useState<'table' | 'grid'>('table')
  const [matterDocsViewMode, setMatterDocsViewMode] = useState<'list' | 'grid'>('list')
  const [matterDocsSearch, setMatterDocsSearch] = useState('')
  const [docSortOrder, setDocSortOrder] = useState<'newest' | 'oldest'>('newest')
  const [previewSection, setPreviewSection] = useState<string>('All')
  const [pendingRemainingDocsImport, setPendingRemainingDocsImport] = useState<{
    filNo: string
    caseNumber: string
    matterName: string
  } | null>(null)
  const [previewPdfDoc, setPreviewPdfDoc] = useState<{
    name: string
    matter: string
    detail: string
    sourceUrl?: string
  } | null>(null)
  const [selectedMatterDocs, setSelectedMatterDocs] = useState<string[]>([])
  const [matterDocSection, setMatterDocSection] = useState<string>('All')
  const [customDocSections, setCustomDocSections] = useState<string[]>([])
  const [addingDocSection, setAddingDocSection] = useState(false)
  const [newDocSectionInput, setNewDocSectionInput] = useState('')
  const [folderSearch, setFolderSearch] = useState<string>('')
  const [drawerDocTab, setDrawerDocTab] = useState<'case-record' | 'chat-attachment'>('case-record')
  const [matter, setMatter] = useState('Asterix Precision Castings')
  const [floatingDockExpanded, setFloatingDockExpanded] = useState(false)
  const [pinnedDockTools, setPinnedDockTools] = useState<string[]>(['Tabular review', 'Notes'])
  const [rightChatPanelOpen, setRightChatPanelOpen] = useState(false)
  const [rightChatHistoryOpen, setRightChatHistoryOpen] = useState(false)
  const [floatingDiscoveryOpen, setFloatingDiscoveryOpen] = useState(false)
  const [dockMinimized, setDockMinimized] = useState(false)
  const [dockMatter, setDockMatter] = useState<string | null>(null)
  const [dockPosition, setDockPosition] = useState<'right' | 'bottom'>('right')
  const [dockRightSlot, setDockRightSlot] = useState<'upper' | 'middle' | 'bottom'>('middle')
  const [isDraggingDock, setIsDraggingDock] = useState(false)
  const [dockBallPhase, setDockBallPhase] = useState<'open' | 'ball' | 'traveling'>('open')
  const [mobileToolsSheetOpen, setMobileToolsSheetOpen] = useState(false)
  const [dockDragPos, setDockDragPos] = useState<{ x: number; y: number } | null>(null)
  const [snapTarget, setSnapTarget] = useState<'right' | 'bottom' | null>(null)
  const [snapRightSlot, setSnapRightSlot] = useState<'upper' | 'middle' | 'bottom'>('middle')
  const [erpModalOpen, setErpModalOpen] = useState(false)
  const [erpImportModalOpen, setErpImportModalOpen] = useState(false)
  const [pendingErpImportAfterLogin, setPendingErpImportAfterLogin] = useState(false)
  const [erpSetupState, setErpSetupState] = useState<{ open: boolean; label: string }>({
    open: false,
    label: '',
  })
  const [erpTimeModalOpen, setErpTimeModalOpen] = useState(false)
  const [erpConnected, setErpConnected] = useState(false)
  const [erpHydrated, setErpHydrated] = useState(false)
  const [erpUrl, setErpUrl] = useState('https://erp.mphc.gov.in/login')
  const [erpUserId, setErpUserId] = useState('')
  const [erpLastSyncedAt, setErpLastSyncedAt] = useState<string | null>(null)
  const [erpSyncOptions, setErpSyncOptions] = useState<ErpSyncOptions>({
    syncMatters: true,
    syncDocuments: true,
    syncHearings: true,
    enableTimeEntry: true,
  })
  const [erpRoleScope, setErpRoleScope] = useState<ErpRoleScope>('firm-admin')
  const [erpMattersMap, setErpMattersMap] = useState<Record<string, ErpMatterMetadata>>({})
  const [erpCauseList, setErpCauseList] = useState<ErpCauseListItem[]>([])
  const [erpMyCases, setErpMyCases] = useState<ErpCaseRecord[]>([])
  const [erpCaseUpdates, setErpCaseUpdates] = useState<StandaloneTrackedCase[]>([
    {
      id: 'cnr-asterix-1',
      caseNumber: 'COM.O.S. 402/2026',
      cnrNumber: 'KABR01-004021-2026',
      matterName: 'Asterix Precision Castings',
      bench: 'Commercial Court, Bengaluru',
      updateType: 'hearing',
      title: 'Preliminary Issues & Section 9 Interim Hearing Listed',
      detail: 'Arguments on interim injunction & bank guarantee scheduled.',
      hearingDate: '2026-12-04',
      hearingStatement: 'Rejoinder on Section 9 application taken on record by Court.',
      pdfName: 'Asterix_Interim_Order_14Nov2026.pdf',
      timestamp: 'Today',
      sourceType: 'cnr',
    },
    {
      id: 'cnr-zenith-2',
      caseNumber: 'ADMIRALTY SUIT 18/2026',
      cnrNumber: 'GJHC24-009182-2026',
      matterName: 'Zenith Petrochemicals Ltd.',
      bench: 'High Court of Gujarat (Admiralty)',
      updateType: 'order',
      title: 'Vessel Arrest & Security Compliance Order Uploaded',
      detail: 'Court directed port authority compliance and counter-affidavit filing.',
      hearingDate: '2027-01-15',
      hearingStatement: 'Parties to exchange vessel inspection memo prior to next date.',
      pdfName: 'Zenith_Admiralty_Order_Sheet.pdf',
      timestamp: 'Yesterday',
      sourceType: 'cnr',
    },
  ])
  const [trackedErpCases, setTrackedErpCases] = useState<string[]>([])
  const [erpTimeEntries, setErpTimeEntries] = useState<ErpTimeEntryReceipt[]>([])
  const [themeMode, setThemeMode] = useState<'light' | 'dark' | 'system'>('system')
  const [systemPrefersDark, setSystemPrefersDark] = useState(false)
  const [themeMenuOpen, setThemeMenuOpen] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem('lawvriksh-theme')
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      setThemeMode(saved)
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    setSystemPrefersDark(media.matches)
    const onChange = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem('lawvriksh-erp-state')
      if (raw) {
        const saved = JSON.parse(raw) as {
          erpConnected?: boolean
          erpUrl?: string
          erpUserId?: string
          erpLastSyncedAt?: string | null
          erpCauseList?: ErpCauseListItem[]
          erpMyCases?: ErpCaseRecord[]
          erpCaseUpdates?: StandaloneTrackedCase[]
          trackedErpCases?: string[]
          erpMattersMap?: Record<string, ErpMatterMetadata>
          erpDocuments?: AppDocument[]
          savedMatters?: string[]
        }
        const hasCases = Array.isArray(saved.erpMyCases) && saved.erpMyCases.length > 0
        if (saved.erpConnected && hasCases) setErpConnected(true)
        if (saved.erpUrl) setErpUrl(saved.erpUrl)
        if (saved.erpUserId) setErpUserId(saved.erpUserId)
        if (saved.erpLastSyncedAt) setErpLastSyncedAt(saved.erpLastSyncedAt)
        if (Array.isArray(saved.erpCauseList)) setErpCauseList(saved.erpCauseList)
        if (Array.isArray(saved.erpMyCases)) setErpMyCases(saved.erpMyCases)
        if (Array.isArray(saved.erpCaseUpdates) && saved.erpCaseUpdates.length > 0) {
          setErpCaseUpdates(saved.erpCaseUpdates)
        }
        if (Array.isArray(saved.trackedErpCases)) setTrackedErpCases(saved.trackedErpCases)
        if (Array.isArray(saved.erpDocuments) && saved.erpDocuments.length > 0) {
          setDocuments((prev) => {
            const seen = new Set(prev.map((d) => `${d.matter}::${d.name}`))
            const restored = saved.erpDocuments!.filter((d) => !seen.has(`${d.matter}::${d.name}`))
            return [...restored, ...prev]
          })
        }
        if (Array.isArray(saved.savedMatters) && saved.savedMatters.length > 0) {
          setMatters((prev) => Array.from(new Set([...prev, ...saved.savedMatters!])))
        }
        if (saved.erpMattersMap) {
          setErpMattersMap(saved.erpMattersMap)
          const importedNames = Object.keys(saved.erpMattersMap)
          if (importedNames.length > 0) {
            setMatters((prev) => Array.from(new Set([...prev, ...importedNames])))
          }
        }
      }

      // Auto-login on page refresh if user opted into persistent login
      const credsRaw = window.localStorage.getItem('lawvriksh-erp-creds')
      if (credsRaw) {
        const creds = JSON.parse(credsRaw) as {
          erpUrl?: string
          userId?: string
          password?: string
          autoLogin?: boolean
        }
        if (creds.autoLogin && creds.userId && creds.password) {
          fetch('/api/erp/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              erpUrl: creds.erpUrl || 'https://erp.mphc.gov.in/login',
              userId: creds.userId,
              password: creds.password,
              syncOptions: {
                syncMatters: true,
                syncDocuments: true,
                syncHearings: true,
                enableTimeEntry: true,
              },
              roleScope: 'firm-admin',
              maxCases: 0,
            }),
          })
            .then((r) => r.json())
            .then((data) => {
              if (data?.ok) {
                setErpConnected(true)
                setErpUrl(data.erpUrl || creds.erpUrl || 'https://erp.mphc.gov.in/login')
                setErpUserId(data.userId || creds.userId || '')
                setErpLastSyncedAt(data.syncedAt || new Date().toISOString())
                if (Array.isArray(data.causeList)) setErpCauseList(data.causeList)
                if (Array.isArray(data.myCases) && data.myCases.length > 0) setErpMyCases(data.myCases)
                if (Array.isArray(data.caseUpdates)) {
                  setErpCaseUpdates((prev) => {
                    const cnrOnly = prev.filter((u) => u.sourceType === 'cnr')
                    const erpTagged = data.caseUpdates.map((u: ErpCaseUpdate) => ({
                      ...u,
                      sourceType: 'erp' as const,
                    }))
                    return [...erpTagged, ...cnrOnly]
                  })
                }
              } else {
                setErpConnected(false)
              }
            })
            .catch(() => {
              // keep cached state if offline
            })
        }
      }
    } catch {
      // ignore invalid storage
    } finally {
      setErpHydrated(true)
    }
  }, [])

  useEffect(() => {
    if (!erpHydrated) return
    try {
      const erpDocuments = documents.filter((d) => d.sourceUrl || d.detail.startsWith('Synced from'))
      window.localStorage.setItem(
        'lawvriksh-erp-state',
        JSON.stringify({
          erpConnected,
          erpUrl,
          erpUserId,
          erpLastSyncedAt,
          erpCauseList,
          erpMyCases,
          erpCaseUpdates,
          trackedErpCases,
          erpMattersMap,
          erpDocuments,
          savedMatters: matters,
        }),
      )
    } catch {
      // ignore quota errors
    }
  }, [
    erpHydrated,
    erpConnected,
    erpUrl,
    erpUserId,
    erpLastSyncedAt,
    erpCauseList,
    erpMyCases,
    erpCaseUpdates,
    trackedErpCases,
    erpMattersMap,
    documents,
    matters,
  ])

  const resolvedTheme = themeMode === 'system' ? (systemPrefersDark ? 'dark' : 'light') : themeMode

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    window.localStorage.setItem('lawvriksh-theme', themeMode)
  }, [resolvedTheme, themeMode])

  const handleErpSyncSuccess = (payload: {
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
  }) => {
    setErpConnected(true)
    setErpUrl(payload.erpUrl)
    setErpUserId(payload.userId)
    setErpLastSyncedAt(payload.syncedAt)
    setErpSyncOptions(payload.syncOptions)
    setErpRoleScope(payload.roleScope)
    setErpCauseList(payload.causeList)
    setErpMyCases(payload.myCases)
    setErpCaseUpdates((prev) => {
      const cnrOnly = prev.filter((u) => u.sourceType === 'cnr')
      const erpTagged = payload.caseUpdates.map((u) => ({ ...u, sourceType: 'erp' as const }))
      return [...erpTagged, ...cnrOnly]
    })
    if (pendingErpImportAfterLogin) {
      setPendingErpImportAfterLogin(false)
      setErpModalOpen(false)
      setErpImportModalOpen(true)
    }
  }

  const handleImportErpCases = async (selected: ErpCaseRecord[]) => {
    if (selected.length === 0) return

    const label =
      selected.length === 1
        ? selected[0].matterName
        : `${selected.length} ERP cases`

    setErpSetupState({ open: true, label })

    // Fetch ALL tabs (Adv, B, OS, L, REF) on-demand for selected cases unless already synced with full tabs
    let fetchedDocsByMatter: Record<string, ErpSyncedDocument[]> = {}
    const needSync = selected.filter((c) => c.id.startsWith('erp-'))
    if (needSync.length > 0) {
      try {
        const credsRaw = window.localStorage.getItem('lawvriksh-erp-creds')
        const creds = credsRaw
          ? (JSON.parse(credsRaw) as { erpUrl?: string; userId?: string; password?: string })
          : null
        if (creds?.userId && creds?.password) {
          const res = await fetch('/api/erp/sync-cases', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              erpUrl: creds.erpUrl || erpUrl,
              userId: creds.userId,
              password: creds.password,
              cases: needSync.slice(0, 10).map((c) => ({
                fil_no: c.id.replace(/^erp-/, ''),
                case_no: c.caseNumber,
                matterName: c.matterName,
              })),
            }),
          })
          const payload = (await res.json()) as {
            ok?: boolean
            documentsByMatter?: Record<string, ErpSyncedDocument[]>
          }
          if (payload.ok && payload.documentsByMatter) {
            fetchedDocsByMatter = payload.documentsByMatter
          }
        }
      } catch {
        // continue with already-cached docs
      }
    }

    setMatters((prev) => {
      const next = new Set(prev)
      selected.forEach((c) => next.add(c.matterName))
      return Array.from(next)
    })

    setErpMattersMap((prev) => {
      const updated = { ...prev }
      selected.forEach((c) => {
        updated[c.matterName] = {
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
        }
      })
      return updated
    })

    if (Object.keys(fetchedDocsByMatter).length > 0) {
      setErpMyCases((prev) =>
        prev.map((c) =>
          fetchedDocsByMatter[c.matterName]
            ? { ...c, documents: fetchedDocsByMatter[c.matterName] }
            : c,
        ),
      )
    }

    setDocuments((prev) => {
      const existingNames = new Set(prev.map((d) => `${d.matter}::${d.name}`))
      const additions: AppDocument[] = selected
        .flatMap((c) =>
          c.documents.length > 0 ? c.documents : fetchedDocsByMatter[c.matterName] || [],
        )
        .filter((d) => !existingNames.has(`${d.matter}::${d.name}`))
        .map((d) => ({
          name: d.name,
          matter: d.matter,
          category: 'case-record',
          tone: d.tone,
          detail: d.detail,
          size: d.size || 'ERP file',
          inChronology: true,
          sourceUrl: d.sourceUrl,
        }))
      return [...additions, ...prev]
    })

    setTrackedErpCases((prev) => {
      const next = new Set(prev)
      selected.forEach((c) => next.add(c.caseNumber))
      return Array.from(next)
    })

    setErpSetupState({ open: false, label: '' })
  }

  const handleErpDisconnect = () => {
    try {
      window.localStorage.removeItem('lawvriksh-erp-creds')
    } catch {
      // ignore
    }
    setErpConnected(false)
    setErpLastSyncedAt(null)
    setErpCauseList([])
    setErpMyCases([])
    setErpCaseUpdates([])
  }

  const handleDockPointerDown = (e: React.PointerEvent, clickedOverviewTag = false) => {
    if (e.button !== 0) return
    e.stopPropagation()
    const startX = e.clientX
    const startY = e.clientY
    let moved = false

    const onPointerMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY)
      if (!moved && dist < 6) return
      if (!moved) {
        moved = true
        setIsDraggingDock(true)
        setDockBallPhase('ball')
        setFloatingDockExpanded(false)
      }

      setDockDragPos({ x: ev.clientX, y: ev.clientY })
      const winH = window.innerHeight
      const y = ev.clientY

      if (y > winH - 120) {
        setSnapTarget('bottom')
      } else {
        setSnapTarget('right')
        if (y < winH * 0.38) {
          setSnapRightSlot('upper')
        } else if (y > winH * 0.62) {
          setSnapRightSlot('bottom')
        } else {
          setSnapRightSlot('middle')
        }
      }
    }

    const onPointerUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)

      if (!moved) {
        if (clickedOverviewTag && activeFloatingMatter) {
          openMatterOverview(activeFloatingMatter, 'overview', true)
        }
        return
      }

      // Suppress the synthetic click on whichever tool button the pointer started on
      const suppressClick = (clickEv: MouseEvent) => {
        clickEv.preventDefault()
        clickEv.stopPropagation()
      }
      window.addEventListener('click', suppressClick, { capture: true, once: true })
      window.setTimeout(() => window.removeEventListener('click', suppressClick, { capture: true }), 50)

      setIsDraggingDock(false)
      setDockDragPos(null)
      setDockBallPhase('traveling')

      const winH = window.innerHeight
      const y = ev.clientY

      if (y > winH - 120) {
        setDockPosition('bottom')
      } else {
        setDockPosition('right')
        if (y < winH * 0.38) {
          setDockRightSlot('upper')
        } else if (y > winH * 0.62) {
          setDockRightSlot('bottom')
        } else {
          setDockRightSlot('middle')
        }
      }

      setSnapTarget(null)
      window.setTimeout(() => {
        setDockBallPhase('open')
      }, 240)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
  }
  const [showTour, setShowTour] = useState(false)
  const [tourStep, setTourStep] = useState(1)
  const [sidebarWidth, setSidebarWidth] = useState(280)
  const [lastSidebarWidth, setLastSidebarWidth] = useState(280)
  const [isResizing, setIsResizing] = useState(false)
  const [isVerticalResizing, setIsVerticalResizing] = useState(false)
  const [mattersSplitPercent, setMattersSplitPercent] = useState<number | null>(null)
  const sidebarPaneRef = useRef<HTMLDivElement>(null)
  const [matterIcons, setMatterIcons] = useState<Record<string, IconName>>({
    'Asterix Precision Castings': 'briefcase',
    'Aarohan GridTech Solutions': 'building',
    'Mobilox Innovations': 'spark',
  })
  const [iconPickerMatter, setIconPickerMatter] = useState<string | null>(null)

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsResizing(true)

    const onMouseMove = (moveEvent: MouseEvent) => {
      // 58px utility rail
      const newWidth = moveEvent.clientX - 58
      if (newWidth < 170) {
        setSidebarCollapsed(true)
      } else {
        setSidebarCollapsed(false)
        const clamped = Math.min(Math.max(newWidth, 200), 460)
        setSidebarWidth(clamped)
        setLastSidebarWidth(clamped)
      }
    }

    const onMouseUp = () => {
      setIsResizing(false)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'col-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [])

  const startVerticalResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsVerticalResizing(true)

    const pane = sidebarPaneRef.current
    if (!pane) return
    const rect = pane.getBoundingClientRect()
    const totalHeight = rect.height

    const onMouseMove = (moveEvent: MouseEvent) => {
      const offsetY = moveEvent.clientY - rect.top
      const currentPercent = (offsetY / totalHeight) * 100
      // Clamped limits: min 28% for matters (~3-4 matters), max 65% for matters (~5-6 recent chats)
      const clamped = Math.min(Math.max(currentPercent, 28), 65)
      setMattersSplitPercent(clamped)
    }

    const onMouseUp = () => {
      setIsVerticalResizing(false)
      window.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mouseup', onMouseUp)
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.body.style.cursor = 'row-resize'
    document.body.style.userSelect = 'none'
    window.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mouseup', onMouseUp)
  }, [])

  const loadSampleData = () => {
    setMatters(initialMatters)
    setChats(initialChats)
    chooseMatter('Asterix Precision Castings')
  }

  const resetToEmptyState = () => {
    setMatters([])
    setChats([])
    chooseMatter('No matter — general query')
  }

  const promoteToChronology = (docName: string) => {
    setDocuments((current) =>
      current.map((doc) =>
        doc.name === docName ? { ...doc, category: 'case-record', inChronology: true } : doc,
      ),
    )
  }

  const cleanChatFiles = (targetMatter?: string) => {
    setDocuments((current) =>
      current.filter((doc) => {
        if (doc.category !== 'chat-attachment') return true
        if (targetMatter) return doc.matter !== targetMatter
        return false
      }),
    )
  }

  const toggleSidebar = () => {
    if (typeof window !== 'undefined' && window.innerWidth <= 820) {
      setSidebarCollapsed(false)
      setSidebarOpen((prev) => !prev)
      return
    }
    if (sidebarCollapsed) {
      setSidebarCollapsed(false)
      if (sidebarWidth < 200) setSidebarWidth(lastSidebarWidth || 280)
    } else {
      setSidebarCollapsed(true)
    }
  }

  const matterInitials = useMemo(
    () =>
      matter
        .split(' ')
        .slice(0, 2)
        .map((word) => word[0])
        .join(''),
    [matter],
  )
  const matterDocumentCount = useMemo(
    () => documents.filter((document) => document.matter === matter).length,
    [matter],
  )
  const activeFloatingMatter = dockMatter || (matter !== 'No matter — general query' ? matter : (activeTool === 'All Matters' ? (matters[0] || 'Asterix Precision Castings') : null))

  const floatingMatterInitials = useMemo(
    () =>
      activeFloatingMatter
        ? activeFloatingMatter
            .split(' ')
            .slice(0, 2)
            .map((word) => word[0])
            .join('')
            .toUpperCase()
        : '',
    [activeFloatingMatter],
  )

  const floatingMatterDocumentCount = useMemo(
    () => (activeFloatingMatter ? documents.filter((document) => document.matter === activeFloatingMatter).length : 0),
    [activeFloatingMatter, documents],
  )
  const isLibraryWorkspace = activeTool === 'Global library'
  const isMatterDocsWorkspace = activeTool === 'Documents'
  const showErpStatusDot = Object.keys(erpMattersMap).length > 0
  const isSideChatTool = ['Overview', 'Case mapping', 'Chronology', 'Tabular review', 'Notes', 'Hearing prep', 'Drafts', 'Case tracking'].includes(activeTool)
  const hasActiveConversation = Boolean(submittedQuery || activeChat)
  const showRightChatPanel = isSideChatTool && rightChatPanelOpen
  const isNotesWorkspace = activeTool === 'Notes'
  const isHomeWorkspace = activeTool === 'Ask LawVriksh'
  const isOverviewWorkspace = activeTool === 'Overview'
  const isAllMattersWorkspace = activeTool === 'All Matters'

  const currentMatterDetail: MatterDetail = useMemo(() => {
    return (
      matterDetails[matter] || {
        id: `matter-${matter}`,
        name: matter,
        formalTitle: `${matter} Commercial Proceeding`,
        court: 'Commercial Court / Arbitral Jurisdiction',
        advocate: 'Counsel on Record',
        category: 'Litigation',
        status: 'Active',
        latestDevelopment: {
          title: `Active Proceeding in ${matter}`,
          description: `Matter records and commercial filings are actively being managed under LawVriksh legal workspace.`,
          date: 'Recently updated',
          statusPill: 'Active',
        },
        milestones: {
          previous: { date: '20 Oct 2026', title: 'Evidentiary records filed' },
          current: { date: 'Today', title: 'Procedural readiness confirmed', relative: 'Active' },
          next: { date: 'Upcoming', title: 'Hearing on preliminary issues' },
        },
        nextHearing: {
          date: 'Under listing',
          detail: 'Listing before the bench / arbitral tribunal pending procedural calendar.',
          scheduled: false,
        },
        metrics: {
          docsToReview: 0,
          pendingTasks: 3,
          unresolvedFacts: 120,
          playbooks: 1,
        },
      }
    )
  }, [matter])

  const currentChat = useMemo(() => chats.find((c) => c.id === activeChat), [chats, activeChat])

  const currentChatFiles: string[] = useMemo(() => {
    if (!activeChat) {
      return newChatFiles
    }
    return currentChat?.files || []
  }, [activeChat, currentChat, newChatFiles])

  function attachFileToChat(fileName: string) {
    setAttachedFile(fileName)
    if (!activeChat) {
      setNewChatFiles((prev) => (prev.includes(fileName) ? prev : [...prev, fileName]))
    } else {
      setChats((current) =>
        current.map((c) =>
          c.id === activeChat
            ? { ...c, files: (c.files || []).includes(fileName) ? c.files : [...(c.files || []), fileName], updatedAt: Date.now() }
            : c,
        ),
      )
    }
  }

  function removeFileFromChat(fileName: string) {
    if (attachedFile === fileName) {
      setAttachedFile('')
    }
    if (!activeChat) {
      setNewChatFiles((prev) => prev.filter((f) => f !== fileName))
    } else {
      setChats((current) =>
        current.map((c) =>
          c.id === activeChat
            ? { ...c, files: (c.files || []).filter((f) => f !== fileName), updatedAt: Date.now() }
            : c,
        ),
      )
    }
  }

  function handleFileUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    const name = file.name
    const sizeKB = Math.round(file.size / 1024)
    const sizeStr = sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`
    const ext = name.split('.').pop()?.toLowerCase() || ''
    const tone = ext === 'xlsx' || ext === 'csv' ? 'blue' : ext === 'docx' || ext === 'doc' ? 'orange' : 'green'

    const newDoc: AppDocument = {
      name,
      detail: `${sizeStr} · Just now`,
      tone,
      matter: matter === 'No matter — general query' ? 'General Legal Workspace' : matter,
      category: 'chat-attachment',
      size: sizeStr,
      inChronology: false,
    }

    setDocuments((curr) => [newDoc, ...curr])
    attachFileToChat(name)
    event.target.value = ''
  }

  function triggerQuickUploadPrompt() {
    if (fileInputRef.current) {
      fileInputRef.current.click()
    } else {
      const fileName = window.prompt('Enter file name to upload/create (e.g. Settlement Agreement.pdf):')
      if (fileName?.trim()) {
        const clean = fileName.trim().includes('.') ? fileName.trim() : `${fileName.trim()}.pdf`
        const newDoc: AppDocument = {
          name: clean,
          detail: '1.2 MB · Just now',
          tone: 'green',
          matter: matter === 'No matter — general query' ? 'General Legal Workspace' : matter,
          category: 'chat-attachment',
          size: '1.2 MB',
          inChronology: false,
        }
        setDocuments((curr) => [newDoc, ...curr])
        attachFileToChat(clean)
      }
    }
  }

  function submitQueryWithMessage(msg: string) {
    setSubmittedQuery(msg)
    const id = `chat-${Date.now()}`
    const finalChatFiles = [...newChatFiles]
    if (attachedFile && !finalChatFiles.includes(attachedFile)) {
      finalChatFiles.push(attachedFile)
    }
    const erpContext = erpMattersMap[matter]
    const dynamicParagraphs = generateDynamicResponse(msg, matter)
    const groundedParagraphs = erpContext
      ? [
          `[ERP Live Context • ${erpContext.caseNumber} | ${erpContext.court} | Stage: ${erpContext.stage} | Next Hearing: ${erpContext.nextHearingDate}]`,
          ...dynamicParagraphs,
        ]
      : dynamicParagraphs

    const newChat: MatterChat = {
      id,
      title: msg.slice(0, 42),
      time: 'Now',
      matter,
      mode: composerMode,
      updatedAt: Date.now(),
      query: msg,
      responseHeading:
        composerMode === 'draft'
          ? `Legal Draft: ${msg.slice(0, 40)}`
          : `Legal Assessment on: ${msg.slice(0, 40)}`,
      thinkingLabel:
        researchMode
          ? 'Deep Legal Research'
          : composerMode === 'draft'
            ? 'Legal Drafting'
            : matter === 'No matter — general query'
              ? 'General Legal Analysis'
              : 'Matter Investigation',
      responseParagraphs: groundedParagraphs,
      sources: erpContext
        ? [`${matter} Master Agreement.pdf`, `ERP Record: ${erpContext.caseNumber}`]
        : [`${matter} Master Agreement.pdf`],
      files: finalChatFiles,
    }
    setChats((current) => [newChat, ...current])
    setActiveChat(id)
    setNewChatFiles([])
    if (!['Overview', 'Case mapping', 'Chronology', 'Tabular review', 'Notes', 'Hearing prep', 'Drafts'].includes(activeTool)) {
      setActiveTool('Ask LawVriksh')
    }
  }
  const availableMatterFolders = useMemo(() => {
    const list = ['Asterix Precision Castings', 'Aarohan GridTech Solutions', 'Mobilox Innovations']
    const set = new Set<string>()
    matters.forEach((m) => { if (m && m !== 'No matter — general query') set.add(m) })
    documents.forEach((d) => {
      if (d.matter && d.matter !== 'No matter — general query') {
        set.add(d.matter)
      }
    })
    list.forEach((m) => set.add(m))
    return Array.from(set)
  }, [matters, documents])
  const workspaceDocuments = useMemo(
    () =>
      documents.filter((document) => {
        const matchesSearch = document.name.toLowerCase().includes(librarySearch.toLowerCase()) ||
          document.matter.toLowerCase().includes(librarySearch.toLowerCase())
        const matchesCategory = docCategoryTab === 'all' || document.category === docCategoryTab
        const targetMatter = activeTool === 'Global library'
          ? (selectedFolder === 'all' ? null : (selectedFolder === 'General Chat' ? 'No matter — general query' : selectedFolder))
          : matter
        const matchesFolder = targetMatter === null || document.matter === targetMatter
        return matchesSearch && matchesCategory && matchesFolder
      }),
    [activeTool, docCategoryTab, documents, librarySearch, matter, selectedFolder],
  )
  const visibleNotes = useMemo(
    () =>
      notes.filter((note) => {
        const matchesMatter = matter === 'No matter — general query' || note.matter === matter
        const searchValue = `${note.title} ${note.body}`.toLowerCase()
        return matchesMatter && searchValue.includes(noteSearch.toLowerCase())
      }),
    [matter, noteSearch, notes],
  )
  const selectedNote = visibleNotes.find((note) => note.id === selectedNoteId) ?? visibleNotes[0]

  const moreToolsList = [
    matterTools[0], // Overview
    matterTools[4], // Tabular review
    matterTools[5], // Drafts
    matterTools[6], // Notes
    matterTools[7], // Hearing prep
  ]
  const moreToolsActive = ['Overview', 'Tabular review', 'Drafts', 'Notes', 'Hearing prep'].includes(activeTool)

  function generateDynamicResponse(queryText: string, matterName: string, fileName?: string): string[] {
    const isGeneral = matterName === 'No matter — general query'
    return [
      isGeneral
        ? `Regarding your general legal inquiry on "${queryText}": Under Indian jurisprudence and governing statutory frameworks, this issue requires evaluating applicable statutory provisions, high court interpretations, and binding Supreme Court precedents.`
        : `In the matter of ${matterName}, regarding "${queryText}": We have reviewed the matter case records${fileName ? ` including ${fileName}` : ''} and contemporary correspondence to formulate a strategic assessment.`,
      `Primary Legal Framework: The substantive legal rights and contractual covenants must be analyzed in accordance with the Indian Contract Act, relevant special enactments, and procedural rules governing commercial dispute adjudication.`,
      `Evidentiary Evaluation: All documentary materials—including communications, purchase orders, performance logs, and statutory notices—must be cross-referenced against the timeline of events to identify material breaches and mitigation opportunities.`,
      `Risk Analysis & Counter-Arguments: The counter-party is likely to assert procedural defenses or contractual limitations of liability. However, established precedents support a robust prima facie claim provided the tripartite test of balance of convenience, irreparable harm, and clean hands is satisfied.`,
      `Strategic Next Steps: We recommend issuing a formal legal notice or filing an appropriate interlocutory petition before the competent forum within statutory limitation periods to safeguard commercial remedies.`
    ]
  }

  function submitQuery(event: FormEvent) {
    event.preventDefault()
    if (!query.trim() && !attachedFile) return
    const message = query.trim() || `Review ${attachedFile}`
    setSubmittedQuery(message)
    if (activeChat) {
      setChats((current) =>
        current.map((chat) =>
          chat.id === activeChat
            ? {
              ...chat,
              title: chat.title === 'New matter chat' ? message.slice(0, 42) : chat.title,
              time: 'Now',
              updatedAt: Date.now(),
              query: message,
              responseParagraphs: generateDynamicResponse(message, matter, attachedFile),
            }
            : chat,
        ),
      )
    } else {
      const id = `chat-${Date.now()}`
      setChats((current) => [
        {
          id,
          title: message.slice(0, 42),
          time: 'Now',
          matter,
          updatedAt: Date.now(),
          query: message,
          responseHeading: `Legal Strategy: ${message.slice(0, 40)}`,
          thinkingLabel: matter === 'No matter — general query' ? 'General Legal Analysis' : 'Matter Investigation',
          responseParagraphs: generateDynamicResponse(message, matter, attachedFile),
          sources: attachedFile ? [attachedFile] : undefined,
        },
        ...current,
      ])
      setActiveChat(id)
    }
    setQuery('')
    setAttachedFile('')
  }

  function goHome() {
    setActiveTool('Ask LawVriksh')
    setSidebarOpen(false)
    setMatterMoreOpen(false)
    setMatterMenuOpen(false)
    setPendingMatterTool('')
    window.setTimeout(() => {
      const el = document.querySelector<HTMLTextAreaElement>('#legal-query')
      if (el) {
        el.focus()
        el.selectionStart = el.selectionEnd = el.value.length
      }
    }, 0)
  }

  function startNewChat() {
    if (!rightChatHistoryOpen) {
      setActiveTool('Ask LawVriksh')
    }
    setActiveChat('')
    setSubmittedQuery('')
    setQuery('')
    setAttachedFile('')
    setNewChatFiles([])
    setDrawerSearch('')
    setSelectedMatrixMatter(null)
    setFileScope('in-chat')
    setMatter('No matter — general query')
    setDockMatter(null)
    setMatterMenuOpen(false)
    setHeaderMenuOpen(false)
    setPendingMatterTool('')
    setExpandedMatter('')
    setSidebarOpen(false)
    setRightChatHistoryOpen(false)
    window.setTimeout(() => document.querySelector<HTMLTextAreaElement>('#legal-query')?.focus(), 0)
  }

  function createMatterChat(matterName: string) {
    if (!rightChatHistoryOpen) {
      setActiveTool('Ask LawVriksh')
    }
    const id = `chat-${Date.now()}`
    setChats((current) => [
      { id, title: 'New matter chat', time: 'Now', matter: matterName, updatedAt: Date.now() },
      ...current,
    ])
    setMatter(matterName)
    setExpandedMatter(matterName)
    setActiveChat(id)
    setSubmittedQuery('')
    setQuery('')
    setMatterActions('')
    setSidebarOpen(false)
    setRightChatHistoryOpen(false)
    window.setTimeout(() => document.querySelector<HTMLTextAreaElement>('#legal-query')?.focus(), 0)
  }

  function addMatter() {
    const name = window.prompt('Name this matter')
    if (!name?.trim() || matters.includes(name.trim())) return
    const newMatter = name.trim()
    setMatters((current) => [...current, newMatter])
    setMatter(newMatter)
    setExpandedMatter(newMatter)
    createMatterChat(newMatter)
  }

  function renameMatter(oldName: string) {
    const name = window.prompt('Rename matter', oldName)
    if (!name?.trim() || name.trim() === oldName) return
    const newName = name.trim()
    setMatters((current) => current.map((item) => item === oldName ? newName : item))
    setChats((current) => current.map((chat) => chat.matter === oldName ? { ...chat, matter: newName, time: 'Now', updatedAt: Date.now() } : chat))
    setPinnedMatters((current) => current.map((item) => item === oldName ? newName : item))
    if (matter === oldName) setMatter(newName)
    if (expandedMatter === oldName) setExpandedMatter(newName)
    setMatterActions('')
  }

  function selectChat(chat: MatterChat) {
    if (!rightChatHistoryOpen) {
      setActiveTool('Ask LawVriksh')
    }
    setActiveChat(chat.id)
    setSubmittedQuery(chat.query || chat.title)
    setMatter(chat.matter)
    setDockMatter(chat.matter !== 'No matter — general query' ? chat.matter : null)
    setExpandedMatter(chat.matter)
    setChatActions('')
    setHeaderMenuOpen(false)
    setSidebarOpen(false)
    setRightChatHistoryOpen(false)
  }

  function openMatterChatContext(matterName: string) {
    const mostRecentChat = [...chats]
      .filter((chat) => chat.matter === matterName)
      .sort((a, b) => b.updatedAt - a.updatedAt)[0]

    setMatterActions('')
    if (mostRecentChat) {
      selectChat(mostRecentChat)
    } else {
      createMatterChat(matterName)
    }
  }

  const matterClickTimerRef = useRef<{ [key: string]: NodeJS.Timeout | null }>({})

  function openMatterOverview(
    matterName: string,
    initialTab: 'chats' | 'overview' | 'sources' = 'overview',
    overviewOnly = false,
  ) {
    setMatter(matterName)
    setExpandedMatter(matterName)
    setActiveTool('Overview')
    setMatterHubTab(overviewOnly ? 'overview' : initialTab)
    setMatterOverviewOnly(overviewOnly)
    setRightChatPanelOpen(Boolean(submittedQuery || activeChat))
    setMatterActions('')
    setSidebarOpen(false)
    setMatterMenuOpen(false)
  }

  function openAllMatters() {
    setActiveTool('All Matters')
    setMatterMoreOpen(false)
    setSidebarOpen(false)
    setMatterMenuOpen(false)
    setDockMatter(null)
  }

  function handleMatterClick(item: string) {
    const isCurrentlyExpanded = expandedMatter === item

    if (isCurrentlyExpanded) {
      // When user clicks to close/collapse this matter in sidebar:
      // If we are currently in a non-matter general chat (or a different matter), automatically hide the dock!
      if (matter === 'No matter — general query' || matter !== item) {
        setDockMatter(null)
      }
    } else {
      // When user clicks to open/expand this matter:
      // Show the floating dock for this matter without auto-opening or switching active chat
      setDockMatter(item)
      setDockMinimized(false)
    }

    setIconPickerMatter(null)
    setMatterActions('')

    if (matterClickTimerRef.current[item]) {
      clearTimeout(matterClickTimerRef.current[item]!)
      matterClickTimerRef.current[item] = null
    }
    matterClickTimerRef.current[item] = setTimeout(() => {
      setExpandedMatter(isCurrentlyExpanded ? '' : item)
      matterClickTimerRef.current[item] = null
    }, 240)
  }

  function handleMatterDoubleClick(item: string) {
    if (matterClickTimerRef.current[item]) {
      clearTimeout(matterClickTimerRef.current[item]!)
      matterClickTimerRef.current[item] = null
    }
    // Double click: Open the Matter Hub (Screenshot 1)!
    openMatterOverview(item, 'chats')
    setExpandedMatter(item)
    setIconPickerMatter(null)
    setMatterActions('')
  }

  function renameChat(chat: MatterChat) {
    const title = window.prompt('Rename chat', chat.title)
    if (!title?.trim()) return
    setChats((current) => current.map((item) => item.id === chat.id ? { ...item, title: title.trim(), time: 'Now', updatedAt: Date.now() } : item))
    setChatActions('')
  }

  function moveChat(chat: MatterChat) {
    const destination = window.prompt(`Move to matter:\n${matters.join('\n')}`, chat.matter)
    if (!destination || !matters.includes(destination) || destination === chat.matter) return
    setChats((current) => current.map((item) => item.id === chat.id ? { ...item, matter: destination, time: 'Now', updatedAt: Date.now() } : item))
    if (activeChat === chat.id) setMatter(destination)
    setChatActions('')
  }

  function useSuggestion(text: string) {
    setQuery(text)
    document.querySelector<HTMLTextAreaElement>('#legal-query')?.focus()
  }

  function openTool(tool: (typeof matterTools)[number], overrideMatter?: string) {
    const targetMatter = overrideMatter || matter
    if (
      ['Case mapping', 'Chronology', 'Overview'].includes(tool.title) &&
      targetMatter === 'No matter — general query'
    ) {
      setPendingMatterTool(tool.title)
      setMatterMenuOpen(true)
      setMatterMoreOpen(false)
      setSidebarOpen(false)
      return
    }

    if (overrideMatter && overrideMatter !== matter) {
      setMatter(overrideMatter)
    }

    setActiveTool(tool.title)
    if (tool.title === 'Documents') {
      setFileScope('matter')
      setDrawerOpen(false)
    } else {
      setRightChatPanelOpen(Boolean(submittedQuery || activeChat))
      if (tool.title === 'Overview') {
        setDrawerOpen(false)
      } else if (tool.prompt && !['Case mapping', 'Chronology', 'Notes', 'Overview'].includes(tool.title)) {
        if (!query.trim() && !submittedQuery) {
          useSuggestion(tool.prompt)
        }
      }
    }
    setMatterMoreOpen(false)
    setSidebarOpen(false)
  }

  function openLibrary(scope: 'matter' | 'global' | 'in-chat' | 'all' | 'matrix') {
    setFileScope(scope)
    setActiveTool(scope === 'global' ? 'Global library' : 'Documents')
    setDrawerOpen(false)
    setMatterMoreOpen(false)
    setSidebarOpen(false)
    setLibrarySearch('')
  }

  function openPlaybooks() {
    setActiveTool('Playbooks')
    setMatterMoreOpen(false)
    setSidebarOpen(false)
    if (!query.trim()) {
      useSuggestion('Create a reusable legal playbook across firm matters and practice')
    }
  }

  function addSavedNote() {
    const id = `note-${Date.now()}`
    const newNote: SavedNote = {
      id,
      title: 'Untitled note',
      body: '',
      matter,
      updated: 'Now',
    }
    setNotes((current) => [newNote, ...current])
    setSelectedNoteId(id)
    setActiveTool('Notes')
  }

  function updateSavedNote(field: 'title' | 'body', value: string) {
    if (!selectedNote) return
    setNotes((current) =>
      current.map((note) =>
        note.id === selectedNote.id ? { ...note, [field]: value, updated: 'Now' } : note,
      ),
    )
  }

  function exportSelectedNote() {
    if (!selectedNote) return
    const blob = new Blob([`${selectedNote.title}\n\n${selectedNote.body}`], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${selectedNote.title || 'note'}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  function chooseMatter(matterName: string) {
    setMatter(matterName)
    setMatterMenuOpen(false)

    if (matterName === 'No matter — general query') {
      setPendingMatterTool('')
      setActiveChat('')
      setSubmittedQuery('')
      if (['Case mapping', 'Chronology'].includes(activeTool)) {
        setActiveTool('Ask LawVriksh')
      }
      return
    }

    if (pendingMatterTool) {
      setActiveTool(pendingMatterTool)
      setPendingMatterTool('')
      setSubmittedQuery('')
    } else if (isHomeWorkspace) {
      openMatterChatContext(matterName)
    }
  }



  const renderChatSidebarPane = (isRightHistory = false) => (
          <div className={`chat-sidebar-pane ${isVerticalResizing ? 'is-vertical-resizing' : ''}`} ref={isRightHistory ? undefined : sidebarPaneRef}>

            <div className="sidebar-top-bar">
              <button className="new-chat-button" onClick={startNewChat} title="New conversation (⌘N)">
                <span className="new-chat-icon"><Icon name="plus" size={16} /></span>
                <span>New conversation</span>
                <kbd className="new-chat-kbd">⌘N</kbd>
              </button>
              <button aria-label="Close navigation" className="icon-button mobile-only" onClick={() => setSidebarOpen(false)}>
                <Icon name="close" size={16} />
              </button>
            </div>

            <div
              className={`projects-section ${!mattersSectionOpen ? 'is-collapsed' : ''} ${matters.length === 0 ? 'is-empty-matters' : ''}`}
              style={mattersSectionOpen && matters.length > 0 && mattersSplitPercent ? { flex: `0 0 ${mattersSplitPercent}%`, maxHeight: `${mattersSplitPercent}%` } : undefined}
            >
              <div className="section-label">
                <button
                  className="section-label-btn"
                  onClick={() => setMattersSectionOpen(!mattersSectionOpen)}
                  type="button"
                >
                  <span className="section-label-text">Matters</span>
                  <span className={`section-chevron ${mattersSectionOpen ? 'open' : ''}`}>
                    <Icon name="chevron-right" size={12} />
                  </span>
                </button>
                <div className={`section-header-actions ${matterSearchOpen ? 'is-active' : ''}`}>
                  <button
                    aria-label="Filter/Search matters"
                    className="section-action-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      setMatterSearchOpen(!matterSearchOpen)
                      setMatterSearch('')
                    }}
                    title="Filter matters"
                    type="button"
                  >
                    <Icon name="tune" size={14} />
                  </button>
                  <button
                    aria-label="New matter"
                    className="section-action-btn"
                    onClick={(e) => {
                      e.stopPropagation()
                      addMatter()
                    }}
                    title="New matter"
                    type="button"
                  >
                    <Icon name="plus" size={14} />
                  </button>
                </div>
              </div>

              {matterSearchOpen && (
                <label className="sidebar-search">
                  <Icon name="search" size={14} />
                  <input autoFocus onChange={(event) => setMatterSearch(event.target.value)} placeholder="Search matters" value={matterSearch} />
                  {matterSearch && <button aria-label="Clear matter search" onClick={() => setMatterSearch('')}><Icon name="close" size={13} /></button>}
                </label>
              )}

              {matters.length === 0 ? (
                <div className="sidebar-empty-state-card">
                  <p>No matters created yet. Create your first matter or load a sample case to explore legal tools.</p>
                  <button className="btn-sidebar-create" onClick={addMatter} type="button">
                    <Icon name="plus" size={14} />
                    <span>Create matter</span>
                  </button>
                  <button className="btn-sidebar-create" style={{ marginTop: '6px' }} onClick={loadSampleData} type="button">
                    <Icon name="briefcase" size={14} />
                    <span>Load sample case</span>
                  </button>
                </div>
              ) : (
                <div className="project-list">
                  {[...matters]
                    .sort((a, b) => Number(pinnedMatters.includes(b)) - Number(pinnedMatters.includes(a)))
                    .filter((item) => item.toLowerCase().includes(matterSearch.toLowerCase()))
                    .map((item) => {
                      const matterChats = chats
                        .filter((chat) => chat.matter === item)
                        .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) || b.updatedAt - a.updatedAt)
                      const displayedMatterChats = matterChats.slice(0, 10)
                      const expanded = expandedMatter === item
                      return (
                          <div className="project-group" key={item}>
                            <div className={`project-row ${matter === item ? 'selected' : ''}`}>
                              <button
                                className="project-main"
                                onClick={() => {
                                  handleMatterClick(item)
                                }}
                                onDoubleClick={() => {
                                  handleMatterDoubleClick(item)
                                }}
                                type="button"
                              >
                                <span
                                  className="matter-custom-icon"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setIconPickerMatter(iconPickerMatter === item ? null : item)
                                    setMatterActions('')
                                  }}
                                  title="Click to change icon"
                                >
                                  <Icon name={matterIcons[item] || 'folder'} size={16} />
                                </span>
                                <div className="title-scroll-container">
                                  <span className={`project-name ${item.length > 15 ? 'is-overflowing' : ''}`}>{item}</span>
                                </div>
                                {pinnedMatters.includes(item) && <b className="matter-pin" title="Pinned">•</b>}
                              </button>
                              <div className="project-row-actions">
                                <button
                                  aria-label={`Options for ${item}`}
                                  className="row-more"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setMatterActions(matterActions === item ? '' : item)
                                    setIconPickerMatter(null)
                                  }}
                                  title={`Options for ${item}`}
                                  type="button"
                                >
                                  <Icon name="more-vertical" size={13} />
                                </button>
                                <button
                                  aria-label={`New chat in ${item}`}
                                  className="matter-new-chat-btn"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    createMatterChat(item)
                                  }}
                                  title={`New chat in ${item}`}
                                  type="button"
                                >
                                  <Icon name="chat-plus" size={13} />
                                </button>
                              </div>
                            </div>

                            {matterActions === item && (
                              <div className="matter-context-menu">
                                <div className="matter-context-header">
                                  <Icon name={matterIcons[item] || 'folder'} size={16} />
                                  <span><strong>{item}</strong><small>{matterChats.length} chats</small></span>
                                </div>
                                <button onClick={() => { setIconPickerMatter(item); setMatterActions('') }}>
                                  <Icon name="spark" size={16} /> Change icon
                                </button>
                                <button onClick={() => createMatterChat(item)}><Icon name="plus" size={16} /> New chat</button>
                                <button onClick={() => { setMatter(item); openLibrary('matter'); setMatterActions('') }}><Icon name="library" size={16} /> Matter files</button>
                                <button onClick={() => {
                                  setPinnedMatters((current) => current.includes(item) ? current.filter((name) => name !== item) : [...current, item])
                                  setChats((current) => current.map((chat) => chat.matter === item ? { ...chat, time: 'Now', updatedAt: Date.now() } : chat))
                                  setMatterActions('')
                                }}>
                                  <Icon name="pin" size={16} /> {pinnedMatters.includes(item) ? 'Unpin matter' : 'Pin matter'}
                                </button>
                                <button onClick={() => renameMatter(item)}><Icon name="settings" size={16} /> Rename matter</button>
                              </div>
                            )}

                            {iconPickerMatter === item && (
                              <div className="matter-icon-picker-flyout">
                                <div className="icon-picker-header">
                                  <span>Choose matter icon</span>
                                  <button onClick={() => setIconPickerMatter(null)} aria-label="Close picker"><Icon name="close" size={13} /></button>
                                </div>
                                <div className="icon-picker-grid">
                                  {(['folder', 'briefcase', 'scale', 'shield', 'building', 'file', 'spark', 'clock', 'map', 'table', 'note', 'pin'] as IconName[]).map((iconKey) => (
                                    <button
                                      key={iconKey}
                                      className={`icon-picker-btn ${matterIcons[item] === iconKey ? 'selected' : ''}`}
                                      onClick={() => {
                                        setMatterIcons((current) => ({ ...current, [item]: iconKey }))
                                        setIconPickerMatter(null)
                                      }}
                                      title={iconKey}
                                      type="button"
                                    >
                                      <Icon name={iconKey} size={16} />
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                  {expanded && (
                    <div className="matter-chat-list">
                      {displayedMatterChats.map((chat) => (
                        <div className={`matter-chat-row ${activeChat === chat.id ? 'selected' : ''}`} key={chat.id}>
                          <button className="matter-chat-main" onClick={() => selectChat(chat)} type="button">
                            <Icon
                              name={chat.mode === 'draft' || /^(draft|prepare)\b/i.test(chat.title) ? 'draft' : 'chat'}
                              size={14}
                            />
                            <div className="title-scroll-container">
                              <span className={`matter-chat-title ${chat.title.length > 16 ? 'is-overflowing' : ''}`}>{chat.title}</span>
                            </div>
                            {chat.pinned && <b title="Pinned">•</b>}
                          </button>
                          <div className="matter-chat-row-actions">
                            <button
                              aria-label={`Options for ${chat.title}`}
                              className="row-more"
                              onClick={(e) => {
                                e.stopPropagation()
                                setChatActions(chatActions === chat.id ? '' : chat.id)
                              }}
                              title={`Options for ${chat.title}`}
                              type="button"
                            >
                              <Icon name="more-vertical" size={13} />
                            </button>
                          </div>
                          {chatActions === chat.id && (
                            <div className="chat-context-menu">
                              <button onClick={() => renameChat(chat)}><Icon name="note" size={15} /> Rename</button>
                              <button onClick={() => { setChats((current) => current.map((item) => item.id === chat.id ? { ...item, pinned: !item.pinned, time: 'Now', updatedAt: Date.now() } : item)); setChatActions('') }}>
                                <Icon name="spark" size={15} /> {chat.pinned ? 'Unpin' : 'Pin'}
                              </button>
                              <button onClick={() => moveChat(chat)}><Icon name="folder" size={15} /> Move to matter</button>
                              <button className="danger" onClick={() => { setChats((current) => current.filter((item) => item.id !== chat.id)); if (activeChat === chat.id) startNewChat(); setChatActions('') }}>
                                <Icon name="close" size={15} /> Archive
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                      {matterChats.length > 10 && (
                        <button
                          className="matter-chat-view-all-btn"
                          onClick={() => openMatterOverview(item, 'chats')}
                          title={`View all ${matterChats.length} conversations in ${item}`}
                          type="button"
                        >
                          <span className="view-all-text">View all {matterChats.length} chats</span>
                          <Icon name="chevron-right" size={12} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
        </div>
      )}
    </div>

    {mattersSectionOpen && recentSectionOpen && matters.length > 0 && (
      <div
        className={`sidebar-section-divider ${isVerticalResizing ? 'is-dragging' : ''}`}
        onDoubleClick={() => setMattersSplitPercent(null)}
        onMouseDown={startVerticalResizing}
        title="Drag up/down to adjust section height · Double-click to reset"
      >
        <div className="section-divider-handle" />
      </div>
    )}

    <div className={`sidebar-section ${!recentSectionOpen ? 'is-collapsed' : ''}`}>
      <div className="section-label">
        <button
          className="section-label-btn"
          onClick={() => setRecentSectionOpen(!recentSectionOpen)}
          type="button"
        >
          <span className="section-label-text">Recent</span>
          <span className={`section-chevron ${recentSectionOpen ? 'open' : ''}`}>
            <Icon name="chevron-right" size={12} />
          </span>
        </button>
        <div className={`section-header-actions ${recentSearchOpen ? 'is-active' : ''}`}>
          <button
            aria-label="Filter/Search recent chats"
            className="section-action-btn"
            onClick={(e) => {
              e.stopPropagation()
              setRecentSearchOpen(!recentSearchOpen)
              setRecentSearch('')
            }}
            title="Filter recent chats"
            type="button"
          >
            <Icon name="tune" size={14} />
          </button>
        </div>
      </div>
      {recentSearchOpen && (
        <label className="sidebar-search">
          <Icon name="search" size={14} />
          <input autoFocus onChange={(event) => setRecentSearch(event.target.value)} placeholder="Search recent chats" value={recentSearch} />
          {recentSearch && <button aria-label="Clear recent search" onClick={() => setRecentSearch('')}><Icon name="close" size={13} /></button>}
        </label>
      )}
      {chats.length === 0 ? (
        <p className="sidebar-empty-hint">No recent conversations. Ask a question below to start chatting.</p>
      ) : (
      <div className="chat-list">
        {[...chats]
          .sort((a, b) =>
            Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)) ||
            b.updatedAt - a.updatedAt
          )
          .filter((chat) => `${chat.title} ${chat.matter}`.toLowerCase().includes(recentSearch.toLowerCase()))
          .slice(0, 30)
          .map((chat) => (
          <div className={`recent-chat-row ${activeChat === chat.id ? 'selected' : ''}`} key={chat.id}>
            <button onClick={() => selectChat(chat)}>
              <div className="recent-chat-title-row">
                <Icon
                  name={chat.mode === 'draft' || /^(draft|prepare)\b/i.test(chat.title) ? 'draft' : 'chat'}
                  size={14}
                />
                <div className="title-scroll-container">
                  <span className={`recent-chat-title ${chat.title.length > 18 ? 'is-overflowing' : ''}`}>{chat.title}</span>
                </div>
              </div>
              <small>{chat.matter} · {chat.time}</small>
            </button>
            <div className="recent-chat-row-actions">
              <button
                aria-label={`Options for ${chat.title}`}
                className="row-more"
                onClick={() => setChatActions(chatActions === `recent-${chat.id}` ? '' : `recent-${chat.id}`)}
                title={`Options for ${chat.title}`}
                type="button"
              >
                <Icon name="more-vertical" size={13} />
              </button>
            </div>
            {chatActions === `recent-${chat.id}` && (
              <div className="chat-context-menu recent-menu">
                <button onClick={() => renameChat(chat)}><Icon name="note" size={15} /> Rename</button>
                <button onClick={() => { setChats((current) => current.map((item) => item.id === chat.id ? { ...item, pinned: !item.pinned, time: 'Now', updatedAt: Date.now() } : item)); setChatActions('') }}>
                  <Icon name="spark" size={15} /> {chat.pinned ? 'Unpin' : 'Pin'}
                </button>
                <button onClick={() => moveChat(chat)}><Icon name="folder" size={15} /> Move to matter</button>
                <button className="danger" onClick={() => { setChats((current) => current.filter((item) => item.id !== chat.id)); if (activeChat === chat.id) startNewChat(); setChatActions('') }}>
                  <Icon name="close" size={15} /> Archive
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
      )}
    </div>

  </div>
  )

  const showMobileMatterTools =
    activeTool !== 'Global library' &&
    activeTool !== 'Playbooks' &&
    activeTool !== 'All Matters' &&
    activeTool !== 'ERP Management' &&
    activeTool !== 'Case Tracking Hub'

  const mobileMatterToolItems = [
    {
      id: 'Overview',
      label: 'Overview',
      icon: 'spark' as IconName,
      active: activeTool === 'Overview',
      run: () => {
        if (!activeFloatingMatter) return
        openMatterOverview(activeFloatingMatter, 'overview', true)
      },
    },
    {
      id: 'Documents',
      label: 'Documents',
      icon: 'folder' as IconName,
      active: activeTool === 'Documents',
      badge: activeFloatingMatter ? floatingMatterDocumentCount : undefined,
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[1], activeFloatingMatter)
      },
    },
    {
      id: 'Case mapping',
      label: 'Case mapping',
      icon: 'map' as IconName,
      active: activeTool === 'Case mapping',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[2], activeFloatingMatter)
      },
    },
    {
      id: 'Chronology',
      label: 'Chronology',
      icon: 'clock' as IconName,
      active: activeTool === 'Chronology',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[3], activeFloatingMatter)
      },
    },
    {
      id: 'Tabular review',
      label: 'Tabular review',
      icon: 'table' as IconName,
      active: activeTool === 'Tabular review',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[4], activeFloatingMatter)
      },
    },
    {
      id: 'Notes',
      label: 'Matter notes',
      icon: 'note' as IconName,
      active: activeTool === 'Notes',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[6], activeFloatingMatter)
      },
    },
    {
      id: 'Hearing prep',
      label: 'Hearing prep',
      icon: 'spark' as IconName,
      active: activeTool === 'Hearing prep',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[7], activeFloatingMatter)
      },
    },
    {
      id: 'Drafts',
      label: 'Drafts',
      icon: 'file' as IconName,
      active: activeTool === 'Drafts',
      run: () => {
        if (!activeFloatingMatter) return
        openTool(matterTools[5], activeFloatingMatter)
      },
    },
    {
      id: 'Case tracking',
      label: 'Case tracking',
      icon: 'globe' as IconName,
      active: activeTool === 'Case tracking',
      run: () => {
        if (!activeFloatingMatter) return
        setMatter(activeFloatingMatter)
        setActiveTool('Case tracking')
      },
    },
    ...(erpSyncOptions.enableTimeEntry
      ? [
          {
            id: 'Log Time to ERP',
            label: 'Log Time',
            icon: 'briefcase' as IconName,
            active: false,
            run: () => {
              if (!activeFloatingMatter) return
              setMatter(activeFloatingMatter)
              setErpTimeModalOpen(true)
            },
          },
        ]
      : []),
  ]

  const selectedMobileTool = mobileMatterToolItems.find((item) => item.active)

  return (
    <div className={`app-shell mobile-tools-mode-${mobileToolsMode}`}>
      {sidebarOpen && <button aria-label="Close menu" className="mobile-scrim" onClick={() => setSidebarOpen(false)} />}

      <header
        className={`app-header ${(isHomeWorkspace || isLibraryWorkspace) && !sidebarCollapsed ? 'has-sidebar' : 'without-sidebar'} ${isResizing ? 'is-resizing' : ''}`}
        style={{
          '--matter-offset': sidebarCollapsed ? '220px' : `${Math.max(sidebarWidth + 72, 240)}px`,
        } as React.CSSProperties}
      >
        <div className="header-left-group">
          {(isHomeWorkspace || isLibraryWorkspace) && (
            <button
              aria-label={sidebarCollapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
              className={`icon-button header-sidebar-toggle ${sidebarCollapsed ? 'is-collapsed' : ''}`}
              onClick={toggleSidebar}
              title={sidebarCollapsed ? 'Expand sidebar (⌘B)' : 'Collapse sidebar (⌘B)'}
              type="button"
            >
              <Icon name={sidebarCollapsed ? 'sidebar-collapsed' : 'sidebar-toggle'} size={18} />
            </button>
          )}

          <button
            type="button"
            className="header-brand-btn"
            onClick={goHome}
            title="LawVriksh Home"
          >
            <span className="header-brand-emblem" aria-hidden="true">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v18" />
                <path d="M5 7h14" />
                <path d="M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z" />
                <path d="M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z" />
                <path d="M8 21h8" />
              </svg>
            </span>
            <span className="header-brand-text">Law<span>Vriksh</span></span>
          </button>
        </div>

        <div className="header-matter-center">
          {currentChat && (
            <div className="header-chat-menu-wrap">
              <button
                className={`header-chat-menu-trigger ${headerMenuOpen ? 'is-open' : ''}`}
                onClick={() => setHeaderMenuOpen(!headerMenuOpen)}
                title="Conversation options"
                type="button"
              >
                {currentChat.matter && currentChat.matter !== 'No matter — general query' && (
                  <span className="header-chat-folder-icon">
                    <Icon name={matterIcons[currentChat.matter] || 'folder'} size={15} />
                  </span>
                )}
                <span className="header-chat-title-text">
                  {currentChat.title}
                </span>
                <span className="header-chat-chevron">
                  <Icon name="chevron" size={13} />
                </span>
              </button>

              {headerMenuOpen && (
                <>
                  <div className="header-chat-menu-backdrop" onClick={() => setHeaderMenuOpen(false)} />
                  <div className="header-chat-dropdown">
                    <button
                      className="header-dropdown-item"
                      onClick={() => {
                        renameChat(currentChat)
                        setHeaderMenuOpen(false)
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="note" size={14} />
                        <span>Rename</span>
                      </span>
                      <kbd className="dropdown-item-kbd">⌥⌘R</kbd>
                    </button>

                    <button
                      className="header-dropdown-item"
                      onClick={() => {
                        setChats((current) =>
                          current.map((item) =>
                            item.id === currentChat.id
                              ? { ...item, pinned: !item.pinned, time: 'Now', updatedAt: Date.now() }
                              : item
                          )
                        )
                        setHeaderMenuOpen(false)
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="pin" size={14} />
                        <span>{currentChat.pinned ? 'Unpin chat' : 'Pin chat'}</span>
                      </span>
                      <kbd className="dropdown-item-kbd">⌥⌘P</kbd>
                    </button>

                    <button
                      className="header-dropdown-item"
                      onClick={() => {
                        window.alert('Chat permissions locked to read-only.')
                        setHeaderMenuOpen(false)
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="lock" size={14} />
                        <span>Lock chat</span>
                      </span>
                    </button>

                    <div className="header-dropdown-divider" />

                    <button
                      className="header-dropdown-item"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href)
                        window.alert('Conversation link copied to clipboard')
                        setHeaderMenuOpen(false)
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="globe" size={14} />
                        <span>Open on lawvriksh.com</span>
                      </span>
                    </button>

                    <div className="header-dropdown-divider" />

                    <button
                      className="header-dropdown-item"
                      onClick={() => {
                        setChats((current) => current.filter((item) => item.id !== currentChat.id))
                        startNewChat()
                        setHeaderMenuOpen(false)
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="file" size={14} />
                        <span>Archive</span>
                      </span>
                      <kbd className="dropdown-item-kbd">⇧⌘A</kbd>
                    </button>

                    <button
                      className="header-dropdown-item is-danger"
                      onClick={() => {
                        if (window.confirm(`Delete conversation "${currentChat.title}"?`)) {
                          setChats((current) => current.filter((item) => item.id !== currentChat.id))
                          startNewChat()
                          setHeaderMenuOpen(false)
                        }
                      }}
                      type="button"
                    >
                      <span className="dropdown-item-left">
                        <Icon name="trash" size={14} />
                        <span>Delete</span>
                      </span>
                    </button>

                    <div className="header-dropdown-divider" />

                    {currentChat.matter && currentChat.matter !== 'No matter — general query' ? (
                      <>
                        <div className="header-dropdown-section-label">
                          {currentChat.matter}
                        </div>
                        <button
                          className="header-dropdown-item"
                          onClick={() => {
                            moveChat(currentChat)
                            setHeaderMenuOpen(false)
                          }}
                          type="button"
                        >
                          <span className="dropdown-item-left">
                            <Icon name="folder" size={14} />
                            <span>Move to project</span>
                          </span>
                          <Icon name="chevron-right" size={13} />
                        </button>
                        <button
                          className="header-dropdown-item"
                          onClick={() => {
                            setChats((current) =>
                              current.map((item) =>
                                item.id === currentChat.id
                                  ? { ...item, matter: 'No matter — general query', updatedAt: Date.now() }
                                  : item
                              )
                            )
                            setMatter('No matter — general query')
                            setHeaderMenuOpen(false)
                          }}
                          type="button"
                        >
                          <span className="dropdown-item-left">
                            <Icon name="close" size={14} />
                            <span>Remove from project</span>
                          </span>
                        </button>
                      </>
                    ) : (
                      <button
                        className="header-dropdown-item"
                        onClick={() => {
                          moveChat(currentChat)
                          setHeaderMenuOpen(false)
                        }}
                        type="button"
                      >
                        <span className="dropdown-item-left">
                          <Icon name="folder" size={14} />
                          <span>Move to project</span>
                        </span>
                        <Icon name="chevron-right" size={13} />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="app-header-actions">
          {mobileToolsMode === 'header-pill' && showMobileMatterTools && (
            <button
              aria-expanded={mobileToolsSheetOpen}
              className={`header-mobile-tools-btn ${!activeFloatingMatter ? 'is-disabled' : ''} ${selectedMobileTool ? 'is-tool-active' : ''}`}
              onClick={() => setMobileToolsSheetOpen((prev) => !prev)}
              title={
                activeFloatingMatter
                  ? selectedMobileTool
                    ? `${activeFloatingMatter} • ${selectedMobileTool.label}`
                    : `${activeFloatingMatter} — Matter tools`
                  : 'Select a matter to use tools'
              }
              type="button"
            >
              <span className="header-mobile-tools-badge">{activeFloatingMatter ? floatingMatterInitials : '—'}</span>
              {selectedMobileTool ? (
                <span className="header-mobile-tools-selected-icon" aria-label={selectedMobileTool.label}>
                  <Icon name={selectedMobileTool.icon} size={14} />
                </span>
              ) : (
                <span>Tools</span>
              )}
              <Icon name="chevron" size={12} />
            </button>
          )}
          {['Overview', 'Chronology', 'Case mapping'].includes(activeTool) && (
            <button
              aria-pressed={showRightChatPanel}
              className="files-button"
              onClick={() => {
                setRightChatPanelOpen((prev) => !prev)
              }}
              title={showRightChatPanel ? 'Hide chat panel' : 'Show Ask Anything chat panel'}
              type="button"
            >
              <Icon name="spark" size={16} />
              <span>Ask Anything</span>
            </button>
          )}
          {['ERP Management', 'Case Tracking Hub'].includes(activeTool) ? (
            <button
              className="files-button"
              onClick={() => setErpModalOpen(true)}
              title={
                erpConnected
                  ? `Connected & Auto-Syncing (${erpUrl})${erpLastSyncedAt ? ` • Last synced ${new Date(erpLastSyncedAt).toLocaleTimeString()}` : ''}`
                  : 'Connect your ERP Portal'
              }
              type="button"
            >
              {showErpStatusDot ? (
                <span className={`erp-status-dot ${erpConnected ? 'online' : ''}`} />
              ) : (
                <Icon name="globe" size={16} />
              )}
              <span>
                {erpConnected
                  ? 'ERP Portal • Auto-Syncing'
                  : showErpStatusDot
                    ? 'ERP Portal • Disconnected'
                    : 'Connect ERP Portal'}
              </span>
            </button>
          ) : (
            <button
              aria-label={`Files in current conversation (${currentChatFiles.length})`}
              className="files-button"
              onClick={() => {
                setFileScope('in-chat')
                setDrawerOpen(true)
              }}
              title={activeChat ? `${currentChatFiles.length} files used in this conversation` : 'New conversation: 0 files in this chat'}
              type="button"
            >
              <Icon name="folder" size={17} />
              <span>Files</span>
              <b className={currentChatFiles.length === 0 ? 'is-zero' : 'has-files'}>{currentChatFiles.length}</b>
            </button>
          )}
        </div>
      </header>

      <nav aria-label="Workspace shortcuts" className="utility-rail">
        <div className="rail-actions rail-global-actions">
          <button
            className={isHomeWorkspace ? 'active' : ''}
            data-tooltip="Chat home"
            onClick={goHome}
          >
            <Icon name="home" />
          </button>
          <button
            className={activeTool === 'All Matters' ? 'active' : ''}
            data-tooltip="All Matters"
            onClick={openAllMatters}
          >
            <Icon name="briefcase" />
          </button>
          <button className={activeTool === 'Global library' ? 'active' : ''} data-tooltip="Global library" onClick={() => openLibrary('global')}>
            <Icon name="library" />
          </button>
          <button className={activeTool === 'Playbooks' ? 'active' : ''} data-tooltip="Global playbooks" onClick={openPlaybooks}>
            <Icon name="scale" />
          </button>
          <button className={activeTool === 'Notes' ? 'active' : ''} data-tooltip="Saved notes" onClick={() => openTool(matterTools[6])}>
            <Icon name="note" />
          </button>
          <button
            className={activeTool === 'Case Tracking Hub' ? 'active' : ''}
            data-tooltip="Case Tracking"
            onClick={() => {
              setActiveTool('Case Tracking Hub')
              setSidebarOpen(false)
              setMatterMoreOpen(false)
            }}
            type="button"
          >
            <Icon name="shield" />
          </button>
        </div>
        <div className="rail-footer">
          <div className="rail-theme-wrap">
            <button
              aria-expanded={themeMenuOpen}
              className={`rail-theme-btn ${themeMenuOpen ? 'active' : ''}`}
              data-tooltip={`Theme: ${themeMode === 'system' ? `System (${resolvedTheme})` : themeMode}`}
              onClick={() => {
                setThemeMenuOpen(!themeMenuOpen)
                setProfileMenuOpen(false)
              }}
              type="button"
            >
              <Icon
                name={themeMode === 'light' ? 'sun' : themeMode === 'dark' ? 'moon' : 'monitor'}
                size={18}
              />
            </button>
            {themeMenuOpen && (
              <div className="rail-theme-menu" role="menu">
                <div className="rail-theme-menu-title">Appearance</div>
                <button
                  className={themeMode === 'light' ? 'active' : ''}
                  onClick={() => {
                    setThemeMode('light')
                    setThemeMenuOpen(false)
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Icon name="sun" size={16} />
                  <span>Light</span>
                  {themeMode === 'light' && <span className="theme-check">✓</span>}
                </button>
                <button
                  className={themeMode === 'dark' ? 'active' : ''}
                  onClick={() => {
                    setThemeMode('dark')
                    setThemeMenuOpen(false)
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Icon name="moon" size={16} />
                  <span>Dark</span>
                  {themeMode === 'dark' && <span className="theme-check">✓</span>}
                </button>
                <button
                  className={themeMode === 'system' ? 'active' : ''}
                  onClick={() => {
                    setThemeMode('system')
                    setThemeMenuOpen(false)
                  }}
                  role="menuitem"
                  type="button"
                >
                  <Icon name="monitor" size={16} />
                  <span>System ({systemPrefersDark ? 'Dark' : 'Light'})</span>
                  {themeMode === 'system' && <span className="theme-check">✓</span>}
                </button>
              </div>
            )}
          </div>

          <div className="ai-usage-wrap">
            <button
              type="button"
              className="ai-usage-circle-btn"
              aria-label="AI usage: 74% used"
            >
              <svg className="ai-usage-svg" viewBox="0 0 36 36">
                <path
                  className="ai-usage-track"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="ai-usage-progress"
                  strokeDasharray="74, 100"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="ai-usage-content">
                <span className="ai-usage-icon"><Icon name="spark" size={13} /></span>
                <span className="ai-usage-number">74%</span>
              </div>
            </button>
            <div className="ai-usage-hover-card" role="tooltip">
              <div className="ai-usage-hover-title">
                <div className="ai-usage-badge"><Icon name="spark" size={12} /><span>AI Usage</span></div>
                <span className="ai-usage-pct-pill">74%</span>
              </div>
              <div className="ai-usage-hover-bar">
                <div className="ai-usage-hover-fill" style={{ width: '74%' }} />
              </div>
              <div className="ai-usage-hover-meta">
                <span>740 / 1,000 credits</span>
                <span>Resets in 12d</span>
              </div>
            </div>
          </div>

          <button
            aria-expanded={profileMenuOpen}
            className={`rail-profile ${profileMenuOpen ? 'active' : ''}`}
            data-tooltip="Account"
            onClick={() => setProfileMenuOpen(!profileMenuOpen)}
          >
            CO
          </button>
        </div>
        {profileMenuOpen && (
          <div className="rail-profile-menu">
            <div className="rail-profile-header">
              <span className="avatar">CO</span>
              <span><strong>COO</strong><small>Practice desk</small></span>
            </div>
            <button onClick={() => setProfileMenuOpen(false)}><Icon name="user" size={17} /><span>Profile</span></button>
            <button onClick={() => { setProfileMenuOpen(false); setErpModalOpen(true) }}><Icon name="globe" size={17} /><span>ERP &amp; Integrations</span></button>
            <button onClick={() => { setProfileMenuOpen(false); setErpModalOpen(true) }}><Icon name="settings" size={17} /><span>Settings</span></button>
            <button onClick={() => setProfileMenuOpen(false)}><Icon name="spark" size={17} /><span>Plan & credits</span></button>
            <button onClick={() => { setProfileMenuOpen(false); useSuggestion('How can I get help using LawVriksh?') }}><Icon name="chat" size={17} /><span>Help centre</span></button>
          </div>
        )}
      </nav>

      <aside
        className={`sidebar ${sidebarOpen ? 'is-open' : ''} ${sidebarCollapsed ? 'is-collapsed' : ''} ${!isHomeWorkspace && !isLibraryWorkspace ? 'is-workspace-hidden' : ''} ${isResizing ? 'is-resizing' : ''}`}
        style={{
          width: sidebarCollapsed || (!isHomeWorkspace && !isLibraryWorkspace) ? 0 : `${sidebarWidth}px`,
          flexBasis: sidebarCollapsed || (!isHomeWorkspace && !isLibraryWorkspace) ? 0 : `${sidebarWidth}px`,
          minWidth: sidebarCollapsed || (!isHomeWorkspace && !isLibraryWorkspace) ? 0 : `${sidebarWidth}px`,
          maxWidth: sidebarCollapsed || (!isHomeWorkspace && !isLibraryWorkspace) ? 0 : `${sidebarWidth}px`,
        }}
      >
        {isLibraryWorkspace ? (
          <div className="library-sidebar-pane">
            <div className="library-sidebar-header">
              <div className="library-sidebar-heading">
                <Icon name="library" size={16} />
                <span>Document Library</span>
              </div>
            </div>

            <label className="sidebar-library-search">
              <Icon name="search" size={14} />
              <input
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search files..."
                value={librarySearch}
              />
              {librarySearch && (
                <button aria-label="Clear search" onClick={() => setLibrarySearch('')} type="button">
                  <Icon name="close" size={12} />
                </button>
              )}
            </label>

            <div className="library-sidebar-section">
              <div className="library-section-label">VIEWS</div>
              <div className="library-nav-list">
                <button
                  className={`library-nav-item ${selectedFolder === 'all' && docCategoryTab === 'all' ? 'active' : ''}`}
                  onClick={() => { setSelectedFolder('all'); setDocCategoryTab('all') }}
                  type="button"
                >
                  <Icon name="folder" size={15} />
                  <span>All Documents</span>
                  <span className="library-nav-badge">{documents.length}</span>
                </button>
                <button
                  className={`library-nav-item ${docCategoryTab === 'case-record' ? 'active' : ''}`}
                  onClick={() => setDocCategoryTab('case-record')}
                  type="button"
                >
                  <Icon name="briefcase" size={15} />
                  <span>Core Case Records</span>
                  <span className="library-nav-badge">{documents.filter((d) => d.category === 'case-record').length}</span>
                </button>
                <button
                  className={`library-nav-item ${docCategoryTab === 'chat-attachment' ? 'active' : ''}`}
                  onClick={() => setDocCategoryTab('chat-attachment')}
                  type="button"
                >
                  <Icon name="chat" size={15} />
                  <span>Chat Working Files</span>
                  <span className="library-nav-badge">{documents.filter((d) => d.category === 'chat-attachment').length}</span>
                </button>
              </div>
            </div>

            <div className="library-sidebar-section">
              <div className="library-section-label">
                <span>MATTER FOLDERS</span>
                {selectedFolder !== 'all' && (
                  <button
                    className="library-reset-folder-btn"
                    onClick={() => setSelectedFolder('all')}
                    type="button"
                  >
                    View All
                  </button>
                )}
              </div>
              <div className="library-folders-list">
                {availableMatterFolders.map((item) => {
                  const count = documents.filter((d) => d.matter === item).length
                  const isSelected = selectedFolder === item
                  return (
                    <div className={`library-folder-row ${isSelected ? 'active' : ''}`} key={item}>
                      <button
                        className="library-folder-select"
                        onClick={() => setSelectedFolder(isSelected ? 'all' : item)}
                        title={`Filter files for ${item}`}
                        type="button"
                      >
                        <span className="folder-icon-wrap">
                          <Icon name={matterIcons[item] || 'folder'} size={15} />
                        </span>
                        <span className="folder-item-title" title={item}>{item}</span>
                        <span className="folder-item-count">{count}</span>
                      </button>
                      <button
                        className="folder-chat-shortcut"
                        onClick={(e) => {
                          e.stopPropagation()
                          chooseMatter(item)
                        }}
                        title={`Open chat for ${item}`}
                        type="button"
                      >
                        <Icon name="chat" size={13} />
                      </button>
                    </div>
                  )
                })}

                <div className={`library-folder-row ${selectedFolder === 'General Chat' ? 'active' : ''}`}>
                  <button
                    className="library-folder-select"
                    onClick={() => setSelectedFolder(selectedFolder === 'General Chat' ? 'all' : 'General Chat')}
                    title="Ad-hoc chat uploads not assigned to a matter"
                    type="button"
                  >
                    <span className="folder-icon-wrap">
                      <Icon name="chat" size={15} />
                    </span>
                    <span className="folder-item-title">General Chat Uploads</span>
                    <span className="folder-item-count">{documents.filter((d) => d.matter === 'No matter — general query').length}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="library-sidebar-footer">
              <div className="library-storage-box">
                <div className="library-storage-info">
                  <span>Storage Quota</span>
                  <strong>2.4 / 12 GB</strong>
                </div>
                <div className="library-storage-track">
                  <div className="library-storage-fill" style={{ width: '20%' }} />
                </div>
                <button
                  className="btn-library-clean-files"
                  onClick={() => cleanChatFiles(selectedFolder === 'all' ? undefined : (selectedFolder === 'General Chat' ? 'No matter — general query' : selectedFolder))}
                  title="Purge temporary chat files to free quota"
                  type="button"
                >
                  <Icon name="close" size={11} />
                  <span>Clean temporary files</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          renderChatSidebarPane(false)
        )}
        <div
          className={`sidebar-resizer ${isResizing ? 'is-dragging' : ''}`}
          onDoubleClick={() => {
            setSidebarWidth(280)
            setSidebarCollapsed(false)
          }}
          onMouseDown={startResizing}
          title="Drag to resize · Drag left to collapse · Double-click to reset"
        >
          <div className="resizer-handle-line" />
        </div>
      </aside>

      <main className={`main-panel ${showRightChatPanel ? 'has-right-chat' : ''} ${mobileToolsMode === 'top-strip' && showMobileMatterTools && activeFloatingMatter ? 'has-mobile-top-strip' : ''}`}>
        {mobileToolsMode === 'top-strip' && showMobileMatterTools && activeFloatingMatter && (
          <nav aria-label="Matter tools strip" className="mobile-top-tools-strip">
            {mobileMatterToolItems.map((item) => (
              <button
                className={`mobile-top-tool-pill ${item.active ? 'active' : ''}`}
                key={item.id}
                onClick={item.run}
                type="button"
              >
                <Icon name={item.icon} size={14} />
                <span>{item.label}</span>
                {typeof item.badge === 'number' && <b className="mobile-top-tool-badge">{item.badge}</b>}
              </button>
            ))}
          </nav>
        )}
        <section className={`workspace ${Boolean(activeTool !== 'Global library' && activeTool !== 'Playbooks' && activeTool !== 'All Matters' && activeTool !== 'Case Tracking Hub' && !dockMinimized) ? `has-dock-gutter has-dock-gutter-${dockPosition}` : ''} ${submittedQuery ? 'has-chat' : ''} ${['Chronology', 'Case mapping', 'Overview', 'All Matters', 'Case Tracking Hub', 'Case tracking'].includes(activeTool) ? 'artifact-workspace-shell' : ''} ${isLibraryWorkspace ? 'library-workspace-shell' : ''} ${isMatterDocsWorkspace ? 'matter-docs-workspace-shell' : ''} ${activeTool === 'Case Tracking Hub' ? 'erp-mgmt-workspace-shell' : ''} ${isNotesWorkspace ? 'notes-workspace-shell' : ''} ${activeTool === 'All Matters' ? 'all-matters-workspace-shell' : ''} ${activeTool === 'Overview' ? 'overview-workspace-shell' : ''}`}>
          {activeTool === 'Case Tracking Hub' ? (
            <GlobalCaseTrackingWorkspace
              autoSyncedCases={trackedErpCases}
              causeList={erpCauseList}
              connected={erpConnected}
              documents={documents}
              importedMattersMap={erpMattersMap}
              matters={matters}
              myCases={erpMyCases}
              onAddTrackedCase={(entry) => setErpCaseUpdates((prev) => [entry, ...prev])}
              onAddMatterFromCauseList={(entry, partyName) => {
                const matchedErp = erpMyCases.find(
                  (c) =>
                    c.id === `erp-${entry.filNo}` ||
                    c.caseNumber.replace(/[^A-Z0-9]/gi, '') === entry.caseNumber.replace(/[^A-Z0-9]/gi, ''),
                )
                const matterName = matchedErp?.matterName || `${entry.caseNumber} — ${partyName}`
                const nowIso = new Date().toISOString()
                setMatters((prev) => (prev.includes(matterName) ? prev : [matterName, ...prev]))
                setErpMattersMap((prev) => ({
                  ...prev,
                  [matterName]: {
                    caseNumber: matchedErp?.caseNumber || entry.caseNumber,
                    matterName,
                    court: entry.court,
                    bench: entry.bench,
                    nextHearingDate: entry.hearingDate,
                    stage: matchedErp?.stage || entry.stage || 'Motion Hearing',
                    opposingParty: matchedErp?.opposingParty,
                    assignedRole: 'Advocate on Record',
                    sourceUrl: erpUrl,
                    lastSyncedAt: nowIso,
                  },
                }))
                setTrackedErpCases((prev) => {
                  const key = matchedErp?.caseNumber || entry.caseNumber
                  return prev.includes(key) ? prev : [...prev, key]
                })
                if (entry.orderDocs && entry.orderDocs.length > 0) {
                  setDocuments((prev) => {
                    const seen = new Set(prev.map((d) => `${d.matter}::${d.name}`))
                    const additions: AppDocument[] = entry.orderDocs!
                      .filter((d) => !seen.has(`${matterName}::${d.name}`))
                      .map((d) => ({
                        name: d.name,
                        matter: matterName,
                        category: 'case-record',
                        tone: 'accent',
                        detail: d.detail,
                        size: d.size || 'ERP PDF',
                        inChronology: true,
                        sourceUrl: d.sourceUrl,
                      }))
                    return [...additions, ...prev]
                  })
                }
                setPendingRemainingDocsImport({
                  filNo: entry.filNo,
                  caseNumber: matchedErp?.caseNumber || entry.caseNumber,
                  matterName,
                })
              }}
              onToggleTrackCase={(caseNo) =>
                setTrackedErpCases((prev) =>
                  prev.includes(caseNo) ? prev.filter((c) => c !== caseNo) : [...prev, caseNo],
                )
              }
              onOpenErpManagement={() => setErpModalOpen(true)}
              onOpenMatterTracking={(name) => {
                setMatter(name)
                setExpandedMatter(name)
                setActiveTool('Case tracking')
              }}
              onOpenPdf={(doc) => setPreviewPdfDoc(doc)}
              updates={erpCaseUpdates}
            />
          ) : activeTool === 'Case tracking' ? (
            <MatterCaseTrackingView
              erpMeta={erpMattersMap[matter]}
              filNo={
                erpMyCases
                  .find((c) => c.matterName === matter || c.caseNumber === erpMattersMap[matter]?.caseNumber)
                  ?.id.replace(/^erp-/, '')
              }
              isAutoSync={
                erpMattersMap[matter]
                  ? trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                  : false
              }
              matterName={matter}
              onOpenErpManagement={() => setErpModalOpen(true)}
              onSyncNow={() => setErpModalOpen(true)}
              onToggleAutoSync={(caseNo) =>
                setTrackedErpCases((prev) =>
                  prev.includes(caseNo) ? prev.filter((c) => c !== caseNo) : [...prev, caseNo],
                )
              }
              updates={erpCaseUpdates}
            />
          ) : activeTool === 'All Matters' ? (
            <div className="all-matters-workspace">
              <div className="all-matters-header">
                <div className="all-matters-title-block">
                  <h1>All Matters</h1>
                  <p>Comprehensive portfolio overview of {matters.length} active legal matters, litigation proceedings, and arbitration workflows</p>
                </div>
                <div className="all-matters-actions" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'nowrap' }}>
                  <button
                    className="btn-sidebar-create"
                    onClick={() => {
                      if (!erpConnected || erpMyCases.length === 0) {
                        setPendingErpImportAfterLogin(true)
                        setErpModalOpen(true)
                      } else {
                        setErpImportModalOpen(true)
                      }
                    }}
                    style={{
                      background: '#ffffff',
                      color: '#a64927',
                      border: '1px solid #a64927',
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '7px',
                      padding: '8px 14px',
                    }}
                    title={showErpStatusDot ? (erpConnected ? 'ERP Connected & Auto-Syncing' : 'ERP Disconnected — click to login') : 'Import cases from MPHC ERP'}
                    type="button"
                  >
                    {showErpStatusDot ? (
                      <span className={`erp-status-dot ${erpConnected ? 'online' : ''}`} />
                    ) : (
                      <Icon name="globe" size={14} />
                    )}
                    <span>Import from MPHC</span>
                  </button>
                  <button
                    className="btn-sidebar-create"
                    onClick={addMatter}
                    style={{
                      borderRadius: '8px',
                      whiteSpace: 'nowrap',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '8px 14px',
                    }}
                    type="button"
                  >
                    <Icon name="plus" size={14} />
                    <span>New matter</span>
                  </button>
                </div>
              </div>

              <div className="all-matters-toolbar">
                <div className="all-matters-search-wrap">
                  <Icon name="search" size={15} />
                  <input
                    className="all-matters-search-input"
                    onChange={(e) => setAllMattersSearch(e.target.value)}
                    placeholder="Search matters by name, court, forum, or counsel..."
                    value={allMattersSearch}
                  />
                  {allMattersSearch && (
                    <button
                      onClick={() => setAllMattersSearch('')}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}
                      type="button"
                    >
                      <Icon name="close" size={12} />
                    </button>
                  )}
                </div>

                <div className="all-matters-tabs">
                  {[
                    { id: 'All', label: `All (${matters.length})` },
                    { id: 'ERP Imported', label: `ERP Imported (${Object.keys(erpMattersMap).length})` },
                    { id: 'Litigation', label: 'Litigation' },
                    { id: 'Arbitration', label: 'Arbitration' },
                    { id: 'Corporate & Regulatory', label: 'Corporate & Regulatory' },
                    { id: 'IP & Tech', label: 'IP & Tech' },
                  ].map((tab) => (
                    <button
                      className={`all-matters-tab ${allMattersCategoryTab === tab.id ? 'active' : ''}`}
                      key={tab.id}
                      onClick={() => setAllMattersCategoryTab(tab.id as any)}
                      type="button"
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <select
                    aria-label="Sort matters"
                    className="erp-mgmt-select"
                    onChange={(e) => setAllMattersSort(e.target.value as any)}
                    style={{ height: 34, fontSize: 12.5 }}
                    value={allMattersSort}
                  >
                    <option value="modification_latest">Modification: Latest</option>
                    <option value="created_latest">Created: Latest</option>
                    <option value="newest">Newest</option>
                    <option value="oldest">Oldest</option>
                  </select>

                  <div className="all-matters-view-toggle">
                  <button
                    className={`all-matters-toggle-btn ${allMattersViewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setAllMattersViewMode('grid')}
                    title="Grid view"
                    type="button"
                  >
                    <Icon name="table" size={14} />
                    <span>Grid</span>
                  </button>
                  <button
                    className={`all-matters-toggle-btn ${allMattersViewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setAllMattersViewMode('table')}
                    title="Table view"
                    type="button"
                  >
                    <Icon name="library" size={14} />
                    <span>Table</span>
                  </button>
                  </div>
                </div>
              </div>

              {(() => {
                const getMatterYear = (name: string) => {
                  const erp = erpMattersMap[name]
                  if (erp?.nextHearingDate && /^\d{4}/.test(erp.nextHearingDate)) {
                    return erp.nextHearingDate
                  }
                  const yr = name.match(/\b(20\d{2})\b/)
                  return yr ? `${yr[1]}-01-01` : '2025-01-01'
                }
                const getMatterModScore = (name: string) => {
                  const erp = erpMattersMap[name]
                  const docsCount = documents.filter((d) => d.matter === name).length
                  if (erp?.lastSyncedAt) return `${erp.lastSyncedAt}-${String(docsCount).padStart(4, '0')}`
                  return `1970-01-01-${String(docsCount).padStart(4, '0')}`
                }
                const visibleAllMatters = matters
                  .filter((m) => {
                    const detail = matterDetails[m]
                    const erpMeta = erpMattersMap[m]
                    const q = allMattersSearch.toLowerCase()
                    const matchesSearch =
                      !q ||
                      m.toLowerCase().includes(q) ||
                      (erpMeta &&
                        (erpMeta.caseNumber.toLowerCase().includes(q) ||
                          erpMeta.court.toLowerCase().includes(q))) ||
                      (detail &&
                        (detail.court.toLowerCase().includes(q) ||
                          detail.advocate.toLowerCase().includes(q) ||
                          detail.formalTitle.toLowerCase().includes(q) ||
                          detail.latestDevelopment.title.toLowerCase().includes(q)))
                    const matchesCategory =
                      allMattersCategoryTab === 'All' ||
                      (allMattersCategoryTab === 'ERP Imported' && Boolean(erpMeta)) ||
                      (detail && detail.category === allMattersCategoryTab) ||
                      (allMattersCategoryTab === 'Litigation' && Boolean(erpMeta))
                    return matchesSearch && matchesCategory
                  })
                  .sort((a, b) => {
                    if (allMattersSort === 'modification_latest') {
                      return getMatterModScore(b).localeCompare(getMatterModScore(a))
                    }
                    if (allMattersSort === 'created_latest') {
                      return matters.indexOf(a) - matters.indexOf(b)
                    }
                    if (allMattersSort === 'newest') {
                      return getMatterYear(b).localeCompare(getMatterYear(a))
                    }
                    return getMatterYear(a).localeCompare(getMatterYear(b))
                  })

                return allMattersViewMode === 'grid' ? (
                <div className="all-matters-grid">
                  {visibleAllMatters.map((m) => {
                      const detail = matterDetails[m]
                      const erpMeta = erpMattersMap[m]
                      const isAutoSync = erpMeta ? trackedErpCases.includes(erpMeta.caseNumber) : false
                      const docCount = documents.filter((d) => d.matter === m).length
                      const chatCount = chats.filter((c) => c.matter === m).length
                      const statusClass = detail?.status?.toLowerCase().replace(/\s+/g, '-') || 'pending'
                      const displayTitle = erpMeta && m.includes('—') ? m.split('—').slice(1).join('—').trim() : m
                      return (
                        <div className="all-matters-card" key={m} onClick={() => openMatterOverview(m, 'overview')}>
                          <div className="all-matters-card-header">
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span className="matter-avatar" style={{ width: 28, height: 28 }}>
                                <Icon name={matterIcons[m] || 'folder'} size={15} />
                              </span>
                              <span className="overview-type-badge">{erpMeta ? erpMeta.stage : detail?.category || 'Litigation'}</span>
                            </div>
                            <span className={`overview-status-pill ${statusClass}`}>
                              <span className="status-dot" />
                              {erpMeta ? erpMeta.caseNumber : detail?.status || 'Pending'}
                            </span>
                          </div>

                          <div className="all-matters-card-body">
                            <h3 title={m}>{displayTitle}</h3>
                            <p className="matter-court" title={detail?.court || erpMeta?.court}>
                              {detail?.court || (erpMeta ? `${erpMeta.court}${erpMeta.bench ? ` • ${erpMeta.bench}` : ''}` : 'Commercial Court / High Court')}
                            </p>
                          </div>

                          <div className="all-matters-card-metrics" style={{ gridTemplateColumns: '1fr 1fr' }}>
                            <div className="metric-col">
                              <span className="metric-label">Documents</span>
                              <span className="metric-val">{docCount}</span>
                            </div>
                            <div className="metric-col">
                              <span className="metric-label">{erpMeta ? 'Case Tracker' : 'Chats'}</span>
                              <span className="metric-val" style={{ fontSize: erpMeta ? 12 : undefined }}>
                                {erpMeta ? (isAutoSync ? 'Tracked' : 'Not tracked') : chatCount}
                              </span>
                            </div>
                          </div>

                          <div className="all-matters-card-footer">
                            <div className="footer-hearing">
                              <Icon name="clock" size={13} />
                              <span>{detail?.nextHearing?.date || erpMeta?.nextHearingDate || 'Not scheduled'}</span>
                            </div>
                            <button
                              className="btn-open-overview"
                              onClick={(e) => {
                                e.stopPropagation()
                                openMatterOverview(m, 'overview')
                              }}
                              type="button"
                            >
                              <span>Open Matter</span>
                              <Icon name="arrow" size={13} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
              ) : (
                <div className="all-matters-table-wrap">
                  <div className="all-matters-table-row all-matters-table-head">
                    <div>Matter Name</div>
                    <div>Forum / Court</div>
                    <div>Category</div>
                    <div>Status</div>
                    <div>Next Hearing</div>
                    <div style={{ textAlign: 'right' }}>Actions</div>
                  </div>
                  {visibleAllMatters.map((m) => {
                      const detail = matterDetails[m]
                      const erpMeta = erpMattersMap[m]
                      const isAutoSync = erpMeta ? trackedErpCases.includes(erpMeta.caseNumber) : false
                      const statusClass = detail?.status?.toLowerCase().replace(/\s+/g, '-') || 'pending'
                      return (
                        <div
                          className="all-matters-table-row"
                          key={m}
                          onClick={() => openMatterOverview(m)}
                          style={{ cursor: 'pointer' }}
                        >
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Icon name={matterIcons[m] || 'folder'} size={15} />
                              <strong style={{ color: '#1a1714', fontSize: '13px' }}>{m}</strong>
                            </div>
                          </div>
                          <div style={{ color: '#686156', fontSize: '12px' }}>
                            {detail?.court || (erpMeta ? `${erpMeta.court}${erpMeta.bench ? ` • ${erpMeta.bench}` : ''}` : 'Commercial Court / High Court')}
                          </div>
                          <div><span className="overview-type-badge">{detail?.category || 'Litigation'}</span></div>
                          <div>
                            <span className={`overview-status-pill ${statusClass}`}>
                              <span className="status-dot" />
                              {erpMeta ? erpMeta.caseNumber : detail?.status || 'Pending'}
                            </span>
                          </div>
                          <div style={{ color: '#686156', fontSize: '12px' }}>
                            {detail?.nextHearing?.date || erpMeta?.nextHearingDate || 'Not scheduled'}
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
                            {erpMeta && (
                              <button
                                className={`erp-mini-btn ${isAutoSync ? 'is-active' : ''}`}
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setTrackedErpCases((prev) =>
                                    prev.includes(erpMeta.caseNumber)
                                      ? prev.filter((c) => c !== erpMeta.caseNumber)
                                      : [...prev, erpMeta.caseNumber],
                                  )
                                }}
                                title="Toggle Automatically Sync / Manually Sync"
                                type="button"
                              >
                                {isAutoSync ? 'Automatically Sync' : 'Manually Sync'}
                              </button>
                            )}
                            <button
                              className="btn-overview-action"
                              onClick={(e) => {
                                e.stopPropagation()
                                openMatterOverview(m)
                              }}
                              style={{ padding: '4px 10px', fontSize: '11.5px' }}
                              type="button"
                            >
                              <Icon name="spark" size={12} />
                              <span>Overview</span>
                            </button>
                            <button
                              className="btn-overview-action"
                              onClick={(e) => {
                                e.stopPropagation()
                                chooseMatter(m)
                              }}
                              style={{ padding: '4px 8px', fontSize: '11.5px' }}
                              title="Open chat"
                              type="button"
                            >
                              <Icon name="chat" size={12} />
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
              )})()}
            </div>
          ) : activeTool === 'Overview' ? (
            <div className="matter-hub-workspace">
              {/* Header: Project / Matter Title & Collaborators (ChatGPT Projects style) */}
              <div className="matter-hub-header">
                <div className="matter-hub-title-row">
                  <div className="matter-hub-icon-wrap">
                    <Icon name={matterIcons[matter] || 'folder'} size={18} />
                  </div>
                  <h1 title={matter}>{matter}</h1>
                  <button
                    className="btn-overview-action"
                    onClick={openAllMatters}
                    style={{ padding: '3px 9px', fontSize: '11px', borderRadius: '6px' }}
                    title="Back to All Matters"
                    type="button"
                  >
                    <Icon name="briefcase" size={12} />
                    <span>All Matters</span>
                  </button>
                </div>

                <div className="matter-hub-header-actions">
                  <div className="matter-hub-avatars" title="Practice team members on this matter">
                    <span className="matter-hub-avatar-circle" style={{ background: '#2563eb' }}>DK</span>
                    <span className="matter-hub-avatar-circle" style={{ background: '#8b5cf6' }}>TG</span>
                    <span className="matter-hub-avatar-circle" style={{ background: '#a64927' }}>CO</span>
                  </div>

                  <button
                    className="btn-matter-hub-share"
                    onClick={() => {
                      if (navigator.clipboard) {
                        navigator.clipboard.writeText(window.location.href)
                        alert(`Matter link for "${matter}" copied to clipboard!`)
                      }
                    }}
                    title="Share this matter"
                    type="button"
                  >
                    <Icon name="share" size={13} />
                    <span>Share</span>
                  </button>

                  {erpSyncOptions.enableTimeEntry && (
                    <button
                      className="btn-matter-hub-share"
                      onClick={() => setErpTimeModalOpen(true)}
                      title="Push work & billable time to ERP"
                      type="button"
                    >
                      <Icon name="clock" size={13} />
                      <span>Log Time to ERP</span>
                    </button>
                  )}

                  <button
                    className="btn-matter-hub-more"
                    onClick={() => setMatterActions(matterActions === matter ? '' : matter)}
                    title="Matter options"
                    type="button"
                  >
                    <Icon name="more" size={14} />
                  </button>
                </div>
              </div>

              {erpMattersMap[matter] && (
                <div className="mx-6 mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e4dfd5] bg-white px-4 py-2.5 text-xs text-[#38332b]">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="rounded-md bg-[#a64927]/10 px-2 py-0.5 font-semibold text-[#a64927]">
                      ERP: {erpMattersMap[matter].caseNumber}
                    </span>
                    <span><strong>Court:</strong> {erpMattersMap[matter].court}</span>
                    <span><strong>Stage:</strong> {erpMattersMap[matter].stage}</span>
                    <span><strong>Next Hearing:</strong> {erpMattersMap[matter].nextHearingDate}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      className={`erp-mini-btn ${trackedErpCases.includes(erpMattersMap[matter].caseNumber) ? 'is-active' : ''}`}
                      onClick={() =>
                        setTrackedErpCases((prev) => {
                          const cNo = erpMattersMap[matter].caseNumber
                          return prev.includes(cNo) ? prev.filter((c) => c !== cNo) : [...prev, cNo]
                        })
                      }
                      type="button"
                    >
                      {trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                        ? 'Automatically Sync'
                        : 'Manually Sync'}
                    </button>
                    <button
                      className="text-[11px] font-semibold text-[#a64927] hover:underline"
                      onClick={() => setErpModalOpen(true)}
                      type="button"
                    >
                      Re-sync ERP
                    </button>
                  </div>
                </div>
              )}

              {/* Elevated Prominent Composer: + New chat in [Matter Name] */}
              {!matterOverviewOnly && (
              <form
                className="matter-hub-composer"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!overviewInput.trim()) return
                  const msg = overviewInput.trim()
                  setOverviewInput('')
                  submitQueryWithMessage(msg)
                }}
              >
                <button
                  aria-label="Add file attachment"
                  className="composer-plus-btn"
                  onClick={() => {
                    setFileScope('matter')
                    setDrawerOpen(true)
                  }}
                  title="Attach file"
                  type="button"
                >
                  <Icon name="plus" size={16} />
                </button>

                <input
                  aria-label={`New chat in ${matter}`}
                  className="matter-hub-composer-input"
                  onChange={(e) => setOverviewInput(e.target.value)}
                  placeholder={`+ New chat in ${matter}`}
                  value={overviewInput}
                />

                <div className="composer-right-controls">
                  <button
                    className="composer-think-pill"
                    onClick={() => setOverviewInput((prev) => prev ? `${prev} (In-depth analysis)` : 'In-depth statutory assessment')}
                    title="Deep legal reasoning mode"
                    type="button"
                  >
                    <Icon name="think" size={13} />
                    <span>Think</span>
                  </button>

                  <button
                    aria-label="Voice input"
                    className="composer-icon-btn"
                    onClick={() => alert('Voice input listening... speak your legal query.')}
                    title="Voice input"
                    type="button"
                  >
                    <Icon name="mic" size={15} />
                  </button>

                  <button
                    aria-label="Send query to start new chat"
                    className="composer-submit-btn"
                    disabled={!overviewInput.trim()}
                    type="submit"
                  >
                    <Icon name="arrow" size={16} />
                  </button>
                </div>
              </form>
              )}

              {/* Sub-Navigation Tabs: Chats, Sources, Overview */}
              {(() => {
                const matterChats = chats.filter((c) => c.matter === matter)
                const matterDocs = documents.filter((d) => d.matter === matter)
                return (
                  <>
                    {!matterOverviewOnly && (
                    <div className="matter-hub-tabs-row">
                      <button
                        className={`matter-hub-tab-btn ${matterHubTab === 'chats' ? 'active' : ''}`}
                        onClick={() => setMatterHubTab('chats')}
                        type="button"
                      >
                        <span>Chats</span>
                        <span className="matter-hub-tab-badge">({matterChats.length})</span>
                      </button>

                      <button
                        className={`matter-hub-tab-btn ${matterHubTab === 'sources' ? 'active' : ''}`}
                        onClick={() => setMatterHubTab('sources')}
                        type="button"
                      >
                        <span>Sources</span>
                        <span className="matter-hub-tab-badge">({matterDocs.length})</span>
                      </button>

                      <button
                        className={`matter-hub-tab-btn ${matterHubTab === 'overview' ? 'active' : ''}`}
                        onClick={() => setMatterHubTab('overview')}
                        type="button"
                      >
                        <Icon name="spark" size={13} />
                        <span>Overview</span>
                      </button>
                    </div>
                    )}

                    {/* Tab 1: Chats History List (Exact ChatGPT Project layout) */}
                    {matterHubTab === 'chats' && (
                      <div className="matter-hub-chat-list">
                        {matterChats.map((chat, idx) => {
                          const avatarColors = ['blue', 'purple', 'terracotta', 'green']
                          const avatarInitials = ['DK', 'TG', 'CO', 'LV']
                          const color = avatarColors[idx % avatarColors.length]
                          const initials = avatarInitials[idx % avatarInitials.length]
                          const snippet = chat.responseParagraphs?.[0] || chat.query || 'Comprehensive legal review and case strategy.'
                          return (
                            <div
                              className="matter-hub-chat-row"
                              key={chat.id}
                              onClick={() => selectChat(chat)}
                            >
                              <div className={`matter-hub-chat-avatar ${color}`}>
                                {initials}
                              </div>

                              <div className="matter-hub-chat-content">
                                <div className="matter-hub-chat-title">
                                  <span>{chat.title}</span>
                                  {chat.pinned && <b className="matter-pin" title="Pinned">•</b>}
                                </div>
                                <div className="matter-hub-chat-snippet" title={snippet}>
                                  {snippet}
                                </div>
                              </div>

                              <div className="matter-hub-chat-meta">
                                <span className="matter-hub-chat-date">{chat.time}</span>
                                <button
                                  aria-label="Chat options"
                                  className="matter-hub-chat-options"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setChatActions(chatActions === chat.id ? '' : chat.id)
                                  }}
                                  type="button"
                                >
                                  <Icon name="more" size={13} />
                                </button>
                                {chatActions === chat.id && (
                                  <div className="chat-context-menu" style={{ right: 0, top: '28px' }}>
                                    <button onClick={(e) => { e.stopPropagation(); renameChat(chat) }}>
                                      <Icon name="note" size={15} /> Rename
                                    </button>
                                    <button onClick={(e) => {
                                      e.stopPropagation()
                                      setChats((current) => current.map((item) => item.id === chat.id ? { ...item, pinned: !item.pinned } : item))
                                      setChatActions('')
                                    }}>
                                      <Icon name="spark" size={15} /> {chat.pinned ? 'Unpin' : 'Pin'}
                                    </button>
                                    <button className="danger" onClick={(e) => {
                                      e.stopPropagation()
                                      setChats((current) => current.filter((item) => item.id !== chat.id))
                                      if (activeChat === chat.id) startNewChat()
                                      setChatActions('')
                                    }}>
                                      <Icon name="close" size={15} /> Archive
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          )
                        })}
                        {matterChats.length === 0 && (
                          <div style={{ padding: '40px 20px', textAlign: 'center', color: '#888' }}>
                            <p>No conversations in this matter yet.</p>
                            <button
                              className="btn-sidebar-create"
                              onClick={() => createMatterChat(matter)}
                              style={{ margin: '10px auto' }}
                              type="button"
                            >
                              <Icon name="plus" size={14} />
                              <span>Start first conversation</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Tab 2: Sources Tab */}
                    {matterHubTab === 'sources' && (
                      <div className="matter-hub-sources-pane" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span style={{ fontSize: '13px', color: '#666' }}>{matterDocs.length} files attached to {matter}</span>
                          <button
                            className="btn-overview-action primary"
                            onClick={() => {
                              setFileScope('matter')
                              setDrawerOpen(true)
                            }}
                            type="button"
                          >
                            <Icon name="plus" size={13} />
                            <span>Upload document</span>
                          </button>
                        </div>
                        <div className="all-matters-table-wrap">
                          <div className="all-matters-table-row all-matters-table-head" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr' }}>
                            <div>File Name</div>
                            <div>Category</div>
                            <div>Size</div>
                            <div>Uploaded</div>
                          </div>
                          {matterDocs.map((doc) => (
                            <div className="all-matters-table-row" key={doc.name} style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Icon name="file" size={14} />
                                <button
                                  className="text-left font-semibold hover:underline"
                                  onClick={() => setPreviewPdfDoc(doc)}
                                  style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: 'inherit' }}
                                  type="button"
                                >
                                  {doc.name}
                                </button>
                              </div>
                              <div><span className="overview-type-badge">{doc.category}</span></div>
                              <div style={{ color: '#666' }}>{doc.size}</div>
                              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', color: '#666' }}>
                                <span>{doc.detail}</span>
                                <button
                                  className="matter-docs-facts-btn"
                                  onClick={() => setPreviewPdfDoc(doc)}
                                  type="button"
                                >
                                  Open PDF
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Tab 3: Detailed Matter Overview */}
                    {matterHubTab === 'overview' && (
                      <div className="overview-workspace" style={{ padding: 0 }}>
                        {/* Title & Court Heading */}
                        <div className="overview-header-main">
                          <div className="overview-title-block">
                            <h1>{currentMatterDetail.formalTitle}</h1>
                            <p className="overview-subtitle">
                              {currentMatterDetail.court} · Represented by {currentMatterDetail.advocate}
                            </p>
                            <div className="overview-badges-row">
                              <span className="overview-type-badge">
                                <Icon name="scale" size={12} />
                                <span style={{ marginLeft: '4px' }}>{currentMatterDetail.category}</span>
                              </span>
                              <span className={`overview-status-pill ${currentMatterDetail.status.toLowerCase().replace(/\s+/g, '-')}`}>
                                <span className="status-dot" />
                                {currentMatterDetail.status}
                              </span>
                              {erpMattersMap[matter] && (
                                <button
                                  className="overview-type-badge"
                                  onClick={() => {
                                    const caseNo = erpMattersMap[matter].caseNumber
                                    setTrackedErpCases((prev) =>
                                      prev.includes(caseNo)
                                        ? prev.filter((c) => c !== caseNo)
                                        : [...prev, caseNo],
                                    )
                                  }}
                                  style={{
                                    cursor: 'pointer',
                                    borderColor: trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                                      ? '#166534'
                                      : '#a64927',
                                    color: trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                                      ? '#166534'
                                      : '#a64927',
                                    background: trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                                      ? '#dcfce7'
                                      : '#fbf4ef',
                                  }}
                                  type="button"
                                >
                                  <Icon name="clock" size={12} />
                                  <span style={{ marginLeft: '4px' }}>
                                    {trackedErpCases.includes(erpMattersMap[matter].caseNumber)
                                      ? 'Tracked in Case Tracker ✓'
                                      : '+ Track in Case Tracker'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Hero Grid: Latest Development & Next Hearing */}
                        <div className="overview-hero-grid">
                          {/* Left Card: Latest Development */}
                          <div className="overview-card">
                            <div>
                              <div className="overview-card-header">
                                <span className="overview-card-eyebrow">
                                  <span className="status-dot" style={{ background: '#d9532f' }} />
                                  Latest Development
                                </span>
                                <span className={`overview-status-pill ${currentMatterDetail.status.toLowerCase().replace(/\s+/g, '-')}`}>
                                  {currentMatterDetail.latestDevelopment.statusPill}
                                </span>
                              </div>

                              <h3>{currentMatterDetail.latestDevelopment.title}</h3>
                              <p className="overview-card-body">{currentMatterDetail.latestDevelopment.description}</p>

                              {/* Milestone Stepper */}
                              <div className="overview-milestone-stepper">
                                <div className="stepper-step">
                                  <span className="step-label">PREVIOUS</span>
                                  <strong className="step-date">{currentMatterDetail.milestones.previous.date}</strong>
                                  <span className="step-desc" title={currentMatterDetail.milestones.previous.title}>{currentMatterDetail.milestones.previous.title}</span>
                                </div>
                                <div className="stepper-line" />
                                <div className="stepper-step active">
                                  <span className="step-label">CURRENT</span>
                                  <strong className="step-date">{currentMatterDetail.milestones.current.date}</strong>
                                  <span className="step-desc" title={currentMatterDetail.milestones.current.title}>{currentMatterDetail.milestones.current.title}</span>
                                </div>
                                <div className="stepper-line" />
                                <div className="stepper-step">
                                  <span className="step-label">NEXT</span>
                                  <strong className="step-date">{currentMatterDetail.milestones.next.date}</strong>
                                  <span className="step-desc" title={currentMatterDetail.milestones.next.title}>{currentMatterDetail.milestones.next.title}</span>
                                </div>
                              </div>
                            </div>

                            <div className="overview-card-footer">
                              <span>
                                <Icon name="clock" size={13} />
                                <span style={{ marginLeft: '5px' }}>{currentMatterDetail.latestDevelopment.date}</span>
                              </span>
                              <button
                                className="btn-card-link"
                                onClick={() => openTool(matterTools[3])}
                                type="button"
                              >
                                <span>Open chronology</span>
                                <Icon name="arrow" size={13} />
                              </button>
                            </div>
                          </div>

                          {/* Right Card: Next Hearing */}
                          <div className="overview-card">
                            <div>
                              <div className="overview-card-header">
                                <span className="overview-card-eyebrow neutral">
                                  <Icon name="clock" size={13} />
                                  Next Hearing
                                </span>
                                {currentMatterDetail.nextHearing.scheduled && (
                                  <span className="overview-status-pill active">Scheduled</span>
                                )}
                              </div>

                              <h3>{currentMatterDetail.nextHearing.date}</h3>
                              <p className="overview-card-body">{currentMatterDetail.nextHearing.detail}</p>
                            </div>

                            <div className="overview-card-footer" style={{ borderTop: 'none', paddingTop: '0' }}>
                              <button
                                className="btn-add-hearing"
                                onClick={() => submitQueryWithMessage(`Add and track upcoming hearing date for ${matter} and prepare preliminary list of dates`)}
                                type="button"
                              >
                                <Icon name="plus" size={14} />
                                <span>{currentMatterDetail.nextHearing.scheduled ? 'Update hearing date' : 'Add hearing date'}</span>
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* 4 Metric Cards */}
                        <div className="overview-metrics-grid">
                          <div
                            className="overview-metric-box"
                            onClick={() => openTool(matterTools[1])}
                            title="View documents needing review"
                          >
                            <div className="metric-box-head">
                              <span>DOCUMENTS TO REVIEW</span>
                              <Icon name="arrow" size={12} />
                            </div>
                            <div>
                              <div className="metric-value">{currentMatterDetail.metrics.docsToReview}</div>
                              <div className="metric-subtext">{currentMatterDetail.metrics.docsToReview === 0 ? 'None need review' : `${currentMatterDetail.metrics.docsToReview} pending review`}</div>
                            </div>
                          </div>

                          <div
                            className="overview-metric-box"
                            onClick={() => submitQueryWithMessage(`Show all pending tasks, filing deadlines, and compliances for ${matter}`)}
                            title="View pending tasks"
                          >
                            <div className="metric-box-head">
                              <span>PENDING TASKS</span>
                              <Icon name="arrow" size={12} />
                            </div>
                            <div>
                              <div className="metric-value">{currentMatterDetail.metrics.pendingTasks}</div>
                              <div className="metric-subtext">0 due today</div>
                            </div>
                          </div>

                          <div
                            className="overview-metric-box"
                            onClick={() => openTool(matterTools[2])}
                            title="Explore unresolved facts in Case Mapping"
                          >
                            <div className="metric-box-head">
                              <span>UNRESOLVED FACTS</span>
                              <Icon name="arrow" size={12} />
                            </div>
                            <div>
                              <div className="metric-value">{currentMatterDetail.metrics.unresolvedFacts}</div>
                              <div className="metric-subtext">Across this matter</div>
                            </div>
                          </div>

                          <div
                            className="overview-metric-box"
                            onClick={openPlaybooks}
                            title="View and apply playbooks"
                          >
                            <div className="metric-box-head">
                              <span>PLAYBOOKS</span>
                              <Icon name="arrow" size={12} />
                            </div>
                            <div>
                              <div className="metric-value">{currentMatterDetail.metrics.playbooks}</div>
                              <div className="metric-subtext">Apply to this matter</div>
                            </div>
                          </div>
                        </div>

                        {/* Quick Prompt Suggestion Pills */}
                        <div className="overview-suggestions-row">
                          {[
                            'Tasks for this matter',
                            'What should I prepare for the next hearing?',
                            'Which orders set a deadline we have not met?',
                            'Summarize latest developments',
                            'Draft a maintainability rebuttal memo',
                          ].map((sugg) => (
                            <button
                              className="overview-suggestion-pill"
                              key={sugg}
                              onClick={() => submitQueryWithMessage(sugg)}
                              type="button"
                            >
                              {sugg}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          ) : isNotesWorkspace ? (
            <div className="notes-workspace">
              <div className="notes-toolbar">
                <div className="notes-breadcrumb">
                  <Icon name="folder" size={15} />
                  <strong>{matter}</strong>
                  <span>/</span>
                  <b>Notes</b>
                </div>
                <div>
                  <button className="add-note-button" onClick={addSavedNote}><Icon name="plus" size={16} /> Add note</button>
                  <button className="export-note-button" disabled={!selectedNote} onClick={exportSelectedNote}><Icon name="arrow" size={15} /> Export</button>
                </div>
              </div>

              <div className="notes-layout">
                <aside className="notes-list-panel">
                  <button className="notes-matter-button" onClick={() => setMatterMenuOpen(true)}>
                    <Icon name="folder" size={15} />
                    <span>{matter}</span>
                    <Icon name="chevron" size={14} />
                  </button>
                  <div className="notes-list-heading">
                    <span>Notes <b>{visibleNotes.length}</b></span>
                    <button aria-label="Add note" onClick={addSavedNote}><Icon name="plus" size={16} /></button>
                  </div>
                  <label className="notes-search">
                    <Icon name="search" size={16} />
                    <input onChange={(event) => setNoteSearch(event.target.value)} placeholder="Search notes..." value={noteSearch} />
                  </label>
                  <div className="notes-list">
                    {visibleNotes.map((note) => (
                      <button className={selectedNote?.id === note.id ? 'active' : ''} key={note.id} onClick={() => setSelectedNoteId(note.id)}>
                        <span>
                          <strong>{note.title || 'Untitled note'}</strong>
                          <small>{note.body || 'Start writing this note'}</small>
                        </span>
                        <time>{note.updated}</time>
                      </button>
                    ))}
                    {visibleNotes.length === 0 && <p>No notes found in this matter.</p>}
                  </div>
                </aside>

                <div className="note-editor">
                  {selectedNote ? (
                    <div className="note-editor-inner">
                      <div className="note-document-summary">
                        <strong>{selectedNote.title || 'Untitled note'}</strong>
                        <span>{selectedNote.updated} · 1 block</span>
                      </div>
                      <input
                        aria-label="Note title"
                        className="note-title-input"
                        onChange={(event) => updateSavedNote('title', event.target.value)}
                        value={selectedNote.title}
                      />
                      <div className="note-comment-block">
                        <label htmlFor="note-body">Comment</label>
                        <textarea
                          id="note-body"
                          onChange={(event) => updateSavedNote('body', event.target.value)}
                          placeholder="Your note on this matter..."
                          value={selectedNote.body}
                        />
                      </div>
                      <div className="note-block-picker">
                        <span>Add a block</span>
                        {[
                          ['Text', 'neutral'],
                          ['To-do', 'green'],
                          ['Argument', 'orange'],
                          ['Hearing', 'blue'],
                          ['Quote from a file', 'purple'],
                          ['Research', 'teal'],
                        ].map(([label, tone]) => (
                          <button
                            className={tone}
                            key={label}
                            onClick={() => updateSavedNote('body', `${selectedNote.body}${selectedNote.body ? '\n\n' : ''}${label}: `)}
                          >
                            <i /> {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="note-editor-empty">
                      <Icon name="note" size={25} />
                      <strong>Select or create a note</strong>
                      <span>Capture research, arguments, hearing points, and file quotes.</span>
                      <button onClick={addSavedNote}><Icon name="plus" size={15} /> Add note</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : isMatterDocsWorkspace ? (
            (() => {
              const classifyDocSection = (doc: AppDocument): string => {
                const hay = `${doc.name} ${doc.detail} ${doc.category}`.toLowerCase()
                if (/judgment|final[\s_]*order/.test(hay)) return 'Judgments'
                if (/order[\s_]*sheet|_os_|order pdf/.test(hay)) return 'Order Sheets'
                if (/paper-book \(adv\)|_adv_|petition|affidavit|agreement|plaint|written statement|main/.test(hay)) {
                  return 'Pleadings (Adv)'
                }
                if (/office \/ board \(b\)|_b_|checker|memorandum|compsheet|notesheet|lower court|reference/.test(hay)) {
                  return 'Registry / Notices'
                }
                if (!hay.includes('erp.mphc.gov.in')) return 'Private Uploads'
                return 'Pleadings (Adv)'
              }

              const matchesDocSection = (doc: AppDocument, sec: string) => {
                if (sec === 'All') return true
                return classifyDocSection(doc) === sec
              }

              const extractDocDate = (doc: AppDocument): string => {
                const m = `${doc.detail} ${doc.name}`.match(/\b(\d{4}-\d{2}-\d{2})\b/)
                return m ? m[1] : ''
              }

              const baseMatterDocs = documents.filter((d) =>
                matter === 'No matter — general query' ? true : d.matter === matter,
              )

              const sectionOrder = ['Order Sheets', 'Judgments', 'Pleadings (Adv)', 'Registry / Notices', 'Private Uploads']

              const filteredMatterDocs = baseMatterDocs
                .filter((d) => {
                  const q = matterDocsSearch.trim().toLowerCase()
                  const matchesSearch = !q || d.name.toLowerCase().includes(q) || d.detail.toLowerCase().includes(q)
                  return matchesSearch && matchesDocSection(d, matterDocSection)
                })
                .sort((a, b) => {
                  if (matterDocSection === 'All') {
                    const sa = sectionOrder.indexOf(classifyDocSection(a))
                    const sb = sectionOrder.indexOf(classifyDocSection(b))
                    if (sa !== sb) return sa - sb
                  }
                  const da = extractDocDate(a)
                  const db = extractDocDate(b)
                  if (da && db && da !== db) {
                    return docSortOrder === 'newest' ? db.localeCompare(da) : da.localeCompare(db)
                  }
                  return 0
                })
              const allSelected =
                filteredMatterDocs.length > 0 &&
                filteredMatterDocs.every((d) => selectedMatterDocs.includes(d.name))

              return (
                <div className="matter-docs-workspace">
                  <div className="matter-docs-topbar">
                    <div className="matter-docs-topbar-left">
                      <span className="matter-docs-title">Library</span>
                    </div>
                    <div className="matter-docs-topbar-actions">
                      <label className="matter-docs-search">
                        <Icon name="search" size={14} />
                        <input
                          onChange={(e) => setMatterDocsSearch(e.target.value)}
                          placeholder="Search..."
                          type="search"
                          value={matterDocsSearch}
                        />
                      </label>
                      <button
                        className="matter-docs-ask-btn"
                        onClick={() => {
                          setActiveTool('Ask LawVriksh')
                          if (selectedMatterDocs.length > 0) {
                            useSuggestion(`Analyse selected documents: ${selectedMatterDocs.join(', ')}`)
                          }
                        }}
                        type="button"
                      >
                        <Icon name="spark" size={14} />
                        <span>Ask</span>
                      </button>
                      <button
                        className="matter-docs-upload-btn"
                        onClick={() => {
                          setFileScope('matter')
                          setDrawerOpen(true)
                        }}
                        type="button"
                      >
                        <Icon name="plus" size={14} />
                        <span>Upload</span>
                      </button>
                    </div>
                  </div>

                  <div className="matter-docs-subbar">
                    <div className="matter-docs-count">
                      <strong>Files</strong>
                      <span>{filteredMatterDocs.length}</span>
                    </div>
                    <div className="matter-docs-subbar-actions">
                      <span className="matter-docs-chip">
                        <Icon name="briefcase" size={13} />
                        <span>{matter}</span>
                      </span>
                      <span className="matter-docs-chip">
                        <Icon name="clock" size={13} />
                        <span>Modified</span>
                      </span>
                      <button
                        className="matter-docs-pill-btn"
                        onClick={() => {
                          setFileScope('matrix')
                          setDrawerOpen(true)
                        }}
                        type="button"
                      >
                        <Icon name="folder" size={13} />
                        <span>New collection</span>
                      </button>
                      <button
                        className="matter-docs-pill-btn"
                        onClick={() => setSelectedMatterDocs([])}
                        type="button"
                      >
                        <Icon name="trash" size={13} />
                        <span>Recycle bin</span>
                      </button>
                      <div className="matter-docs-view-toggle">
                        <button
                          className={matterDocsViewMode === 'list' ? 'active' : ''}
                          onClick={() => setMatterDocsViewMode('list')}
                          title="List view"
                          type="button"
                        >
                          <Icon name="menu" size={13} />
                          <span>List</span>
                        </button>
                        <button
                          className={matterDocsViewMode === 'grid' ? 'active' : ''}
                          onClick={() => setMatterDocsViewMode('grid')}
                          title="Grid view"
                          type="button"
                        >
                          <Icon name="table" size={13} />
                          <span>Grid</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Horizontal Document Type Sections + Custom Keyword Sections */}
                  <div className="matter-docs-sections-bar">
                    {['All', 'Order Sheets', 'Judgments', 'Pleadings (Adv)', 'Registry / Notices', 'Private Uploads', ...customDocSections].map((sec) => {
                      const isCustom = customDocSections.includes(sec)
                      const count = baseMatterDocs.filter((d) => matchesDocSection(d, sec)).length
                      return (
                        <div
                          className={`matter-docs-section-pill ${matterDocSection === sec ? 'active' : ''}`}
                          key={sec}
                        >
                          <button
                            onClick={() => setMatterDocSection(sec)}
                            type="button"
                          >
                            <span>{sec}</span>
                            <b>{count}</b>
                          </button>
                          {isCustom && (
                            <button
                              aria-label={`Remove ${sec} section`}
                              className="section-remove-x"
                              onClick={() => {
                                setCustomDocSections((prev) => prev.filter((s) => s !== sec))
                                if (matterDocSection === sec) setMatterDocSection('All')
                              }}
                              type="button"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      )
                    })}

                    <button
                      className="matter-docs-section-add-btn"
                      onClick={() => setDocSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                      title="Sort documents Newest or Oldest"
                      type="button"
                    >
                      <span>{docSortOrder === 'newest' ? '↓ Newest' : '↑ Oldest'}</span>
                    </button>
                  </div>

                  {matterDocsViewMode === 'list' ? (
                    <div className="matter-docs-table-wrap">
                      <div className="matter-docs-table-row matter-docs-table-head">
                        <input
                          aria-label="Select all documents"
                          checked={allSelected}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedMatterDocs(filteredMatterDocs.map((d) => d.name))
                            } else {
                              setSelectedMatterDocs([])
                            }
                          }}
                          type="checkbox"
                        />
                        <span>Document</span>
                        <span>Source</span>
                        <span>Modified</span>
                        <span>Ready to ask</span>
                        <span>Action</span>
                      </div>
                      {filteredMatterDocs.map((doc) => {
                        const checked = selectedMatterDocs.includes(doc.name)
                        return (
                          <div className="matter-docs-table-row" key={`${doc.matter}-${doc.name}`}>
                            <input
                              aria-label={`Select ${doc.name}`}
                              checked={checked}
                              onChange={(e) => {
                                setSelectedMatterDocs((prev) =>
                                  e.target.checked
                                    ? [...prev, doc.name]
                                    : prev.filter((n) => n !== doc.name),
                                )
                              }}
                              type="checkbox"
                            />
                            <div className="matter-docs-file-cell">
                              <span className="matter-docs-pdf-badge">
                                <Icon name="file" size={15} />
                              </span>
                              <div>
                                <strong>{doc.name}</strong>
                                <small>{doc.size || '2.4 MB'} • {doc.detail}</small>
                              </div>
                            </div>
                            <span className="matter-docs-source-text">{doc.matter}</span>
                            <span className="matter-docs-date-text">27 Nov 2026</span>
                            <span>
                              <span className="matter-docs-ready-pill">Ready</span>
                            </span>
                            <div className="matter-docs-action-cell">
                              <button
                                className="matter-docs-facts-btn"
                                onClick={() => {
                                  setPreviewSection(matterDocSection)
                                  setPreviewPdfDoc(doc)
                                }}
                                type="button"
                              >
                                Open PDF
                              </button>
                              <button
                                className="matter-docs-facts-btn"
                                onClick={() => {
                                  attachFileToChat(doc.name)
                                  setActiveTool('Ask LawVriksh')
                                  useSuggestion(`Extract key facts and issues from ${doc.name}`)
                                }}
                                type="button"
                              >
                                View facts
                              </button>
                              <button
                                aria-label={`More actions for ${doc.name}`}
                                className="matter-docs-more-btn"
                                onClick={() => {
                                  attachFileToChat(doc.name)
                                  setDrawerOpen(true)
                                  setFileScope('in-chat')
                                }}
                                type="button"
                              >
                                <Icon name="more-vertical" size={14} />
                              </button>
                            </div>
                          </div>
                        )
                      })}
                      {filteredMatterDocs.length === 0 && (
                        <div className="matter-docs-empty">
                          No documents found for <strong>{matter}</strong>. Click <strong>+ Upload</strong> to add case files.
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="matter-docs-grid">
                      {filteredMatterDocs.map((doc) => {
                        const checked = selectedMatterDocs.includes(doc.name)
                        return (
                          <div className="matter-docs-grid-card" key={`${doc.matter}-${doc.name}`}>
                            <div className="matter-docs-grid-card-top">
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <input
                                  aria-label={`Select ${doc.name}`}
                                  checked={checked}
                                  onChange={(e) => {
                                    setSelectedMatterDocs((prev) =>
                                      e.target.checked
                                        ? [...prev, doc.name]
                                        : prev.filter((n) => n !== doc.name),
                                    )
                                  }}
                                  type="checkbox"
                                />
                                <span className="matter-docs-pdf-badge">
                                  <Icon name="file" size={15} />
                                </span>
                              </div>
                              <span className="matter-docs-ready-pill">Ready</span>
                            </div>
                            <div className="matter-docs-grid-card-body">
                              <strong title={doc.name}>{doc.name}</strong>
                              <small>{doc.matter}</small>
                              <small>{doc.size || '2.4 MB'} • 27 Nov 2026</small>
                            </div>
                            <div className="matter-docs-grid-card-footer" style={{ display: 'flex', gap: '6px' }}>
                              <button
                                className="matter-docs-facts-btn"
                                onClick={() => {
                                  setPreviewSection(matterDocSection)
                                  setPreviewPdfDoc(doc)
                                }}
                                type="button"
                              >
                                Open PDF
                              </button>
                              <button
                                className="matter-docs-facts-btn"
                                onClick={() => {
                                  attachFileToChat(doc.name)
                                  setActiveTool('Ask LawVriksh')
                                  useSuggestion(`Extract key facts and issues from ${doc.name}`)
                                }}
                                type="button"
                              >
                                View facts
                              </button>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })()
          ) : isLibraryWorkspace ? (
            <div className="document-workspace">
              <div className="document-workspace-header minimal">
                <div className="doc-header-main">
                  <div className="doc-title-row">
                    <h1 className="doc-main-heading">
                      {selectedFolder === 'all' ? 'Global Library' : selectedFolder}
                    </h1>
                    <span className="doc-count-pill">
                      {workspaceDocuments.length} {workspaceDocuments.length === 1 ? 'file' : 'files'}
                    </span>
                    {selectedFolder !== 'all' && (
                      <button
                        className="btn-back-all-folders"
                        onClick={() => setSelectedFolder('all')}
                        type="button"
                      >
                        <Icon name="arrow" size={12} />
                        <span>All Folders</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="document-header-actions">
                  {selectedFolder !== 'all' && selectedFolder !== 'General Chat' && (
                    <button
                      className="btn-open-matter-chat"
                      onClick={() => chooseMatter(selectedFolder)}
                      title={`Open conversation for ${selectedFolder}`}
                      type="button"
                    >
                      <Icon name="chat" size={14} />
                      <span>Open Matter Chat</span>
                      <Icon name="arrow" size={12} />
                    </button>
                  )}
                  <button
                    className="upload-files-button sm"
                    onClick={() => {
                      const newName = `Contract Upload ${documents.length + 1}.pdf`
                      setDocuments((curr) => [
                        {
                          name: newName,
                          detail: '8 pages · Just now',
                          tone: 'green',
                          matter: selectedFolder === 'all' || selectedFolder === 'General Chat' ? (matter === 'No matter — general query' ? 'Asterix Precision Castings' : matter) : selectedFolder,
                          category: 'case-record',
                          size: '2.8 MB',
                          inChronology: true,
                        },
                        ...curr,
                      ])
                    }}
                    type="button"
                  >
                    <Icon name="plus" size={14} />
                    <span>Upload</span>
                  </button>
                </div>
              </div>

              {/* Folder Matrix Section with compact folder cards, real top tab lip, and search */}
              {activeTool === 'Global library' && (
                <div className="library-folders-overview">
                  <div className="folders-overview-header">
                    <div className="folders-title">
                      <Icon name="folder" size={15} />
                      <span>Folders ({availableMatterFolders.length + 1})</span>
                    </div>

                    <div className="folders-header-controls">
                      <label className="folder-matrix-search">
                        <Icon name="search" size={13} />
                        <input
                          onChange={(e) => setFolderSearch(e.target.value)}
                          placeholder="Filter folders..."
                          value={folderSearch}
                        />
                        {folderSearch && (
                          <button onClick={() => setFolderSearch('')} type="button">
                            <Icon name="close" size={11} />
                          </button>
                        )}
                      </label>
                    </div>
                  </div>

                  <div className="folders-scroll-container">
                    <div className="folders-cards-scroll">
                      {availableMatterFolders
                        .filter((item) => item.toLowerCase().includes(folderSearch.toLowerCase()))
                        .map((item) => {
                          const matterDocs = documents.filter((d) => d.matter === item)
                          const count = matterDocs.length
                          const isSelected = selectedFolder === item
                          return (
                            <div
                              className={`folder-overview-card ${isSelected ? 'is-selected' : ''}`}
                              key={item}
                              onClick={() => setSelectedFolder(isSelected ? 'all' : item)}
                            >
                              <div className="folder-card-top">
                                <span className="folder-card-icon-wrap">
                                  <Icon name={matterIcons[item] || 'folder'} size={15} />
                                </span>
                                <button
                                  className="folder-card-chat-action"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    chooseMatter(item)
                                  }}
                                  title={`Jump into chat for ${item}`}
                                  type="button"
                                >
                                  <span>Chat</span>
                                  <Icon name="arrow" size={10} />
                                </button>
                              </div>
                              <div className="folder-card-body">
                                <div className="folder-card-title" title={item}>{item}</div>
                                <div className="folder-card-meta">
                                  <span><strong>{count}</strong> {count === 1 ? 'file' : 'files'}</span>
                                  <span className="meta-dot">•</span>
                                  <span>{count > 0 ? matterDocs[0].size : '0 MB'}</span>
                                </div>
                              </div>
                            </div>
                          )
                        })}

                      {(!folderSearch || 'general chat'.includes(folderSearch.toLowerCase())) && (
                        <div
                          className={`folder-overview-card general-folder-card ${selectedFolder === 'General Chat' ? 'is-selected' : ''}`}
                          onClick={() => setSelectedFolder(selectedFolder === 'General Chat' ? 'all' : 'General Chat')}
                        >
                          <div className="folder-card-top">
                            <span className="folder-card-icon-wrap blue">
                              <Icon name="chat" size={15} />
                            </span>
                            <span className="general-folder-badge">Ad-hoc</span>
                          </div>
                          <div className="folder-card-body">
                            <div className="folder-card-title">General Chat Uploads</div>
                            <div className="folder-card-meta">
                              <span><strong>{documents.filter((d) => d.matter === 'No matter — general query').length}</strong> files</span>
                              <span className="meta-dot">•</span>
                              <span>Unlinked</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Clean Active Filter Banner */}
              {selectedFolder !== 'all' && (
                <div className="active-folder-banner">
                  <div className="active-banner-left">
                    <Icon name="folder" size={14} />
                    <span>Filtered by folder: <strong>{selectedFolder}</strong></span>
                  </div>
                  <button
                    className="btn-clear-folder-filter"
                    onClick={() => setSelectedFolder('all')}
                    type="button"
                  >
                    <Icon name="close" size={11} />
                    <span>Show All Matters ({documents.length} files)</span>
                  </button>
                </div>
              )}

              {/* Sub-Nav Pills Row with Category Filter & View Mode Switcher */}
              <div className="library-subnav-row">
                <div className="library-category-pills">
                  <button
                    className={`lib-cat-pill ${docCategoryTab === 'all' ? 'active' : ''}`}
                    onClick={() => setDocCategoryTab('all')}
                    type="button"
                  >
                    All Files <span className="pill-badge">{workspaceDocuments.length}</span>
                  </button>
                  <button
                    className={`lib-cat-pill ${docCategoryTab === 'case-record' ? 'active' : ''}`}
                    onClick={() => setDocCategoryTab('case-record')}
                    type="button"
                  >
                    Core Records <span className="pill-badge">{workspaceDocuments.filter((d) => d.category === 'case-record').length}</span>
                  </button>
                  <button
                    className={`lib-cat-pill ${docCategoryTab === 'chat-attachment' ? 'active' : ''}`}
                    onClick={() => setDocCategoryTab('chat-attachment')}
                    type="button"
                  >
                    Chat Uploads <span className="pill-badge">{workspaceDocuments.filter((d) => d.category === 'chat-attachment').length}</span>
                  </button>
                </div>

                <div className="library-view-switcher">
                  <button
                    className={`view-switch-btn ${libraryViewMode === 'table' ? 'active' : ''}`}
                    onClick={() => setLibraryViewMode('table')}
                    title="Table list view"
                    type="button"
                  >
                    <Icon name="table" size={14} />
                    <span>List</span>
                  </button>
                  <button
                    className={`view-switch-btn ${libraryViewMode === 'grid' ? 'active' : ''}`}
                    onClick={() => setLibraryViewMode('grid')}
                    title="Grid cards view"
                    type="button"
                  >
                    <Icon name="folder" size={14} />
                    <span>Grid</span>
                  </button>
                </div>
              </div>

              {/* Document Items: Table View */}
              {libraryViewMode === 'table' ? (
                <div className="document-table">
                  <div className="document-table-row document-table-head">
                    <span />
                    <span>Document</span>
                    <span>Category / Source</span>
                    <span>Size</span>
                    <span>Chronology Status</span>
                    <span>Action</span>
                  </div>
                  {workspaceDocuments.map((document) => {
                    const isProcessing = document.detail.includes('Processing')
                    const isCaseRecord = document.category === 'case-record'
                    return (
                      <div className="document-table-row" key={document.name}>
                        <button aria-label={`Select ${document.name}`} className="document-checkbox" />
                        <div className="document-name">
                          <span className={`file-icon ${document.tone}`}><Icon name="file" size={17} /></span>
                          <span><strong>{document.name}</strong><small>{document.detail.split(' · ')[0]}</small></span>
                        </div>
                        <span className="document-source">
                          <span className={`doc-cat-tag ${isCaseRecord ? 'case-record' : 'chat-upload'}`}>
                            {isCaseRecord ? 'Core Record' : 'Chat Upload'}
                          </span>
                          <small style={{ display: 'block', color: '#8c867c', marginTop: '2px' }}>
                            {activeTool === 'Global library' ? (document.matter === 'No matter — general query' ? 'General Chat' : document.matter) : (isCaseRecord ? 'Matter Core' : 'In Conversation')}
                          </small>
                        </span>
                        <span style={{ fontSize: '11.5px', color: '#686257' }}>{document.size}</span>
                        <span>
                          {document.inChronology ? (
                            <span className="chronology-active-tag"><Icon name="clock" size={13} /> Active in timeline</span>
                          ) : (
                            <button
                              className="btn-promote-chronology"
                              onClick={() => promoteToChronology(document.name)}
                              title="Add this chat attachment to official matter Chronology"
                              type="button"
                            >
                              <Icon name="plus" size={12} /> Add to Chronology
                            </button>
                          )}
                        </span>
                        <span className="document-action">
                          <button onClick={() => setPreviewPdfDoc(document)} type="button">
                            Open PDF
                          </button>
                          <button onClick={() => { setAttachedFile(document.name); setActiveTool('Ask LawVriksh'); setQuery(`Review ${document.name}`) }}>
                            {isProcessing ? 'View status' : 'Ask about file'}
                          </button>
                          <button aria-label={`More options for ${document.name}`}>•••</button>
                        </span>
                      </div>
                    )
                  })}
                  {workspaceDocuments.length === 0 && (
                    <div className="document-empty">
                      <Icon name="search" size={20} />
                      <strong>No files found</strong>
                      <span>Try another search or select a different folder.</span>
                    </div>
                  )}
                </div>
              ) : (
                /* Document Items: Grid Cards View with refined edges and clean tags */
                <div className="library-cards-grid">
                  {workspaceDocuments.map((document) => {
                    const isProcessing = document.detail.includes('Processing')
                    const isCaseRecord = document.category === 'case-record'
                    return (
                      <div className="document-grid-card" key={document.name}>
                        <div className="grid-card-preview">
                          <span className={`grid-file-icon ${document.tone}`}><Icon name="file" size={26} /></span>
                          <span className={`grid-cat-pill ${isCaseRecord ? 'case-record' : 'chat-upload'}`}>
                            {isCaseRecord ? 'Core Record' : 'Chat Upload'}
                          </span>
                        </div>
                        <div className="grid-card-body">
                          <strong className="grid-card-name" title={document.name}>{document.name}</strong>
                          <div className="grid-card-matter">
                            <Icon name="folder" size={13} />
                            <span>{document.matter === 'No matter — general query' ? 'General Chat' : document.matter}</span>
                          </div>
                          <div className="grid-card-meta">
                            <span>{document.detail.split(' · ')[0]}</span>
                            <span>•</span>
                            <span>{document.size}</span>
                          </div>
                        </div>
                        <div className="grid-card-actions">
                          <button
                            className="btn-grid-ask"
                            onClick={() => { setAttachedFile(document.name); setActiveTool('Ask LawVriksh'); setQuery(`Review ${document.name}`) }}
                            type="button"
                          >
                            <Icon name="spark" size={13} />
                            <span>{isProcessing ? 'Processing' : 'Ask about file'}</span>
                          </button>
                          {!document.inChronology && (
                            <button
                              className="btn-grid-chronology"
                              onClick={() => promoteToChronology(document.name)}
                              title="Add to Chronology"
                              type="button"
                            >
                              <Icon name="plus" size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                  {workspaceDocuments.length === 0 && (
                    <div className="library-empty-grid">
                      <Icon name="file" size={26} />
                      <p>No documents found in this folder or search.</p>
                      <button onClick={() => { setSelectedFolder('all'); setLibrarySearch(''); setDocCategoryTab('all') }} type="button">
                        Show All Documents
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : activeTool === 'Chronology' ? (
            <div className="artifact-workspace">
              <div className="artifact-heading">
                <div>
                  <p className="eyebrow">Generated independently for this matter</p>
                  <h1>Chronology</h1>
                  <p>Events are rebuilt from documents linked to <strong>{matter}</strong>.</p>
                </div>
                <div className="artifact-heading-actions">
                  <button onClick={() => setMatterMenuOpen(true)}>Change matter</button>
                  <span className="artifact-status"><span /> Ready · {matterDocumentCount} {matterDocumentCount === 1 ? 'source' : 'sources'}</span>
                </div>
              </div>
              <div className="artifact-tabs">
                <button className="active">All events <b>5</b></button>
                <button>Hearings <b>2</b></button>
                <button>Filings <b>1</b></button>
                <button>Facts <b>2</b></button>
              </div>
              <div className="chronology-list">
                {[
                  ['02 Nov 2026', 'Hearing', 'Hearing before the Commercial Court', 'Confirmed'],
                  ['02 Oct 2026', 'Hearing', 'Review of readiness and witness materials', 'Confirmed'],
                  ['30 Sep 2026', 'Filing', 'Written statement and supporting documents filed', 'Indexed'],
                  ['08 Jul 2026', 'Fact', 'Supply agreement and delivery schedule recorded', 'Source linked'],
                ].map(([date, category, title, status]) => (
                  <div className="chronology-row" key={`${date}-${title}`}>
                    <time>{date}</time>
                    <span className="timeline-dot"><Icon name={category === 'Hearing' ? 'clock' : 'file'} size={14} /></span>
                    <div>
                      <span>{category}</span>
                      <strong>{title}</strong>
                      <small><Icon name="file" size={13} /> Generated from matter documents</small>
                    </div>
                    <b>{status}</b>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTool === 'Case mapping' ? (
            <div className="artifact-workspace case-map-workspace">
              <div className="artifact-heading">
                <div>
                  <p className="eyebrow">Generated independently for this matter</p>
                  <h1>Case mapping</h1>
                  <p>Parties, issues, evidence, and reliefs connected across <strong>{matter}</strong>.</p>
                </div>
                <div className="artifact-heading-actions">
                  <button onClick={() => setMatterMenuOpen(true)}>Change matter</button>
                  <span className="artifact-status"><span /> Live · {matterDocumentCount} {matterDocumentCount === 1 ? 'source' : 'sources'}</span>
                </div>
              </div>
              <div className="case-map-canvas">
                <div className="map-column">
                  {[
                    ['Parties', '4'],
                    ['Advocates', '2'],
                    ['Issues', '7'],
                    ['Legal provisions', '11'],
                  ].map(([label, count]) => (
                    <button key={label}><span>{count}</span>{label}<Icon name="chevron" size={14} /></button>
                  ))}
                </div>
                <div className="map-connector left-lines" />
                <div className="map-centre">
                  <span className="matter-avatar">{matterInitials}</span>
                  <small>Matter</small>
                  <strong>{matter}</strong>
                </div>
                <div className="map-connector right-lines" />
                <div className="map-column">
                  {[
                    ['Material facts', '9'],
                    ['Evidence', '3'],
                    ['Arguments', '5'],
                    ['Reliefs', '4'],
                  ].map(([label, count]) => (
                    <button key={label}><span>{count}</span>{label}<Icon name="chevron" size={14} /></button>
                  ))}
                </div>
              </div>
              <div className="artifact-note"><Icon name="spark" size={16} /> Adding a document to this matter refreshes only this case map and chronology.</div>
            </div>
          ) : (
            <>
              {!submittedQuery ? (
                <div className="welcome">
                  <div className="welcome-mark"><Icon name="spark" size={28} /></div>
                  <p className="eyebrow">{matter === 'No matter — general query' ? 'General Legal Workspace' : 'Your legal workspace'}</p>
                  <h1>What can I help you<br />work through?</h1>
                  <p className="welcome-copy">
                    {matter === 'No matter — general query'
                      ? 'Ask any legal question, draft principles, or review general queries. Select or create a matter from the sidebar to ground answers in case files.'
                      : 'Ask a question, review a document, or create a first draft. Everything stays grounded in your selected matter.'}
                  </p>

                  <div className="suggestion-grid">
                    {suggestions.map((suggestion) => (
                      <button key={suggestion.title} onClick={() => useSuggestion(suggestion.title)}>
                        <span className="suggestion-icon"><Icon name={suggestion.icon} size={18} /></span>
                        <span>
                          <strong>{suggestion.title}</strong>
                          <small>{suggestion.hint}</small>
                        </span>
                        <Icon name="arrow" size={16} />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="conversation">
                  <div className="user-message">{currentChat?.query || submittedQuery}</div>
                  <div className="assistant-message">
                    <div className="assistant-mark"><Icon name="spark" size={17} /></div>
                    <div className="assistant-content">
                      <span className="thinking-label">
                        {currentChat?.thinkingLabel || (matter === 'No matter — general query' ? 'General Legal Research' : 'Reviewing your matter')}
                      </span>
                      <h2>{currentChat?.responseHeading || 'Comprehensive Legal Assessment & Strategy'}</h2>
                      <div className="assistant-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        {(currentChat?.responseParagraphs || [
                          `I’m using the documents in ${matter} to prepare a clear answer. I’ll separate confirmed facts from assumptions and flag anything that needs your review.`,
                          `Our analysis indicates that key statutory and contractual instruments must be evaluated against contemporary documentary evidence to establish liability and damages.`,
                          `We recommend formal notice reserving rights while proceeding with necessary interlocutory or dispute escalation steps under the agreed framework.`
                        ]).map((paragraph, idx) => (
                          <p key={idx} className="assistant-para" style={{ margin: 0 }}>{paragraph}</p>
                        ))}
                      </div>
                      {currentChat?.sources && currentChat.sources.length > 0 ? (
                        <div className="source-note">
                          <Icon name="file" size={16} />
                          <span>Referenced sources: {currentChat.sources.join(' · ')}</span>
                        </div>
                      ) : (
                        <div className="source-note"><Icon name="file" size={16} /> 3 relevant matter files found</div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              <form
                className={`composer ${isComposerDragActive ? 'is-dragging' : ''}`}
                onDragEnter={(event) => {
                  event.preventDefault()
                  setIsComposerDragActive(true)
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setIsComposerDragActive(false)
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'copy'
                  setIsComposerDragActive(true)
                }}
                onDrop={(event) => {
                  event.preventDefault()
                  const fileName =
                    event.dataTransfer.getData('application/x-lawvriksh-document') ||
                    event.dataTransfer.files[0]?.name
                  if (fileName) {
                    attachFileToChat(fileName)
                    setDocuments((current) => {
                      if (current.some((d) => d.name === fileName)) return current
                      return [
                        {
                          name: fileName,
                          detail: 'Uploaded in chat',
                          tone: 'blue',
                          matter: matter === 'No matter — general query' ? 'General Legal Workspace' : matter,
                          category: 'chat-attachment',
                          size: '1.2 MB',
                          inChronology: false,
                        },
                        ...current,
                      ]
                    })
                  }
                  setIsComposerDragActive(false)
                }}
                onSubmit={submitQuery}
              >
                {attachedFile && (
                  <div className="composer-attachment">
                    <span className="file-icon blue"><Icon name="file" size={16} /></span>
                    <span>
                      <strong>{attachedFile}</strong>
                      <small>Attached from matter files</small>
                    </span>
                    <button aria-label={`Remove ${attachedFile}`} onClick={() => setAttachedFile('')} type="button">
                      <Icon name="close" size={15} />
                    </button>
                  </div>
                )}
                <textarea
                  aria-label="Ask a legal question"
                  id="legal-query"
                  onChange={(event) => setQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey) {
                      event.preventDefault()
                      event.currentTarget.form?.requestSubmit()
                    }
                  }}
                  placeholder={
                    composerMode === 'draft'
                      ? 'Describe the legal notice, pleading, or agreement you want to draft...'
                      : 'Ask anything about this matter...'
                  }
                  rows={2}
                  value={query}
                />
                <div className="composer-controls">
                  <div>
                    <button aria-label="Attach a document" className="attach-button" type="button"><Icon name="paperclip" size={18} /></button>
                    <div aria-label="Composer mode" className="composer-mode-switch" role="group">
                      <button
                        className={composerMode === 'ask' ? 'active' : ''}
                        onClick={() => setComposerMode('ask')}
                        type="button"
                      >
                        <Icon name="chat" size={13} />
                        <span>Ask</span>
                      </button>
                      <button
                        className={composerMode === 'draft' ? 'active' : ''}
                        onClick={() => setComposerMode('draft')}
                        type="button"
                      >
                        <Icon name="draft" size={13} />
                        <span>Draft</span>
                      </button>
                    </div>
                    <button
                      aria-pressed={researchMode}
                      className={`context-pill ${researchMode ? 'is-research-active' : ''}`}
                      onClick={() => setResearchMode(!researchMode)}
                      title="Toggle deep legal research mode"
                      type="button"
                    >
                      <Icon name="spark" size={13} />
                      <span>Research Mode</span>
                    </button>
                    {erpMattersMap[matter] && (
                      <button
                        className="context-pill"
                        onClick={() => setErpModalOpen(true)}
                        title={`Grounded with ERP case ${erpMattersMap[matter].caseNumber}`}
                        type="button"
                      >
                        <span className="context-dot" style={{ background: '#a64927' }} />
                        ERP: {erpMattersMap[matter].caseNumber} • {erpMattersMap[matter].nextHearingDate}
                      </button>
                    )}
                  </div>
                  <button aria-label="Send message" className="send-button" disabled={!query.trim() && !attachedFile} type="submit">
                    <Icon name="arrow" size={19} />
                  </button>
                </div>
              </form>
              <p className="disclaimer">LawVriksh can make mistakes. Verify important legal information.</p>
            </>
          )}
        </section>

        <aside
          aria-hidden={!showRightChatPanel}
          aria-label="Matter chat side panel"
          className={`right-chat-panel ${showRightChatPanel ? 'is-open' : 'is-closed'}`}
        >
            <div className="right-chat-header">
              <div className="right-chat-header-left">
                <button
                  aria-expanded={rightChatHistoryOpen}
                  className={`right-chat-pill-btn ${rightChatHistoryOpen ? 'active' : ''}`}
                  onClick={() => setRightChatHistoryOpen(!rightChatHistoryOpen)}
                  type="button"
                >
                  <Icon name="clock" size={13} />
                  <span>History</span>
                  <Icon name="chevron" size={12} />
                </button>
                <button
                  className="right-chat-pill-btn"
                  onClick={() => {
                    setActiveChat('')
                    setSubmittedQuery('')
                    setQuery('')
                    setRightChatHistoryOpen(false)
                  }}
                  type="button"
                >
                  <Icon name="chat-plus" size={13} />
                  <span>New chat</span>
                </button>
              </div>
              <div className="right-chat-header-right" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <button
                  aria-label="Expand chat to full homepage"
                  className="right-chat-close-btn"
                  onClick={() => {
                    setRightChatHistoryOpen(false)
                    setActiveTool('Ask LawVriksh')
                  }}
                  title="Expand to full chat view"
                  type="button"
                >
                  <Icon name="expand" size={14} />
                </button>
                <button
                  aria-label="Close chat panel"
                  className="right-chat-close-btn"
                  onClick={() => setRightChatPanelOpen(false)}
                  title="Close chat panel"
                  type="button"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            </div>

            {rightChatHistoryOpen && (
              <>
                <button
                  aria-label="Close history overlay"
                  className="right-chat-history-scrim"
                  onClick={() => setRightChatHistoryOpen(false)}
                  type="button"
                />
                <div className="right-chat-history-overlay" role="dialog" aria-label="Chat history">
                  {renderChatSidebarPane(true)}
                </div>
              </>
            )}

            <div className="right-chat-body">
              {!submittedQuery ? (
                <div className="right-chat-empty">
                  <p>Hello! How can I help you with <strong>{matter}</strong> today?</p>
                </div>
              ) : (
                <div className="right-chat-thread">
                  <div className="user-message">{currentChat?.query || submittedQuery}</div>
                  <div className="assistant-message">
                    <div className="assistant-mark"><Icon name="spark" size={15} /></div>
                    <div className="assistant-content">
                      <span className="thinking-label">
                        {currentChat?.thinkingLabel || 'Matter Investigation'}
                      </span>
                      <h3>{currentChat?.responseHeading || 'Legal Assessment'}</h3>
                      <div className="assistant-body" style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {(currentChat?.responseParagraphs || [
                          `Using the documents in ${matter} to prepare a clear answer.`,
                        ]).map((paragraph, idx) => (
                          <p className="assistant-para" key={idx} style={{ margin: 0 }}>{paragraph}</p>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <form className="composer right-chat-composer" onSubmit={submitQuery}>
              <textarea
                aria-label="Ask a legal query"
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    event.currentTarget.form?.requestSubmit()
                  }
                }}
                placeholder={composerMode === 'draft' ? 'Draft a notice or pleading...' : 'Ask a legal query'}
                rows={2}
                value={query}
              />
              <div className="composer-controls">
                <div>
                  <button
                    aria-label="Attach a document"
                    className="attach-button"
                    onClick={() => {
                      setFileScope('matter')
                      setDrawerOpen(true)
                    }}
                    type="button"
                  >
                    <Icon name="plus" size={16} />
                  </button>
                  <div aria-label="Composer mode" className="composer-mode-switch" role="group">
                    <button
                      className={composerMode === 'ask' ? 'active' : ''}
                      onClick={() => setComposerMode('ask')}
                      type="button"
                    >
                      <Icon name="chat" size={12} />
                      <span>Ask</span>
                    </button>
                    <button
                      className={composerMode === 'draft' ? 'active' : ''}
                      onClick={() => setComposerMode('draft')}
                      type="button"
                    >
                      <Icon name="draft" size={12} />
                      <span>Draft</span>
                    </button>
                  </div>
                  <button
                    aria-pressed={researchMode}
                    className={`context-pill ${researchMode ? 'is-research-active' : ''}`}
                    onClick={() => setResearchMode(!researchMode)}
                    title="Toggle Research Mode"
                    type="button"
                  >
                    <Icon name="spark" size={12} />
                  </button>
                </div>
                <button
                  aria-label="Send message"
                  className="send-button"
                  disabled={!query.trim() && !attachedFile}
                  type="submit"
                >
                  <Icon name="arrow" size={17} />
                </button>
              </div>
            </form>
        </aside>
      </main>

      {
                      activeTool !== 'Global library' && activeTool !== 'Playbooks' && activeTool !== 'All Matters' && activeTool !== 'ERP Management' && activeTool !== 'Case Tracking Hub' && (
                        <>
                          {isDraggingDock && (
                            <div
                              className="dock-pill-targets-overlay"
                              style={
                                {
                                  '--dock-left-offset': `${56 + ((isHomeWorkspace || isLibraryWorkspace) && !sidebarCollapsed ? sidebarWidth : 0)}px`,
                                } as React.CSSProperties
                              }
                            >
                              <div className={`dock-pill-target bottom-center ${snapTarget === 'bottom' ? 'is-active' : ''}`} />
                              <div className={`dock-pill-target right-upper ${snapTarget === 'right' && snapRightSlot === 'upper' ? 'is-active' : ''}`} />
                              <div className={`dock-pill-target right-middle ${snapTarget === 'right' && snapRightSlot === 'middle' ? 'is-active' : ''}`} />
                              <div className={`dock-pill-target right-bottom ${snapTarget === 'right' && snapRightSlot === 'bottom' ? 'is-active' : ''}`} />
                            </div>
                          )}

                          <aside
                            aria-label="Quick matter tools dock"
                            className={`floating-tools-dock-container pos-${dockPosition} ${dockMinimized ? 'is-minimized' : ''} ${drawerOpen ? 'drawer-is-open' : ''} ${isDraggingDock ? 'is-dragging-free' : ''} ${dockBallPhase !== 'open' ? 'is-dock-ball' : ''} ${!activeFloatingMatter ? 'is-dock-disabled' : ''}`}
                            style={
                              isDraggingDock && dockDragPos
                                ? ({
                                    left: `${dockDragPos.x}px`,
                                    top: `${dockDragPos.y}px`,
                                    right: 'auto',
                                    bottom: 'auto',
                                    transform: 'translate(-50%, -50%)',
                                    '--dock-left-offset': `${56 + ((isHomeWorkspace || isLibraryWorkspace) && !sidebarCollapsed ? sidebarWidth : 0)}px`,
                                    '--dock-right-offset': showRightChatPanel ? '386px' : '18px',
                                    '--dock-right-top': dockRightSlot === 'upper' ? '26%' : dockRightSlot === 'bottom' ? '74%' : '50%',
                                  } as React.CSSProperties)
                                : ({
                                    '--dock-left-offset': `${56 + ((isHomeWorkspace || isLibraryWorkspace) && !sidebarCollapsed ? sidebarWidth : 0)}px`,
                                    '--dock-right-offset': showRightChatPanel ? '386px' : '18px',
                                    '--dock-right-top': dockRightSlot === 'upper' ? '26%' : dockRightSlot === 'bottom' ? '74%' : '50%',
                                  } as React.CSSProperties)
                            }
                          >
                            <button
                              aria-label={dockMinimized ? 'Show matter tools dock' : 'Tuck matter tools dock'}
                              className="dock-collapse-trigger"
                              onClick={() => setDockMinimized((prev) => !prev)}
                              title={dockMinimized ? 'Show tools dock' : 'Tuck tools dock to edge'}
                              type="button"
                            >
                              <Icon name="chevron" size={12} />
                            </button>
                            <div
                              className="floating-tools-island"
                              onPointerDown={(e) => handleDockPointerDown(e, false)}
                              style={{ cursor: isDraggingDock ? 'grabbing' : 'grab' }}
                            >
                              <button
                                className={`floating-matter-tag ${activeTool === 'Overview' ? 'is-overview-active' : ''}`}
                                onPointerDown={(e) => handleDockPointerDown(e, true)}
                                style={{ cursor: isDraggingDock ? 'grabbing' : activeFloatingMatter ? 'pointer' : 'grab' }}
                                title={activeFloatingMatter ? `${activeFloatingMatter} — Click for Matter Overview, or hold & drag anywhere on dock to move` : 'Hold & drag anywhere on dock to move'}
                                type="button"
                              >
                                <span>{activeFloatingMatter ? floatingMatterInitials : '—'}</span>
                                <span aria-hidden="true" className="floating-matter-overview-badge">
                                  <Icon name="spark" size={9} />
                                </span>
                              </button>

                              <button
                                className={`floating-dock-btn ${activeTool === 'Documents' ? 'active' : ''}`}
                                data-label="Documents"
                                aria-disabled={!activeFloatingMatter}
                                onClick={() => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[1]) }}
                                title={activeFloatingMatter ? `Documents (${floatingMatterDocumentCount})` : 'Select a matter first'}
                                type="button"
                              >
                                <Icon name="folder" size={17} />
                                {activeFloatingMatter && <span className="floating-badge">{floatingMatterDocumentCount}</span>}
                              </button>

                              <button
                                className={`floating-dock-btn ${activeTool === 'Case mapping' ? 'active' : ''}`}
                                data-label="Case mapping"
                                aria-disabled={!activeFloatingMatter}
                                onClick={() => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[2]) }}
                                title={activeFloatingMatter ? 'Case mapping' : 'Select a matter first'}
                                type="button"
                              >
                                <Icon name="map" size={17} />
                              </button>

                              <button
                                className={`floating-dock-btn ${activeTool === 'Chronology' ? 'active' : ''}`}
                                data-label="Chronology"
                                aria-disabled={!activeFloatingMatter}
                                onClick={() => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[3]) }}
                                title={activeFloatingMatter ? 'Chronology' : 'Select a matter first'}
                                type="button"
                              >
                                <Icon name="clock" size={17} />
                              </button>

                              {pinnedDockTools.slice(0, 2).map((toolId) => {
                                const toolMeta: Record<string, { icon: IconName; label: string; run: () => void }> = {
                                  'Tabular review': {
                                    icon: 'table',
                                    label: 'Tabular review',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[4]) },
                                  },
                                  Notes: {
                                    icon: 'note',
                                    label: 'Matter notes',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[6]) },
                                  },
                                  'Hearing prep': {
                                    icon: 'spark',
                                    label: 'Hearing prep',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[7]) },
                                  },
                                  Drafts: {
                                    icon: 'file',
                                    label: 'Drafts',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[5]) },
                                  },
                                  'Case tracking': {
                                    icon: 'globe',
                                    label: 'Case tracking',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); setActiveTool('Case tracking') },
                                  },
                                  'Log Time to ERP': {
                                    icon: 'briefcase',
                                    label: 'Log Time to ERP',
                                    run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); setErpTimeModalOpen(true) },
                                  },
                                }
                                const item = toolMeta[toolId]
                                if (!item) return null
                                return (
                                  <button
                                    className={`floating-dock-btn ${activeTool === toolId ? 'active' : ''}`}
                                    data-label={toolId}
                                    aria-disabled={!activeFloatingMatter}
                                    key={toolId}
                                    onClick={item.run}
                                    title={activeFloatingMatter ? item.label : 'Select a matter first'}
                                    type="button"
                                  >
                                    <Icon name={item.icon} size={17} />
                                  </button>
                                )
                              })}

                              <div className="floating-dock-divider" />

                              <button
                                className={`floating-dock-btn more-btn ${floatingDockExpanded ? 'active' : ''}`}
                                data-label="More actions"
                                aria-disabled={!activeFloatingMatter}
                                onClick={() => activeFloatingMatter && setFloatingDockExpanded(!floatingDockExpanded)}
                                title={activeFloatingMatter ? 'More matter tools' : 'Select a matter first'}
                                type="button"
                              >
                                <Icon name="more" size={17} />
                              </button>

                              {floatingDockExpanded && (
                                <div className="floating-dock-flyout">
                                  <div className="flyout-header">
                                    <div>
                                      <strong>More Matter Tools</strong>
                                      <small style={{ display: 'block', fontSize: 10.5, color: '#8c8273', fontWeight: 500 }}>
                                        {4 + pinnedDockTools.length + 1}/7 on dock · Pin up to 2
                                      </small>
                                    </div>
                                    <button onClick={() => setFloatingDockExpanded(false)} aria-label="Close flyout"><Icon name="close" size={14} /></button>
                                  </div>
                                  <div className="flyout-list">
                                    {[
                                      {
                                        id: 'Tabular review',
                                        icon: 'table' as IconName,
                                        run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[4]); setFloatingDockExpanded(false) },
                                      },
                                      {
                                        id: 'Notes',
                                        icon: 'note' as IconName,
                                        run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[6]); setFloatingDockExpanded(false) },
                                      },
                                      {
                                        id: 'Hearing prep',
                                        icon: 'spark' as IconName,
                                        run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[7]); setFloatingDockExpanded(false) },
                                      },
                                      {
                                        id: 'Drafts',
                                        icon: 'file' as IconName,
                                        run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); openTool(matterTools[5]); setFloatingDockExpanded(false) },
                                      },
                                      {
                                        id: 'Case tracking',
                                        icon: 'globe' as IconName,
                                        run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); setActiveTool('Case tracking'); setFloatingDockExpanded(false) },
                                      },
                                      ...(erpSyncOptions.enableTimeEntry
                                        ? [
                                            {
                                              id: 'Log Time to ERP',
                                              icon: 'briefcase' as IconName,
                                              run: () => { if (!activeFloatingMatter) return; setMatter(activeFloatingMatter); setErpTimeModalOpen(true); setFloatingDockExpanded(false) },
                                            },
                                          ]
                                        : []),
                                    ].map((tool) => {
                                      const isPinned = pinnedDockTools.includes(tool.id)
                                      const atMax = !isPinned && pinnedDockTools.length >= 2
                                      return (
                                        <div className="flyout-tool-row" key={tool.id}>
                                          <button className="flyout-tool-launch" onClick={tool.run} type="button">
                                            <Icon name={tool.icon} size={16} />
                                            <span>{tool.id}</span>
                                          </button>
                                          <button
                                            aria-label={isPinned ? `Unpin ${tool.id}` : `Pin ${tool.id} to dock`}
                                            className={`flyout-pin-btn ${isPinned ? 'is-pinned' : ''}`}
                                            disabled={atMax}
                                            onClick={(e) => {
                                              e.stopPropagation()
                                              setPinnedDockTools((prev) =>
                                                prev.includes(tool.id)
                                                  ? prev.filter((id) => id !== tool.id)
                                                  : prev.length < 2
                                                    ? [...prev, tool.id]
                                                    : prev,
                                              )
                                            }}
                                            title={atMax ? 'Max 7 cursors on dock — unpin one first' : isPinned ? 'Unpin from dock' : 'Pin to dock'}
                                            type="button"
                                          >
                                            <Icon name="pin" size={13} />
                                          </button>
                                        </div>
                                      )
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          </aside>
                        </>
                      )
                    }

                    { drawerOpen && <button aria-label="Close files" className="drawer-scrim" onClick={() => setDrawerOpen(false)} /> }
                    {(() => {
                      const activeFileScope = fileScope === 'matter' ? 'matrix' : fileScope === 'global' ? 'all' : fileScope
                      return (
                    <aside aria-hidden={!drawerOpen} className={`file-drawer ${drawerOpen ? 'is-open' : ''}`}>
                      <input
                        type="file"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileUpload}
                      />
                      <div className="drawer-header">
                        <div>
                          <p className="eyebrow">
                            {activeFileScope === 'in-chat'
                              ? (activeChat ? 'Conversation Files' : 'New Conversation')
                              : activeFileScope === 'all'
                              ? 'Portfolio Library'
                              : selectedMatrixMatter
                              ? `Matrix · ${selectedMatrixMatter}`
                              : 'Matter Matrices'}
                          </p>
                          <h2>
                            {activeFileScope === 'in-chat'
                              ? 'In this chat'
                              : activeFileScope === 'all'
                              ? 'All files'
                              : selectedMatrixMatter
                              ? selectedMatrixMatter
                              : 'Folder Matrix'}
                          </h2>
                        </div>
                        <button aria-label="Close files" className="icon-button" onClick={() => setDrawerOpen(false)} type="button">
                          <Icon name="close" size={16} />
                        </button>
                      </div>

                      <div className="library-scope-tabs">
                        <button
                          className={activeFileScope === 'in-chat' ? 'active' : ''}
                          onClick={() => { setFileScope('in-chat'); setSelectedMatrixMatter(null) }}
                          type="button"
                        >
                          In this chat ({currentChatFiles.length})
                        </button>
                        <button
                          className={activeFileScope === 'all' ? 'active' : ''}
                          onClick={() => { setFileScope('all'); setSelectedMatrixMatter(null) }}
                          type="button"
                        >
                          All files ({documents.length})
                        </button>
                        <button
                          className={activeFileScope === 'matrix' ? 'active' : ''}
                          onClick={() => setFileScope('matrix')}
                          type="button"
                        >
                          By Matrix ({availableMatterFolders.length})
                        </button>
                      </div>

                      {/* TAB 1: IN THIS CHAT */}
                      {activeFileScope === 'in-chat' && (
                        <>
                          {currentChatFiles.length === 0 ? (
                            <div className="drawer-empty-chat-files">
                              <div className="empty-chat-files-badge">
                                <Icon name="folder" size={24} />
                              </div>
                              <h3>0 files in this chat</h3>
                              <p>Upload a document, attach from Matrix, or create legal drafts in this chat to see them here.</p>
                              <div className="empty-chat-files-actions">
                                <button className="btn-drawer-upload-primary" onClick={triggerQuickUploadPrompt} type="button">
                                  <Icon name="plus" size={15} />
                                  <span>Upload file</span>
                                </button>
                                <button className="btn-drawer-switch-matrix" onClick={() => setFileScope('matrix')} type="button">
                                  <Icon name="table" size={14} />
                                  <span>Browse Matrix</span>
                                </button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div className="drawer-toolbar">
                                <label>
                                  <Icon name="search" size={16} />
                                  <input
                                    placeholder="Search chat files"
                                    value={drawerSearch}
                                    onChange={(e) => setDrawerSearch(e.target.value)}
                                  />
                                  {drawerSearch && (
                                    <button
                                      aria-label="Clear search"
                                      onClick={() => setDrawerSearch('')}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                      type="button"
                                    >
                                      <Icon name="close" size={13} />
                                    </button>
                                  )}
                                </label>
                                <button className="btn-upload-file" onClick={triggerQuickUploadPrompt} type="button">
                                  <Icon name="plus" size={15} /> Upload
                                </button>
                              </div>

                              <div className="file-list-scroll">
                                {documents
                                  .filter((doc) => currentChatFiles.includes(doc.name))
                                  .filter((doc) => doc.name.toLowerCase().includes(drawerSearch.toLowerCase()))
                                  .map((document) => (
                                    <div
                                      className="file-drawer-card"
                                      draggable
                                      key={document.name}
                                      onDragEnd={() => setIsComposerDragActive(false)}
                                      onDragStart={(event) => {
                                        event.dataTransfer.effectAllowed = 'copy'
                                        event.dataTransfer.setData('text/plain', `Review document "${document.name}"`)
                                        event.dataTransfer.setData('application/x-lawvriksh-document', document.name)
                                        window.setTimeout(() => {
                                          setDrawerOpen(false)
                                          setIsComposerDragActive(true)
                                        }, 80)
                                      }}
                                      title="Drag this document into the AI composer"
                                    >
                                      <span className={`file-icon ${document.tone}`}><Icon name="file" size={17} /></span>
                                      <div className="file-drawer-info">
                                        <span className="file-drawer-title">{document.name}</span>
                                        <div className="file-drawer-meta">
                                          <span>{document.size || '1.4 MB'}</span>
                                          <span className="file-drawer-meta-badge">In this chat</span>
                                        </div>
                                      </div>
                                      <div className="file-drawer-actions">
                                        <button
                                          className="btn-file-attach-chip is-attached"
                                          onClick={() => {
                                            setAttachedFile(document.name)
                                            setDrawerOpen(false)
                                          }}
                                          title="Set as active prompt context"
                                          type="button"
                                        >
                                          {attachedFile === document.name ? 'Active' : 'Attach'}
                                        </button>
                                        <button
                                          aria-label={`Remove ${document.name} from chat`}
                                          className="btn-file-remove-chip"
                                          onClick={() => removeFileFromChat(document.name)}
                                          title="Remove from chat"
                                          type="button"
                                        >
                                          <Icon name="close" size={13} />
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                              </div>
                            </>
                          )}
                        </>
                      )}

                      {/* TAB 2: ALL FILES */}
                      {activeFileScope === 'all' && (
                        <>
                          <div className="drawer-toolbar">
                            <label>
                              <Icon name="search" size={16} />
                              <input
                                placeholder="Search all portfolio files"
                                value={drawerSearch}
                                onChange={(e) => setDrawerSearch(e.target.value)}
                              />
                              {drawerSearch && (
                                <button
                                  aria-label="Clear search"
                                  onClick={() => setDrawerSearch('')}
                                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                  type="button"
                                >
                                  <Icon name="close" size={13} />
                                </button>
                              )}
                            </label>
                            <button className="btn-upload-file" onClick={triggerQuickUploadPrompt} type="button">
                              <Icon name="plus" size={15} /> Upload
                            </button>
                          </div>

                          <div
                            className="file-list-scroll"
                            onScroll={(e) => {
                              const target = e.currentTarget
                              if (target.scrollTop + target.clientHeight >= target.scrollHeight - 40) {
                                setAllFilesLimit((curr) => curr + 12)
                              }
                            }}
                          >
                            {(() => {
                              const filtered = documents.filter((doc) =>
                                doc.name.toLowerCase().includes(drawerSearch.toLowerCase()) ||
                                doc.matter.toLowerCase().includes(drawerSearch.toLowerCase())
                              )
                              const visible = filtered.slice(0, allFilesLimit)
                              return (
                                <>
                                  {visible.map((document) => {
                                    const isAttached = currentChatFiles.includes(document.name)
                                    return (
                                      <div
                                        className="file-drawer-card"
                                        draggable
                                        key={document.name}
                                        onDragEnd={() => setIsComposerDragActive(false)}
                                        onDragStart={(event) => {
                                          event.dataTransfer.effectAllowed = 'copy'
                                          event.dataTransfer.setData('text/plain', `Review document "${document.name}"`)
                                          event.dataTransfer.setData('application/x-lawvriksh-document', document.name)
                                          window.setTimeout(() => {
                                            setDrawerOpen(false)
                                            setIsComposerDragActive(true)
                                          }, 80)
                                        }}
                                        title="Drag this document into the AI composer"
                                      >
                                        <span className={`file-icon ${document.tone}`}><Icon name="file" size={17} /></span>
                                        <div className="file-drawer-info">
                                          <span className="file-drawer-title">{document.name}</span>
                                          <div className="file-drawer-meta">
                                            <span>{document.size || '1.8 MB'}</span>
                                            <span className="file-drawer-meta-badge">{document.matter}</span>
                                          </div>
                                        </div>
                                        <div className="file-drawer-actions">
                                          <button
                                            className={`btn-file-attach-chip ${isAttached ? 'is-attached' : ''}`}
                                            onClick={() => {
                                              if (isAttached) {
                                                removeFileFromChat(document.name)
                                              } else {
                                                attachFileToChat(document.name)
                                              }
                                            }}
                                            title={isAttached ? 'Click to detach from chat' : 'Attach to current conversation'}
                                            type="button"
                                          >
                                            {isAttached ? '✓ In chat' : '+ Attach'}
                                          </button>
                                        </div>
                                      </div>
                                    )
                                  })}
                                  {allFilesLimit < filtered.length && (
                                    <button
                                      className="btn-drawer-load-more"
                                      onClick={() => setAllFilesLimit((c) => c + 15)}
                                      type="button"
                                    >
                                      Load more ({filtered.length - allFilesLimit} remaining)
                                    </button>
                                  )}
                                </>
                              )
                            })()}
                          </div>
                        </>
                      )}

                      {/* TAB 3: MATRIX / FOLDERS */}
                      {activeFileScope === 'matrix' && (
                        <>
                          {selectedMatrixMatter === null ? (
                            <>
                              <div className="drawer-toolbar">
                                <label>
                                  <Icon name="search" size={16} />
                                  <input
                                    placeholder="Search matter matrices"
                                    value={drawerSearch}
                                    onChange={(e) => setDrawerSearch(e.target.value)}
                                  />
                                  {drawerSearch && (
                                    <button
                                      aria-label="Clear search"
                                      onClick={() => setDrawerSearch('')}
                                      style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                                      type="button"
                                    >
                                      <Icon name="close" size={13} />
                                    </button>
                                  )}
                                </label>
                              </div>

                              <div className="matrix-cards-list">
                                {availableMatterFolders
                                  .filter((item) => item.toLowerCase().includes(drawerSearch.toLowerCase()))
                                  .map((item) => {
                                    const count = documents.filter((d) => d.matter === item).length
                                    return (
                                      <div
                                        className="matrix-card"
                                        key={item}
                                        onClick={() => {
                                          setSelectedMatrixMatter(item)
                                          setDrawerSearch('')
                                        }}
                                      >
                                        <div className="matrix-card-icon">
                                          <Icon name={matterIcons[item] || 'folder'} size={16} />
                                        </div>
                                        <div className="matrix-card-body">
                                          <span className="matrix-card-title">{item}</span>
                                          <span className="matrix-card-subtitle">Connected files matrix</span>
                                        </div>
                                        <span className="matrix-card-count">{count} files</span>
                                        <Icon name="chevron" size={14} />
                                      </div>
                                    )
                                  })}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="matrix-breadcrumb-bar">
                                <button
                                  className="btn-matrix-back"
                                  onClick={() => setSelectedMatrixMatter(null)}
                                  type="button"
                                >
                                  <Icon name="arrow" size={13} />
                                  <span>All Matrices</span>
                                </button>
                                <span className="matrix-breadcrumb-sep">/</span>
                                <span className="matrix-breadcrumb-title">{selectedMatrixMatter}</span>
                              </div>

                              <div className="drawer-toolbar">
                                <label>
                                  <Icon name="search" size={16} />
                                  <input
                                    placeholder={`Search in ${selectedMatrixMatter}`}
                                    value={drawerSearch}
                                    onChange={(e) => setDrawerSearch(e.target.value)}
                                  />
                                </label>
                                <button className="btn-upload-file" onClick={triggerQuickUploadPrompt} type="button">
                                  <Icon name="plus" size={15} /> Upload
                                </button>
                              </div>

                              <div className="file-list-scroll">
                                {documents
                                  .filter((doc) => doc.matter === selectedMatrixMatter)
                                  .filter((doc) => doc.name.toLowerCase().includes(drawerSearch.toLowerCase()))
                                  .map((document) => {
                                    const isAttached = currentChatFiles.includes(document.name)
                                    return (
                                      <div
                                        className="file-drawer-card"
                                        draggable
                                        key={document.name}
                                        onDragEnd={() => setIsComposerDragActive(false)}
                                        onDragStart={(event) => {
                                          event.dataTransfer.effectAllowed = 'copy'
                                          event.dataTransfer.setData('text/plain', `Review document "${document.name}"`)
                                          event.dataTransfer.setData('application/x-lawvriksh-document', document.name)
                                          window.setTimeout(() => {
                                            setDrawerOpen(false)
                                            setIsComposerDragActive(true)
                                          }, 80)
                                        }}
                                        title="Drag this document into the AI composer"
                                      >
                                        <span className={`file-icon ${document.tone}`}><Icon name="file" size={17} /></span>
                                        <div className="file-drawer-info">
                                          <span className="file-drawer-title">{document.name}</span>
                                          <div className="file-drawer-meta">
                                            <span>{document.size || '1.6 MB'}</span>
                                            <span className="file-drawer-meta-badge">{document.detail}</span>
                                          </div>
                                        </div>
                                        <div className="file-drawer-actions">
                                          <button
                                            className={`btn-file-attach-chip ${isAttached ? 'is-attached' : ''}`}
                                            onClick={() => {
                                              if (isAttached) {
                                                removeFileFromChat(document.name)
                                              } else {
                                                attachFileToChat(document.name)
                                              }
                                            }}
                                            title={isAttached ? 'In current conversation' : 'Attach to current conversation'}
                                            type="button"
                                          >
                                            {isAttached ? '✓ In chat' : '+ Attach'}
                                          </button>
                                        </div>
                                      </div>
                                    )
                                  })}
                              </div>
                            </>
                          )}
                        </>
                      )}

                      <div className="drawer-tip">
                        <Icon name="spark" size={16} />
                        <p><strong>Drag & Drop</strong><span>Drag any document directly into the legal composer to ground answers.</span></p>
                      </div>
                    </aside>
                      )
                    })()}
                    {
                      showTour && (
                        <div className="tour-overlay" onClick={() => setShowTour(false)}>
                          <div className="tour-modal" onClick={(e) => e.stopPropagation()}>
                            <div className="tour-header">
                              <span className="tour-step-badge">Quick Tour · Step {tourStep} of 4</span>
                              <button aria-label="Close tour" className="tour-close-btn" onClick={() => setShowTour(false)}>
                                <Icon name="close" size={16} />
                              </button>
                            </div>

                            <div className="tour-body">
                              {tourStep === 1 && (
                                <>
                                  <div className="tour-step-icon-wrap"><Icon name="home" size={24} /></div>
                                  <h3>Welcome to LawVriksh</h3>
                                  <p>
                                    LawVriksh is your AI-native legal workspace. You can use it in two distinct modes: <strong>General Query</strong> for fast ad-hoc research, or <strong>Matters</strong> for deep case-grounded work.
                                  </p>
                                  <div className="tour-tip-box">
                                    <Icon name="spark" size={16} />
                                    <span>General questions stay private and are never mixed with client matter files.</span>
                                  </div>
                                </>
                              )}

                              {tourStep === 2 && (
                                <>
                                  <div className="tour-step-icon-wrap"><Icon name="briefcase" size={24} /></div>
                                  <h3>Matters Keep Work Grounded</h3>
                                  <p>
                                    Every client or dispute is organized as a <strong>Matter</strong>. When you upload contracts, briefs, or evidence to a matter, all answers cite exact paragraph references.
                                  </p>
                                  <div className="tour-tip-box">
                                    <Icon name="folder" size={16} />
                                    <span>Switch matters anytime from the top center switcher or the left sidebar.</span>
                                  </div>
                                </>
                              )}

                              {tourStep === 3 && (
                                <>
                                  <div className="tour-step-icon-wrap"><Icon name="table" size={24} /></div>
                                  <h3>Automated Legal Intelligence Tools</h3>
                                  <p>
                                    Inside any matter, you have specialized tools docked on the right: <strong>Smart Chronology</strong> (auto-extracts dates), <strong>Case Mapping</strong> (maps arguments & claims), and <strong>Tabular Review</strong>.
                                  </p>
                                  <div className="tour-tip-box">
                                    <Icon name="clock" size={16} />
                                    <span>The right tool dock can be minimized anytime using the toggle arrow.</span>
                                  </div>
                                </>
                              )}

                              {tourStep === 4 && (
                                <>
                                  <div className="tour-step-icon-wrap"><Icon name="library" size={24} /></div>
                                  <h3>Global Library & Firm Playbooks</h3>
                                  <p>
                                    Need to search across every matter at once? Use the <strong>Global Library</strong> on the leftmost utility rail. Use <strong>Playbooks</strong> to standardize dispute arguments across the practice.
                                  </p>
                                  <div className="tour-tip-box">
                                    <Icon name="spark" size={16} />
                                    <span>You're all set! Click below to explore a live sample case or start fresh.</span>
                                  </div>
                                </>
                              )}
                            </div>

                            <div className="tour-footer">
                              <div className="tour-dots">
                                {[1, 2, 3, 4].map((step) => (
                                  <span
                                    className={`tour-dot ${tourStep === step ? 'active' : ''}`}
                                    key={step}
                                    onClick={() => setTourStep(step)}
                                    style={{ cursor: 'pointer' }}
                                  />
                                ))}
                              </div>

                              <div className="tour-actions">
                                <button
                                  className="btn-tour-secondary"
                                  onClick={() => setShowTour(false)}
                                  type="button"
                                >
                                  Skip
                                </button>
                                {tourStep > 1 && (
                                  <button
                                    className="btn-tour-secondary"
                                    onClick={() => setTourStep(tourStep - 1)}
                                    type="button"
                                  >
                                    Back
                                  </button>
                                )}
                                {tourStep < 4 ? (
                                  <button
                                    className="btn-tour-primary"
                                    onClick={() => setTourStep(tourStep + 1)}
                                    type="button"
                                  >
                                    Next <Icon name="arrow" size={14} />
                                  </button>
                                ) : (
                                  <button
                                    className="btn-tour-primary"
                                    onClick={() => {
                                      loadSampleData()
                                      setShowTour(false)
                                    }}
                                    type="button"
                                  >
                                    Explore Sample Case <Icon name="arrow" size={14} />
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    }

      <ErpIntegrationModal
        connected={erpConnected}
        erpUrl={erpUrl}
        lastSyncedAt={erpLastSyncedAt}
        onClose={() => setErpModalOpen(false)}
        onDisconnect={handleErpDisconnect}
        onSyncSuccess={handleErpSyncSuccess}
        open={erpModalOpen}
        roleScope={erpRoleScope}
        syncedDocsCount={documents.filter((d) => d.detail.startsWith('Synced from')).length}
        syncedMattersCount={Object.keys(erpMattersMap).length}
        syncOptions={erpSyncOptions}
        userId={erpUserId}
      />

      <ErpImportModal
        autoSyncedCases={trackedErpCases}
        cases={erpMyCases}
        connected={erpConnected}
        erpUrl={erpUrl}
        importedMatterNames={Object.keys(erpMattersMap)}
        onClose={() => setErpImportModalOpen(false)}
        onImportCases={handleImportErpCases}
        onToggleAutoSync={(caseNo) =>
          setTrackedErpCases((prev) =>
            prev.includes(caseNo) ? prev.filter((c) => c !== caseNo) : [...prev, caseNo],
          )
        }
        open={erpImportModalOpen}
      />

      {erpSetupState.open && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-[240] flex items-center justify-center bg-[#1a1917]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
        >
          <div className="flex w-full max-w-[400px] flex-col items-center rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-7 text-center text-[#1a1917] shadow-2xl">
            <div className="erp-setup-spinner" />
            <h3 className="mt-4 text-base font-semibold text-[#1a1714]">
              Please wait. We are just doing setup for you
            </h3>
            <p className="mt-1.5 text-xs text-[#6f685d]">
              Creating Matter workspace and importing Order Sheets, Documents &amp; SOPs for{' '}
              <strong>{erpSetupState.label}</strong>...
            </p>
          </div>
        </div>
      )}

      <ErpTimeEntryModal
        defaultSummary={currentChat?.query ? `Research & analysis: ${currentChat.query}` : undefined}
        erpMeta={erpMattersMap[matter]}
        erpUrl={erpUrl}
        matterName={matter}
        onClose={() => setErpTimeModalOpen(false)}
        onEntryRecorded={(receipt) => setErpTimeEntries((prev) => [receipt, ...prev])}
        open={erpTimeModalOpen}
        recentEntries={erpTimeEntries}
      />

      {pendingRemainingDocsImport && (
        <div
          aria-modal="true"
          className="fixed inset-0 z-[248] flex items-center justify-center bg-[#1a1917]/50 p-4 backdrop-blur-[2px]"
          onClick={() => setPendingRemainingDocsImport(null)}
          role="dialog"
        >
          <div
            className="w-full max-w-[440px] rounded-2xl border border-[#ddd7cd] bg-[#fbf8f2] p-6 text-[#1a1917] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#1a1714]">
              Matter Created · Import Remaining Documents?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5a5348]">
              <strong>{pendingRemainingDocsImport.matterName}</strong> has been created and its latest court
              updates &amp; Order Sheets are attached. Do you want to fetch all remaining documents (Advocate
              Paper-Book, Registry/Notices, and historical Order Sheets) from the ERP?
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                className="rounded-lg border border-[#d6cfc4] bg-white px-3.5 py-2 text-xs font-medium text-[#1a1714] hover:bg-[#f4efe6]"
                onClick={() => setPendingRemainingDocsImport(null)}
                type="button"
              >
                Not Now
              </button>
              <button
                className="rounded-lg bg-[#a64927] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
                onClick={() => {
                  const target = pendingRemainingDocsImport
                  setPendingRemainingDocsImport(null)
                  handleImportErpCases([
                    {
                      id: `erp-${target.filNo}`,
                      caseNumber: target.caseNumber,
                      matterName: target.matterName,
                      court: 'High Court of Madhya Pradesh',
                      bench: 'MP High Court',
                      nextHearingDate: 'Awaiting date',
                      stage: 'Motion Hearing (M)',
                      sourceUrl: erpUrl,
                      lastSyncedAt: new Date().toISOString(),
                      documents: [],
                    },
                  ])
                }}
                type="button"
              >
                Yes, Import All Documents
              </button>
            </div>
          </div>
        </div>
      )}

      {previewPdfDoc && (() => {
        const getDocSec = (d: AppDocument): string => {
          const hay = `${d.name} ${d.detail} ${d.category}`.toLowerCase()
          if (/judgment|final[\s_]*order/.test(hay)) return 'Judgments'
          if (/order[\s_]*sheet|_os_|order pdf/.test(hay)) return 'Order Sheets'
          if (/paper-book \(adv\)|_adv_|petition|affidavit|agreement|plaint|written statement|main/.test(hay)) {
            return 'Pleadings (Adv)'
          }
          if (/office \/ board \(b\)|_b_|checker|memorandum|compsheet|notesheet|lower court|reference/.test(hay)) {
            return 'Registry / Notices'
          }
          if (!hay.includes('erp.mphc.gov.in')) return 'Private Uploads'
          return 'Pleadings (Adv)'
        }
        const getDocDate = (d: AppDocument): string => {
          const m = `${d.detail} ${d.name}`.match(/\b(\d{4}-\d{2}-\d{2})\b/)
          return m ? m[1] : ''
        }
        const secOrder = ['Order Sheets', 'Judgments', 'Pleadings (Adv)', 'Registry / Notices', 'Private Uploads']
        const allMatterDocs = documents.filter((d) => d.matter === previewPdfDoc.matter)
        const activeSections = ['All', ...secOrder.filter((s) => allMatterDocs.some((d) => getDocSec(d) === s))]
        const effectiveSection = activeSections.includes(previewSection) ? previewSection : 'All'

        const siblingDocs = allMatterDocs
          .filter((d) => effectiveSection === 'All' || getDocSec(d) === effectiveSection)
          .sort((a, b) => {
            if (effectiveSection === 'All') {
              const sa = secOrder.indexOf(getDocSec(a))
              const sb = secOrder.indexOf(getDocSec(b))
              if (sa !== sb) return sa - sb
            }
            const da = getDocDate(a)
            const db = getDocDate(b)
            if (da && db && da !== db) {
              return docSortOrder === 'newest' ? db.localeCompare(da) : da.localeCompare(db)
            }
            return 0
          })

        const currentIdx = siblingDocs.findIndex((d) => d.name === previewPdfDoc.name)
        const prevDoc = currentIdx > 0 ? siblingDocs[currentIdx - 1] : null
        const nextDoc = currentIdx >= 0 && currentIdx < siblingDocs.length - 1 ? siblingDocs[currentIdx + 1] : null
        return (
          <div
            aria-modal="true"
            className="fixed inset-0 z-[250] flex items-end justify-center bg-[#1a1917]/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
            onClick={() => setPreviewPdfDoc(null)}
            role="dialog"
          >
            <div
              className="flex h-[94dvh] w-full max-w-[1180px] flex-col overflow-hidden rounded-t-2xl border border-[#ddd7cd] bg-[#fbf8f2] text-[#1a1917] shadow-2xl sm:h-[90vh] sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e4dfd5] px-4 py-2.5 sm:px-5 sm:py-3">
                <div className="min-w-0 flex-1">
                  <h3 className="truncate text-xs font-semibold text-[#1a1714] sm:text-sm">{previewPdfDoc.name}</h3>
                  <p className="truncate text-[11px] text-[#6f685d] sm:text-xs">
                    {previewPdfDoc.matter} • {previewPdfDoc.detail}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {siblingDocs.length > 1 && (
                    <>
                      <button
                        className="rounded-lg border border-[#d6cfc4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1a1714] hover:bg-[#f4efe6] disabled:opacity-40"
                        disabled={!prevDoc}
                        onClick={() => prevDoc && setPreviewPdfDoc(prevDoc)}
                        type="button"
                      >
                        ← Prev
                      </button>
                      <button
                        className="rounded-lg border border-[#d6cfc4] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1a1714] hover:bg-[#f4efe6] disabled:opacity-40"
                        disabled={!nextDoc}
                        onClick={() => nextDoc && setPreviewPdfDoc(nextDoc)}
                        type="button"
                      >
                        Next →
                      </button>
                    </>
                  )}
                  {previewPdfDoc.sourceUrl && (
                    <a
                      className="hidden rounded-lg border border-[#d6cfc4] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1714] hover:bg-[#f4efe6] sm:inline-block"
                      href={previewPdfDoc.sourceUrl}
                      rel="noreferrer"
                      target="_blank"
                    >
                      Open in new tab
                    </a>
                  )}
                  <button
                    className="rounded-lg border border-[#d6cfc4] bg-white px-3 py-1.5 text-xs font-medium text-[#1a1714] hover:bg-[#f4efe6]"
                    onClick={() => setPreviewPdfDoc(null)}
                    type="button"
                  >
                    Close
                  </button>
                </div>
              </div>
              <div className="flex flex-1 flex-col overflow-hidden md:flex-row">
                {allMatterDocs.length > 1 && (
                  <aside className="flex max-h-[160px] w-full shrink-0 flex-col border-b border-[#e4dfd5] bg-white md:max-h-none md:w-[285px] md:border-b-0 md:border-r">
                    <div className="border-b border-[#eee9df] p-2.5">
                      <div className="mb-2 flex items-center justify-between px-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8c867c]">
                          Matter Index ({siblingDocs.length})
                        </span>
                        <button
                          className="rounded border border-[#d6cfc4] px-2 py-0.5 text-[10px] font-semibold text-[#1a1714] hover:bg-[#f4efe6]"
                          onClick={() => setDocSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
                          type="button"
                        >
                          {docSortOrder === 'newest' ? '↓ Newest' : '↑ Oldest'}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {activeSections.map((sec) => (
                          <button
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                              effectiveSection === sec
                                ? 'bg-[#a64927] text-white'
                                : 'bg-[#f4efe6] text-[#5a5348] hover:bg-[#ebe4d8]'
                            }`}
                            key={sec}
                            onClick={() => {
                              setPreviewSection(sec)
                              const firstInSec = allMatterDocs.find((d) => sec === 'All' || getDocSec(d) === sec)
                              if (firstInSec && sec !== 'All' && getDocSec(previewPdfDoc as AppDocument) !== sec) {
                                setPreviewPdfDoc(firstInSec)
                              }
                            }}
                            type="button"
                          >
                            {sec}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto p-2 space-y-1">
                      {siblingDocs.map((d, idx) => {
                        const active = d.name === previewPdfDoc.name
                        const secName = getDocSec(d)
                        const prevSecName = idx > 0 ? getDocSec(siblingDocs[idx - 1]) : null
                        const showGroupHeader = effectiveSection === 'All' && secName !== prevSecName
                        return (
                          <div key={`${d.matter}-${d.name}-${idx}`}>
                            {showGroupHeader && (
                              <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-[#a64927]">
                                {secName}
                              </div>
                            )}
                            <button
                              className={`w-full rounded-lg px-2.5 py-2 text-left text-xs transition ${
                                active
                                  ? 'bg-[#fbf4ef] font-semibold text-[#a64927] ring-1 ring-[#a64927]/30'
                                  : 'text-[#1a1714] hover:bg-[#f8f5ef]'
                              }`}
                              onClick={() => setPreviewPdfDoc(d)}
                              type="button"
                            >
                              <div className="truncate">
                                <span className="mr-1.5 text-[10px] text-[#8c867c]">{idx + 1}.</span>
                                {d.name}
                              </div>
                              <div className="mt-0.5 truncate text-[10px] text-[#6f685d]">
                                {d.detail.replace('Synced from erp.mphc.gov.in • ', '')}
                              </div>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </aside>
                )}
                <div className="flex-1 bg-[#ede8df]">
                  {previewPdfDoc.sourceUrl ? (
                    <iframe
                      className="h-full w-full border-0 bg-white"
                      key={previewPdfDoc.sourceUrl}
                      src={previewPdfDoc.sourceUrl}
                      title={previewPdfDoc.name}
                    />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center p-8 text-center">
                      <p className="text-sm font-semibold text-[#1a1714]">No live PDF attached to this sample record</p>
                      <p className="mt-1 max-w-md text-xs text-[#6f685d]">
                        Import a real matter from MP High Court ERP to preview downloaded order-sheet PDFs directly in this pop-up.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })()}

      {/* Mobile Bottom Navigation Bar (<= 820px) */}
      {mobileToolsMode === 'fab-sheet' && showMobileMatterTools && (
        <button
          aria-expanded={mobileToolsSheetOpen}
          aria-label="Open matter tools"
          className={`mobile-tools-fab ${!activeFloatingMatter ? 'is-disabled' : ''} ${mobileToolsSheetOpen ? 'is-open' : ''}`}
          onClick={() => setMobileToolsSheetOpen((prev) => !prev)}
          title={activeFloatingMatter ? `${activeFloatingMatter} — Matter tools` : 'Select a matter first'}
          type="button"
        >
          <span className="mobile-tools-fab-initials">{activeFloatingMatter ? floatingMatterInitials : <Icon name="spark" size={17} />}</span>
          <span className="mobile-tools-fab-dot" aria-hidden="true">
            <Icon name="spark" size={9} />
          </span>
        </button>
      )}

      {(mobileToolsMode === 'fab-sheet' || mobileToolsMode === 'header-pill') && mobileToolsSheetOpen && (
        <>
          <div className="mobile-tools-sheet-backdrop" onClick={() => setMobileToolsSheetOpen(false)} />
          <div aria-label="Matter tools" className="mobile-tools-sheet" role="dialog">
            <div className="mobile-tools-sheet-handle" />
            <div className="mobile-tools-sheet-header">
              <div>
                <strong>{activeFloatingMatter || 'Select a matter'}</strong>
                <small>
                  {activeFloatingMatter
                    ? 'Quickly jump to any tool for this matter'
                    : 'Tap a matter below to unlock all tools'}
                </small>
              </div>
              <button aria-label="Close tools" onClick={() => setMobileToolsSheetOpen(false)} type="button">
                <Icon name="close" size={16} />
              </button>
            </div>
            <div className="mobile-tools-sheet-matters">
              {matters.map((m) => (
                <button
                  className={`mobile-tools-sheet-matter-pill ${activeFloatingMatter === m ? 'active' : ''}`}
                  key={m}
                  onClick={() => {
                    setMatter(m)
                    setDockMatter(m)
                  }}
                  type="button"
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="mobile-tools-sheet-grid">
              {mobileMatterToolItems.map((item) => (
                <button
                  className={`mobile-tools-sheet-item ${item.active ? 'active' : ''}`}
                  disabled={!activeFloatingMatter}
                  key={item.id}
                  onClick={() => {
                    item.run()
                    setMobileToolsSheetOpen(false)
                  }}
                  type="button"
                >
                  <span className="mobile-tools-sheet-icon">
                    <Icon name={item.icon} size={17} />
                  </span>
                  <span className="mobile-tools-sheet-label">{item.label}</span>
                  {typeof item.badge === 'number' && <span className="mobile-tools-sheet-badge">{item.badge}</span>}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      <nav aria-label="Mobile navigation" className="mobile-bottom-nav">
        <button
          className={isHomeWorkspace ? 'active' : ''}
          onClick={goHome}
          type="button"
        >
          <Icon name="home" size={18} />
          <span>Home</span>
        </button>
        <button
          className={activeTool === 'All Matters' || activeTool === 'Overview' || activeTool === 'Documents' ? 'active' : ''}
          onClick={openAllMatters}
          type="button"
        >
          <Icon name="briefcase" size={18} />
          <span>Matters</span>
        </button>
        <button
          className={activeTool === 'Global library' ? 'active' : ''}
          onClick={() => openLibrary('global')}
          type="button"
        >
          <Icon name="library" size={18} />
          <span>Library</span>
        </button>
        <button
          className={activeTool === 'Playbooks' ? 'active' : ''}
          onClick={openPlaybooks}
          type="button"
        >
          <Icon name="scale" size={18} />
          <span>Playbooks</span>
        </button>
        <button
          className={activeTool === 'Notes' ? 'active' : ''}
          onClick={() => openTool(matterTools[6])}
          type="button"
        >
          <Icon name="note" size={18} />
          <span>Notes</span>
        </button>
        <button
          className={activeTool === 'Case Tracking Hub' || activeTool === 'Case tracking' ? 'active' : ''}
          onClick={() => {
            setActiveTool('Case Tracking Hub')
            setSidebarOpen(false)
            setMatterMoreOpen(false)
          }}
          type="button"
        >
          <Icon name="shield" size={18} />
          <span>Tracker</span>
        </button>
      </nav>
    </div>
              )
}
