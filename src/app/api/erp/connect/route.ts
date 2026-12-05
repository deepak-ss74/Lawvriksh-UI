import { spawn } from 'node:child_process'
import path from 'node:path'
import { NextResponse } from 'next/server'
import { scrapeErpPortal } from '@/lib/erp/scraper'
import type { ErpConnectResponse, ErpRoleScope, ErpSyncOptions } from '@/lib/erp/types'

const PYTHON_BIN =
  process.env.ERP_PYTHON_BIN ||
  '/Users/deepakkumar/Documents/lawvriksh/lv-ai-service/venv/bin/python'

function runMphcBridge(payload: {
  erpUrl: string
  userId: string
  password: string
  syncOptions: ErpSyncOptions
  roleScope: ErpRoleScope
  maxCases?: number
}): Promise<ErpConnectResponse> {
  return new Promise((resolve) => {
    const scriptPath = path.join(process.cwd(), 'scripts', 'erp_bridge.py')
    const child = spawn(PYTHON_BIN, [scriptPath], {
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
    })

    let stdout = ''
    let stderr = ''
    const timer = setTimeout(() => {
      child.kill('SIGKILL')
      resolve({
        ok: false,
        mode: 'error',
        code: 'UNREACHABLE',
        message: 'MPHC ERP sync timed out.',
        erpUrl: payload.erpUrl,
      })
    }, 180_000)

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    child.on('error', () => {
      clearTimeout(timer)
      resolve({
        ok: false,
        mode: 'error',
        code: 'UNREACHABLE',
        message: 'Could not launch Python ERP bridge.',
        erpUrl: payload.erpUrl,
      })
    })
    child.on('close', () => {
      clearTimeout(timer)
      try {
        const parsed = JSON.parse(stdout.trim()) as ErpConnectResponse
        resolve(parsed)
      } catch {
        resolve({
          ok: false,
          mode: 'error',
          code: 'UNREACHABLE',
          message: stderr.trim()
            ? `ERP bridge failed: ${stderr.trim().slice(0, 180)}`
            : 'Invalid response from ERP bridge.',
          erpUrl: payload.erpUrl,
        })
      }
    })

    child.stdin.write(JSON.stringify(payload))
    child.stdin.end()
  })
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      erpUrl?: string
      userId?: string
      password?: string
      syncOptions?: Partial<ErpSyncOptions>
      roleScope?: ErpRoleScope
      maxCases?: number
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

    const isMphc = /mphc\.gov\.in/i.test(erpUrl)
    const result = isMphc
      ? await runMphcBridge({
          erpUrl,
          userId,
          password,
          syncOptions,
          roleScope,
          maxCases: typeof body.maxCases === 'number' ? body.maxCases : 0,
        })
      : await scrapeErpPortal({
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
