import type {
  ErpCaseRecord,
  ErpCaseUpdate,
  ErpCauseListItem,
  ErpConnectResponse,
  ErpMatterMetadata,
  ErpRoleScope,
  ErpSyncOptions,
  ErpSyncedDocument,
} from './types'

const BLOCKED_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',
  'metadata.google.internal',
])

function isSafeHttpUrl(rawUrl: string): { valid: boolean; parsed?: URL; reason?: string } {
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, reason: 'Only HTTP/HTTPS ERP URLs are supported.' }
    }
    const host = parsed.hostname.toLowerCase()
    if (
      BLOCKED_HOSTS.has(host) ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return { valid: false, reason: 'Private or internal network addresses are not permitted.' }
    }
    return { valid: true, parsed }
  } catch {
    return { valid: false, reason: 'Please enter a valid ERP URL (e.g. https://erp.mphc.gov.in/login).' }
  }
}

function mergeCookies(existing: Map<string, string>, setCookieHeaders: string[]) {
  for (const header of setCookieHeaders) {
    const firstPart = header.split(';')[0]
    const eqIdx = firstPart.indexOf('=')
    if (eqIdx > 0) {
      const name = firstPart.slice(0, eqIdx).trim()
      const val = firstPart.slice(eqIdx + 1).trim()
      existing.set(name, val)
    }
  }
}

function formatCookieHeader(cookies: Map<string, string>): string {
  return Array.from(cookies.entries())
    .map(([k, v]) => `${k}=${v}`)
    .join('; ')
}

function getSetCookies(headers: Headers): string[] {
  const anyHeaders = headers as Headers & { getSetCookie?: () => string[] }
  if (typeof anyHeaders.getSetCookie === 'function') {
    return anyHeaders.getSetCookie()
  }
  const single = headers.get('set-cookie')
  return single ? [single] : []
}

function extractHiddenInputs(html: string): Record<string, string> {
  const hidden: Record<string, string> = {}
  const inputRegex = /<input\b[^>]*type=["']hidden["'][^>]*>/gi
  let match: RegExpExecArray | null
  while ((match = inputRegex.exec(html)) !== null) {
    const tag = match[0]
    const nameMatch = tag.match(/\bname=["']([^"']+)["']/i)
    const valueMatch = tag.match(/\bvalue=["']([^"']*)["']/i)
    if (nameMatch?.[1]) {
      hidden[nameMatch[1]] = valueMatch?.[1] ?? ''
    }
  }
  const metaCsrf = html.match(/<meta\b[^>]*name=["']csrf-token["'][^>]*content=["']([^"']+)["']/i)
  if (metaCsrf?.[1] && !hidden._token) {
    hidden._token = metaCsrf[1]
  }
  return hidden
}

function detectFormFields(html: string): {
  action: string | null
  userField: string
  passField: string
  hasCaptcha: boolean
  hasJsPasswordEncryption: boolean
} {
  const formMatch = html.match(/<form\b[^>]*action=["']([^"']*)["'][^>]*>/i)
  const action = formMatch?.[1] ?? null

  const lower = html.toLowerCase()
  const hasCaptcha =
    lower.includes('g-recaptcha') ||
    lower.includes('hcaptcha') ||
    lower.includes('cf-turnstile') ||
    lower.includes('captcha')

  const hasJsPasswordEncryption =
    /encrypted\.tostring\(\)|cryptojs\.aes|jsencrypt|encryptpassword/i.test(html)

  let userField = 'email'
  const userCandidates = ['email', 'userid', 'user_id', 'username', 'user', 'login', 'uid']
  for (const candidate of userCandidates) {
    const re = new RegExp(`<input\\b[^>]*name=["'](${candidate})["']`, 'i')
    const found = html.match(re)
    if (found?.[1]) {
      userField = found[1]
      break
    }
  }

  let passField = 'password'
  const passMatch = html.match(/<input\b[^>]*type=["']password["'][^>]*name=["']([^"']+)["']/i)
  if (passMatch?.[1]) {
    passField = passMatch[1]
  }

  return { action, userField, passField, hasCaptcha, hasJsPasswordEncryption }
}

function stripTags(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

function scrapeTablesAndLinks(
  html: string,
  baseUrl: string,
  syncOptions: ErpSyncOptions,
  roleScope: ErpRoleScope,
): { matters: ErpMatterMetadata[]; documents: ErpSyncedDocument[] } {
  const nowIso = new Date().toISOString()
  const matters: ErpMatterMetadata[] = []
  const documents: ErpSyncedDocument[] = []

  if (syncOptions.syncMatters) {
    const rowRegex = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi
    let rowMatch: RegExpExecArray | null
    while ((rowMatch = rowRegex.exec(html)) !== null && matters.length < 15) {
      const cells: string[] = []
      const cellRegex = /<td\b[^>]*>([\s\S]*?)<\/td>/gi
      let cellMatch: RegExpExecArray | null
      while ((cellMatch = cellRegex.exec(rowMatch[1])) !== null) {
        const text = stripTags(cellMatch[1])
        if (text) cells.push(text)
      }
      if (cells.length >= 2) {
        const caseNumber = cells[0].slice(0, 48)
        const matterName = cells[1].slice(0, 96)
        const stage = cells[2]?.slice(0, 48) || 'Active in ERP'
        const nextHearingDate = syncOptions.syncHearings
          ? cells.find((c) => /\d{2}[-/]\d{2}[-/]\d{2,4}|\d{4}-\d{2}-\d{2}/.test(c)) || 'Pending schedule'
          : 'Not synced'

        matters.push({
          caseNumber,
          matterName,
          court: cells[3]?.slice(0, 64) || new URL(baseUrl).hostname,
          nextHearingDate,
          stage,
          assignedRole: roleScope === 'firm-admin' ? 'Firm Admin' : 'Assigned Counsel',
          sourceUrl: baseUrl,
          lastSyncedAt: nowIso,
        })
      }
    }
  }

  if (syncOptions.syncDocuments) {
    const linkRegex = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi
    let linkMatch: RegExpExecArray | null
    while ((linkMatch = linkRegex.exec(html)) !== null && documents.length < 20) {
      const href = linkMatch[1]
      const label = stripTags(linkMatch[2])
      if (
        /\.(pdf|docx?|xlsx?|csv)(\?|$)/i.test(href) ||
        /order|petition|judgment|notice|download|document/i.test(label)
      ) {
        let resolved = href
        try {
          resolved = new URL(href, baseUrl).toString()
        } catch {
          // keep original href
        }
        const targetMatter = matters[0]?.matterName || 'ERP Synced Matters'
        documents.push({
          name: (label || href.split('/').pop() || 'ERP Document').slice(0, 96),
          matter: targetMatter,
          category: undefined as never,
          detail: `Synced from ${new URL(baseUrl).hostname}`,
          tone: 'accent',
          sourceUrl: resolved,
        } as ErpSyncedDocument)
      }
    }
  }

  return { matters, documents }
}

export async function scrapeErpPortal(params: {
  erpUrl: string
  userId: string
  password: string
  syncOptions: ErpSyncOptions
  roleScope: ErpRoleScope
}): Promise<ErpConnectResponse> {
  const { erpUrl, userId, password, syncOptions, roleScope } = params
  const urlCheck = isSafeHttpUrl(erpUrl)
  if (!urlCheck.valid || !urlCheck.parsed) {
    return {
      ok: false,
      mode: 'error',
      code: 'INVALID_INPUT',
      message: urlCheck.reason || 'Invalid ERP URL.',
      erpUrl,
    }
  }

  if (!userId.trim() || !password) {
    return {
      ok: false,
      mode: 'error',
      code: 'INVALID_INPUT',
      message: 'User ID and Password are required to connect.',
      erpUrl,
    }
  }

  const cookies = new Map<string, string>()
  const headers = {
    'User-Agent': 'LawVriksh-ERP-Connector/1.0',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  }

  let loginPageHtml = ''
  let loginPageUrl = urlCheck.parsed.toString()

  try {
    const initialRes = await fetch(loginPageUrl, {
      method: 'GET',
      headers,
      redirect: 'follow',
      signal: AbortSignal.timeout(12000),
    })
    mergeCookies(cookies, getSetCookies(initialRes.headers))
    loginPageUrl = initialRes.url || loginPageUrl
    loginPageHtml = await initialRes.text()

    // If root page links to /login, follow it automatically
    if (!/<input\b[^>]*type=["']password["']/i.test(loginPageHtml)) {
      const loginLink = loginPageHtml.match(/<a\b[^>]*href=["']([^"']*login[^"']*)["']/i)
      if (loginLink?.[1]) {
        const resolvedLogin = new URL(loginLink[1], loginPageUrl).toString()
        const loginRes = await fetch(resolvedLogin, {
          method: 'GET',
          headers: { ...headers, Cookie: formatCookieHeader(cookies) },
          redirect: 'follow',
          signal: AbortSignal.timeout(12000),
        })
        mergeCookies(cookies, getSetCookies(loginRes.headers))
        loginPageUrl = loginRes.url || resolvedLogin
        loginPageHtml = await loginRes.text()
      }
    }
  } catch (err) {
    return {
      ok: false,
      mode: 'error',
      code: 'UNREACHABLE',
      message: `Could not reach ${urlCheck.parsed.hostname}: ${err instanceof Error ? err.message : 'Network error'}`,
      erpUrl,
    }
  }

  const formMeta = detectFormFields(loginPageHtml)

  if (formMeta.hasCaptcha) {
    return {
      ok: false,
      mode: 'error',
      code: 'CAPTCHA_REQUIRED',
      message:
        'This ERP login page requires a CAPTCHA or human verification challenge. LawVriksh does not bypass CAPTCHAs—please use an API/SSO token or sample preview.',
      erpUrl: loginPageUrl,
    }
  }

  if (formMeta.hasJsPasswordEncryption) {
    return {
      ok: false,
      mode: 'error',
      code: 'JS_ENCRYPTION_REQUIRED',
      message:
        'This ERP portal encrypts passwords via browser-side JavaScript before submission (e.g., CryptoJS/AES). Direct HTTP form scraping cannot complete login without a browser session or official API token.',
      erpUrl: loginPageUrl,
    }
  }

  const hiddenInputs = extractHiddenInputs(loginPageHtml)
  const formBody = new URLSearchParams({
    ...hiddenInputs,
    [formMeta.userField]: userId.trim(),
    [formMeta.passField]: password,
  })

  const postTarget = formMeta.action
    ? new URL(formMeta.action, loginPageUrl).toString()
    : loginPageUrl

  try {
    const authRes = await fetch(postTarget, {
      method: 'POST',
      headers: {
        ...headers,
        'Content-Type': 'application/x-www-form-urlencoded',
        Origin: new URL(loginPageUrl).origin,
        Referer: loginPageUrl,
        Cookie: formatCookieHeader(cookies),
      },
      body: formBody.toString(),
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    })

    mergeCookies(cookies, getSetCookies(authRes.headers))
    const finalHtml = await authRes.text()
    const stillOnPasswordPage = /<input\b[^>]*type=["']password["']/i.test(finalHtml)
    const hasAuthError =
      /invalid credentials|incorrect password|these credentials do not match|login failed|unauthorized/i.test(
        finalHtml,
      )

    if (!authRes.ok || (stillOnPasswordPage && hasAuthError) || stillOnPasswordPage) {
      return {
        ok: false,
        mode: 'error',
        code: 'AUTH_FAILED',
        message:
          'ERP authentication did not succeed. Verify your User ID and Password, or check if the ERP requires 2FA/browser-only login.',
        erpUrl: authRes.url || postTarget,
      }
    }

    const { matters, documents } = scrapeTablesAndLinks(
      finalHtml,
      authRes.url || postTarget,
      syncOptions,
      roleScope,
    )

    const causeList: ErpCauseListItem[] = matters.map((m, idx) => ({
      id: `cl-${idx}-${m.caseNumber}`,
      serialNo: String(idx + 1),
      caseNumber: m.caseNumber,
      caseTitle: m.matterName,
      court: m.court,
      bench: m.bench || m.court,
      hearingDate: m.nextHearingDate,
      stage: m.stage,
      orderPdfName: documents[idx]?.name,
      hasNewOrder: Boolean(documents[idx]),
    }))

    const myCases: ErpCaseRecord[] = matters.map((m) => ({
      id: `case-${m.caseNumber}`,
      caseNumber: m.caseNumber,
      matterName: m.matterName,
      court: m.court,
      bench: m.bench || m.court,
      nextHearingDate: m.nextHearingDate,
      stage: m.stage,
      opposingParty: m.opposingParty,
      assignedRole: m.assignedRole,
      sourceUrl: m.sourceUrl,
      lastSyncedAt: m.lastSyncedAt,
      documents: documents.filter((d) => d.matter === m.matterName),
    }))

    const caseUpdates: ErpCaseUpdate[] = matters.slice(0, 8).map((m, idx) => ({
      id: `upd-${idx}-${m.caseNumber}`,
      caseNumber: m.caseNumber,
      matterName: m.matterName,
      bench: m.bench || m.court,
      updateType: documents[idx] ? 'order' : 'hearing',
      title: documents[idx]
        ? `New order/document synced: ${documents[idx].name}`
        : `Stage updated: ${m.stage}`,
      detail: `Next hearing: ${m.nextHearingDate} • ${m.court}`,
      timestamp: new Date().toLocaleTimeString(),
      pdfName: documents[idx]?.name,
    }))

    return {
      ok: true,
      mode: 'live',
      message: `Connected and scraped ${matters.length} cases and ${documents.length} documents from ${new URL(postTarget).hostname}.`,
      erpUrl: authRes.url || postTarget,
      userId: userId.trim(),
      syncedAt: new Date().toISOString(),
      matters,
      documents,
      causeList,
      myCases,
      caseUpdates,
      stats: {
        mattersCount: matters.length,
        documentsCount: documents.length,
        hearingsCount: matters.filter((m) => m.nextHearingDate !== 'Not synced').length,
      },
    }
  } catch (err) {
    return {
      ok: false,
      mode: 'error',
      code: 'UNREACHABLE',
      message: `ERP login request failed: ${err instanceof Error ? err.message : 'Connection error'}`,
      erpUrl: postTarget,
    }
  }
}
