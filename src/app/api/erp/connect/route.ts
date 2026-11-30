import { NextResponse } from 'next/server'
import { scrapeErpPortal } from '@/lib/erp/scraper'
import type { ErpRoleScope, ErpSyncOptions } from '@/lib/erp/types'

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      erpUrl?: string
      userId?: string
      password?: string
      syncOptions?: Partial<ErpSyncOptions>
      roleScope?: ErpRoleScope
    }

    const erpUrl = typeof body.erpUrl === 'string' ? body.erpUrl.trim() : ''
    const userId = typeof body.userId === 'string' ? body.userId.trim() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    const syncOptions: ErpSyncOptions = {
      syncMatters: body.syncOptions?.syncMatters ?? true,
      syncDocuments: body.syncOptions?.syncDocuments ?? true,
      syncHearings: body.syncOptions?.syncHearings ?? true,
      enableTimeEntry: body.syncOptions?.enableTimeEntry ?? true,
    }

    const roleScope: ErpRoleScope =
      body.roleScope === 'associate' ? 'associate' : 'firm-admin'

    const result = await scrapeErpPortal({
      erpUrl,
      userId,
      password,
      syncOptions,
      roleScope,
    })

    return NextResponse.json(result, { status: result.ok ? 200 : 422 })
  } catch {
    return NextResponse.json(
      {
        ok: false,
        mode: 'error',
        code: 'INVALID_INPUT',
        message: 'Invalid JSON request payload.',
        erpUrl: '',
      },
      { status: 400 },
    )
  }
}
