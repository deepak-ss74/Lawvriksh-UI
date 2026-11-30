# LawVriksh Frontend Architecture & Logic Implementation Guide

> **Target Version**: LawVriksh UI V4 (Core Production Home Workspace)  
> **Source Component**: [`src/app/(frontend)/LawVrikshAppV4.tsx`](file:///Users/deepakkumar/Downloads/Simplify%20Lawvriksh%20Website/src/app/(frontend)/LawVrikshAppV4.tsx)  
> **Primary Stylesheet**: [`src/app/(frontend)/styles.css`](file:///Users/deepakkumar/Downloads/Simplify%20Lawvriksh%20Website/src/app/(frontend)/styles.css)  
> **Purpose**: Complete blueprint, state contracts, interaction algorithms, and CSS mechanics required to replicate, refactor, or build a new modern legal AI workspace from scratch.

---

## Table of Contents
1. [High-Level Architectural Overview](#1-high-level-architectural-overview)
2. [State Machine & Data Contracts](#2-state-machine--data-contracts)
3. [Top Application Header](#3-top-application-header)
4. [Leftmost Global Utility Rail](#4-leftmost-global-utility-rail)
5. [Collapsible & Split-Resizable Sidebar](#5-collapsible--split-resizable-sidebar)
6. [Central Legal Chat & Composer Workspace](#6-central-legal-chat--composer-workspace)
7. [Context-Aware 3-Scope File Drawer](#7-context-aware-3-scope-file-drawer)
8. [Movable & 4-Edge Snappable Floating Tools Dock](#8-movable--4-edge-snappable-floating-tools-dock)
9. [CSS Design Tokens, Stacking (Z-Index), & Edge Cases](#9-css-design-tokens-stacking-z-index--edge-cases)

---

## 1. High-Level Architectural Overview

The application is structured into four reactive layout layers:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ [LawVriksh]  [⌘B]   [📁 Feature comparison v]                      [Files 0]  [Profile]│ HEADER
├───────┬──────────────────────┬─────────────────────────────────────────────────┬───────┤
│ RAIL  │ SIDEBAR (Resizable)  │ MAIN CHAT WORKSPACE (Gutter-aware)              │ DOCK  │
│       │                      │                                                 │       │
│ [🏠]  │ [+ New conversation] │ Welcome Screen / Active Conversation            │ [:::] │
│       │                      │ - Thinking Label & Headings                     │ [⤹⤸]  │
│ [📁]  │ ▼ MATTERS            │ - Precedent & Fact Analysis                     │ [ZP]  │
│       │   📁 Asterix... [⋮][+]│                                                 │ [✨]  │
│ [📚]  │      💬 Reconcile... │                                                 │ [📁]  │
│       │ ═════ Splitter ═════ │                                                 │ [🗺️]  │
│ [📖]  │ ▼ RECENT             │ ┌─────────────────────────────────────────────┐ │ [⏱️]  │
│       │   💬 Non-compete...  │ │ AI Composer (Drag & Drop Target)      [  ➤] │ │ [📊]  │
│ [📝]  │                      │ └─────────────────────────────────────────────┘ │ [⋮]   │
└───────┴──────────────────────┴─────────────────────────────────────────────────┴───────┘
```

---

## 2. State Machine & Data Contracts

### A. Core TypeScript Models

```typescript
export type MatterChat = {
  id: string
  title: string
  time: string
  matter: string
  pinned?: boolean
  updatedAt: number
  query?: string
  thinkingLabel?: string
  responseHeading?: string
  responseParagraphs?: string[]
  sources?: string[]
  files?: string[] // Documents attached specifically to this chat
}

export type AppDocument = {
  name: string
  matter: string
  category: 'case-record' | 'chat-attachment'
  tone: 'neutral' | 'accent' | 'warm'
  detail: string
  size?: string
}
```

### B. State Registry

| State Variable | Type | Default | Description |
|---|---|---|---|
| `matter` | `string` | `'Asterix Precision Castings'` | Currently active workspace matter context (`'No matter — general query'` for standalone chat). |
| `activeChat` | `string` | `''` | ID of the active conversation (`''` represents home / new chat). |
| `submittedQuery` | `string` | `''` | Current grounded question. Empty triggers the Welcome Hero view. |
| `newChatFiles` | `string[]` | `[]` | Files staged during an unsaved new chat (`!activeChat`). |
| `dockMatter` | `string \| null` | `null` | Matter explicitly targeted by the floating tools dock. |
| `dockPosition` | `'right' \| 'bottom' \| 'left' \| 'top'` | `'right'` | Active edge attachment of the movable tools dock. |
| `dockMinimized` | `boolean` | `false` | Whether the floating dock is collapsed into its edge trigger. |
| `fileScope` | `'in-chat' \| 'all' \| 'matrix'` | `'in-chat'` | Active view tab inside the right-hand file drawer. |
| `drawerOpen` | `boolean` | `false` | Sliding state of the right-hand file drawer. |
| `mattersSplitPercent`| `number \| null` | `null` | Vertical height percentage allocated to the Matters sidebar list. |
| `sidebarCollapsed` | `boolean` | `false` | Desktop width toggle for the left navigation sidebar. |

---

## 3. Top Application Header

### A. Dynamic Chat Title Pill (ChatGPT Reference Pattern)
The top header title is context-sensitive and acts as an interactive menu:

1. **New Conversation State (`!activeChat`)**:
   - Header title area renders `null` (completely blank), keeping the interface distraction-free.
2. **Matter-Linked Chat State (`currentChat.matter !== 'No matter — general query'`)**:
   - Renders: `[📁 Matter-Folder-Icon] [Chat Title Text] [⌄ Chevron]`
   - Matter icon uses warm terracotta `#a64927`.
   - Title text has `max-width: 340px`, smoothly truncating with `text-overflow: ellipsis`.
3. **General / Non-Matter Chat State**:
   - Renders: `[Chat Title Text] [⌄ Chevron]` without the folder icon.

### B. Floating Actions Dropdown Menu
Clicking the title pill toggles `.header-chat-dropdown` (248px width, 14px radius, backdrop blur):
- **✏️ Rename** (`⌥⌘R`): Prompts new title; updates conversation title and promotes in recents.
- **📌 Pin / Unpin chat** (`⌥⌘P`): Toggles priority sorting flag `chat.pinned`.
- **🔒 Lock chat**: Locks conversation permissions into read-only mode.
- *Divider*
- **🌐 Open on lawvriksh.com**: Generates and copies shareable link to clipboard.
- *Divider*
- **🗄️ Archive** (`⇧⌘A`): Soft-deletes the conversation from active view.
- **🗑️ Delete** (`#dc2626` Danger): Removes conversation permanently.
- *Divider*
- **📁 Move to project >**: Moves chat to any existing matter.
- **✕ Remove from project**: Only shown for matter chats; resets chat to general non-matter.

### C. Dynamic "Files" Header Badge
- **New Chat / Zero Files**: Renders **`Files 0`** (`.files-button b.is-zero`) in muted `#8c8273` styling.
- **Attached Files Present**: Renders **`Files N`** (`.files-button b.has-files`) in bold `#ffffff` on `#a64927` terracotta badge.
- **Computation Formula**:
  ```typescript
  const currentChatFiles: string[] = useMemo(() => {
    if (!activeChat) return newChatFiles
    return currentChat?.files || []
  }, [activeChat, currentChat, newChatFiles])
  ```

---

## 4. Leftmost Global Utility Rail

A 56px dark/neutral vertical rail (`.utility-rail`) providing 1-click mode switching:
- **`[🏠]` Chat Home**: Resets active tools and returns to the AI conversational interface.
- **`[📁]` All Matters**: Switches to portfolio directory overview of all legal disputes and proceedings.
- **`[📚]` Global Library**: Opens repository search across all evidentiary records.
- **`[📖]` Playbooks**: Standardizes strategic clauses and arguments.
- **`[📝]` Saved Notes**: Personal attorney scratchpads and research briefs.
- **Theme Switcher (`Light` / `Dark` / `System`)**: Positioned above the AI Usage & Profile badges, persisting selection in `localStorage` and following `prefers-color-scheme: dark` when set to `System`.
- **Bottom Profile**: User initials badge with firm workspace settings and ERP & Integrations.

---

## 5. Collapsible & Split-Resizable Sidebar

### A. Matters Section Interaction Contract

#### 1. Single-Click Behavior (`onClick`)
- **Matter Open/Expand**:
  - `setDockMatter(item)`: Instantly reveals the floating tools dock on the right.
  - `setDockMinimized(false)`: Ensures tools are un-collapsed.
  - **Zero Auto-Chat Disruption**: Does **NOT** switch or auto-open any conversation. The user's active screen remains 100% intact.
  - Toggles the matter sub-chats accordion (`setExpandedMatter`) after a 240ms debounce window.
- **Matter Close/Collapse**:
  - If the user was in a non-matter general query chat (`matter === 'No matter — general query'`), collapsing the matter folder **automatically hides the floating dock** (`setDockMatter(null)`).
  - If the user is actively working inside that matter (`matter === item`), the dock stays open, maintaining workflow continuity.

#### 2. Double-Click Behavior (`onDoubleClick`)
- Bypasses chat and opens the **Matter Overview Hub** dashboard (`openMatterOverview(item, 'chats')`).

#### 3. Sub-Chat 10-Item Cap & "View all"
- Renders a maximum of the **top 10 most recent sub-chats** (pinned items first, then by `updatedAt`).
- When a matter contains >10 chats, renders a sleek button:  
  `View all (N) chats →`  
  Clicking immediately opens the Matter Overview Hub showing the full searchable ledger.

### B. Title Marquee Scroll on Hover (ChatGPT Pattern)
- Replaces ugly `...` with `text-overflow: clip`.
- When row title overflows container (`.is-overflowing`), hovering triggers horizontal keyframe marquee:
  ```css
  @keyframes title-hover-scroll-matter {
    0%, 18% { transform: translateX(0%); }
    82%, 100% { transform: translateX(min(0px, calc(110px - 100%))); }
  }
  ```
- Backed by an absolute gradient overlay on action buttons to preserve icon contrast.

### C. Recents Ordering & Stability Contract
- **Reading / Selecting a Chat**: Clicking a chat in Recents **never** alters its position in the list.
- **Promotion to Top (#1)**: A chat is promoted to the top of Recents **only upon mutation**:
  1. Sending a new message (`submitQuery`).
  2. Renaming the chat (`renameChat`).
  3. Reassigning to a matter (`moveChat`).

### D. Dynamic Resizer Splitter Bar
- Located between Matters and Recent sections (`.sidebar-section-divider`).
- Draggable splitter clamped strictly between **28% (minimum 3 matters)** and **65% (maximum 6 recents)**.
- Independent custom webkit scrollbars (4px width) for both lists.

---

## 6. Central Legal Chat & Composer Workspace

### A. Welcome Screen vs. Active Conversation
- **`!submittedQuery`**: Renders legal onboarding hero, headline *"What can I help you work through?"*, and strategic legal suggestion cards.
- **`submittedQuery`**: Renders conversation thread with thinking label, strategic headings, structured analysis paragraphs, and cited source tags.

### B. AI Legal Composer
- Multi-line textarea with auto-resizing and keyboard listeners (`Enter` submits, `Shift+Enter` inserts line break).
- **Ask | Draft Mode Toggle**: Segmented pill (`.composer-mode-switch`) switching between `Ask` (chat bubble icon) and `Draft` (quill icon), tagging each created `MatterChat` with `mode: 'ask' | 'draft'`.
- **Research Mode Pill**: Toggles `researchMode` for deep legal research (`Deep Legal Research` thinking label).
- **ERP Grounding Chip**: When the active matter is synced from an ERP, displays `ERP: <caseNumber> • <nextHearingDate>` and grounds responses with live ERP metadata.
- **Native File Drag & Drop Target**:
  - Dragging any document from the File Drawer or Desktop over the composer triggers `.is-dragging` with terracotta border highlight.
  - Dropping automatically calls `attachFileToChat(fileName)` and grounds the prompt in that document.

---

## 7. Context-Aware 3-Scope File Drawer

Slides in from the right (`width: min(430px, 92vw)`). Elevated with:
```css
.drawer-scrim { z-index: 140 !important; }
.file-drawer  { z-index: 150 !important; }
```

### A. Tab 1: In this chat (`in-chat`)
- Displays documents specifically attached to the active conversation.
- **Empty State**: Minimal dashed container explaining that 0 files are attached, with quick actions:
  - `+ Upload file`: Opens native OS file picker.
  - `📂 Browse Matrix`: Jumps to Tab 3 folder matrices.
- Attached cards feature a `✕ Remove` button to detach files dynamically.

### B. Tab 2: All files (`all`)
- Displays all portfolio documents across all matters.
- Screen performance safeguard: Initial view capped at 12 items with a smooth `Load more documents` button.
- Real-time text search filtering by document name or matter.
- Quick toggle chips: `+ Attach` / `✓ In chat`.

### C. Tab 3: By Matrix (`matrix`)
- Grid cards representing each matter's document repository with folder icon, title, and count badge.
- Clicking any matrix navigates into its internal file list with breadcrumb (`← All matrices`).
- Every document card is draggable directly into the AI composer.

---

## 8. Movable Floating Tools Dock (Bottom Center & 3-Slot Right)

A relocatable pastel-tinted circular quick-tools dock (`.floating-tools-dock-container`) for instant access to legal intelligence tools.

### A. Placement Specifications

| Position | Orientation | CSS Positioning | Notes |
|---|---|---|---|
| **Bottom** (Default) | Horizontal Pill | `bottom: 18px; left: calc(50% + (var(--dock-left-offset, 56px) / 2)); transform: translateX(-50%)` | Always centered on the active page content area; adjusts dynamically when the sidebar expands, collapses, or hides. |
| **Right** | Vertical Column | `right: 18px; top: var(--dock-right-top, 50%); transform: translateY(-50%)` | Snaps strictly to 3 vertical slots: **Upper (`26%`)**, **Middle (`50%`)**, or **Bottom (`74%`)**. |

### B. Matter Circle Interaction & Ball-Morph Animation

- **Merged Matter Circle (`.floating-matter-tag`)**: Combines the active matter initials with a corner **Overview** badge (`.floating-matter-overview-badge`).
  - **Click** opens the standalone **Matter Overview** page (`matterOverviewOnly = true`, without chat history tabs).
  - **Hold & Drag** collapses all tool buttons into a pulsing circular ball (`.is-dock-ball`) that follows the cursor across the screen, displays 4 translucent pill snap targets (`.dock-pill-targets-overlay`: Bottom Center + 3 Right Slots), glides to the target slot on release, and smoothly expands back open.
- **7-Cursor Limit & Pin/Unpin (`More` Flyout)**:
  - Fixed default cursors: **Matter Overview (`AP`)**, **Documents**, **Case mapping**, and **Chronology**, plus **More (`...`)**.
  - Up to **2** optional tools (**Tabular review**, **Notes**, **Hearing prep**, **Drafts**, **Log Time to ERP**) can be pinned onto the dock (`4 + 2 + 1 = 7` max cursors); unpinned tools remain directly launchable from the `...` flyout.
- **Dimmed Disabled State (`.is-dock-disabled`)**: When no matter is selected, the dock remains visible in dimmed pastel light (`opacity: 0.48; filter: saturate(0.75)`) with all buttons non-clickable.

### C. Gutter & Drawer Stacking Contract
- Workspace padding respects the dock position (`has-dock-gutter-right`, `has-dock-gutter-bottom`).
- When the File Drawer opens (`drawerOpen === true`), `.drawer-is-open` subordinates the dock:
  ```css
  .floating-tools-dock-container.drawer-is-open {
    z-index: 30 !important;
    opacity: 0.12 !important;
    pointer-events: none !important;
    filter: blur(1px);
  }
  ```

---

## 10. Full-Page Workspaces, Right-Hand Chat Panel & ERP Connector

- **Full-Size Sidebar-Free Views**: **All Matters**, **Matter Overview**, and **Matter Documents (`Documents`)** hide the left sidebar (`width: 0`) and span the full page width. **Matter Documents** provides a `Search...`, `Ask`, `+ Upload`, `New collection`, `Recycle bin`, and **List | Grid** view toggle.
- **Right-Hand Matter Chat Side Panel (`.main-panel.has-right-chat`, `.right-chat-panel`)**:
  - Active on **Matter Overview**, **Case mapping**, **Chronology**, **Tabular review**, **Notes**, **Hearing prep**, and **Drafts** (excluded on **Documents**, **All Matters**, and **Global library**).
  - Opens automatically when a conversation is active (`submittedQuery || activeChat`), keeping the current chat intact without refreshing; stays hidden when no chat is open.
  - On **Matter Overview**, **Chronology**, and **Case mapping**, the top header displays an **Ask Anything** toggle button (replacing `Connect ERP` in the header) that hides or unhides `.right-chat-panel` in place without navigating back to the home page.
  - Clicking **History** inside `.right-chat-panel` opens `.right-chat-history-overlay` (`top: 49px; left: 0; right: 36px; bottom: 0;`) rendering the exact shared Home Sidebar (`renderChatSidebarPane(true)`) with a `36px` right-hand gap and a click-outside scrim (`.right-chat-history-scrim`) to auto-close.
- **ERP System Connector (`src/lib/erp/scraper.ts`, `src/app/api/erp/connect`, `src/app/api/erp/time-entry`)**:
  - `ErpIntegrationModal` connects to user-supplied ERP portals via server-side form scraping (with CSRF/cookie handling and explicit CAPTCHA/JS-encryption detection), syncing matters, hearing dates, and documents into LawVriksh, plus a sample MPHC ERP preview mode.
  - `ErpTimeEntryModal` pushes billable time entries from **Matter Overview** and the **Floating Tools Dock** (`Log Time to ERP`).

## 9. CSS Design Tokens, Stacking (Z-Index), & Edge Cases

### A. Strict Stacking Hierarchy (Z-Index)

```
1000  Free Dragging Dock (.is-dragging-free)
 998  Edge Snap Indicators Layer (.dock-snap-indicators-layer)
 200  Onboarding Tour Modal Overlay (.tour-overlay)
 150  Right-Hand File Drawer (.file-drawer)
 140  File Drawer Backdrop Scrim (.drawer-scrim)
 120  Dock Position Switcher Flyout (.dock-pos-flyout)
 100  Dock Tools Flyout (.floating-dock-flyout)
  99  Resting Floating Tools Dock (.floating-tools-dock-container)
  50  Header Floating Context Menu (.header-chat-dropdown)
  45  Global Utility Rail & App Header (.utility-rail, .app-header)
  40  Left Navigation Sidebar (.sidebar)
  30  Subordinated Dock while Drawer Open (.drawer-is-open)
```

### B. Palette Tokens
- **Background Root**: `#fbf8f2` (Warm Ivory)
- **Cards & Panes**: `#ffffff` / `#fffefa`
- **Primary Borders**: `#e4dfd5` / `#ddd7cd`
- **Text Headings**: `#1a1917` (Deep Charcoal Serif / DM Serif Display)
- **Text Body**: `#38332b` / `#4a4439` (System UI / DM Sans)
- **Brand Terracotta Accent**: `#a64927` (Used for active matter icons, badges, primary buttons)
- **Subtle Badges**: `#f0ece2` (Muted Neutral)
