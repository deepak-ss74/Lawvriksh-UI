import { spawn } from 'node:child_process'
import path from 'node:path'
import { NextResponse } from 'next/server'

const PYTHON_BIN =
  process.env.ERP_PYTHON_BIN ||
  '/Users/deepakkumar/Documents/lawvriksh/lv-ai-service/venv/bin/python'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const scriptPath = path.join(process.cwd(), 'scripts', 'erp_office_report.py')

    const result = await new Promise<Record<string, unknown>>((resolve) => {
      const child = spawn(PYTHON_BIN, [scriptPath], {
        cwd: process.cwd(),
        stdio: ['pipe', 'pipe', 'pipe'],
      })
      let stdout = ''
      let stderr = ''
      const timer = setTimeout(() => {
        child.kill('SIGKILL')
        resolve({ ok: false, message: 'Office Report request timed out.' })
      }, 60_000)

      child.stdout.on('data', (c) => {
        stdout += c.toString()
      })
      child.stderr.on('data', (c) => {
        stderr += c.toString()
      })
      child.on('error', () => {
        clearTimeout(timer)
        resolve({ ok: false, message: 'Could not launch Office Report bridge.' })
      })
      child.on('close', () => {
        clearTimeout(timer)
        try {
          resolve(JSON.parse(stdout.trim()) as Record<string, unknown>)
        } catch {
          resolve({
            ok: false,
            message: stderr.trim() || 'Invalid response from Office Report bridge.',
          })
        }
      })

      child.stdin.write(JSON.stringify(body))
      child.stdin.end()
    })

    return NextResponse.json(result, { status: result.ok ? 200 : 422 })
  } catch {
    return NextResponse.json({ ok: false, message: 'Invalid JSON payload.' }, { status: 400 })
  }
}
