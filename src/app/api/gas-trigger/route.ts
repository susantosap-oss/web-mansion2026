import { NextResponse } from 'next/server'
import { clearCache } from '@/lib/gasCache'
import { revalidatePath, revalidateTag } from 'next/cache'

export const dynamic = 'force-dynamic'

const GAS_URL    = process.env.NEXT_PUBLIC_GAS_API_URL || ''
const GAS_SECRET = process.env.GAS_API_SECRET         || ''

const ALL_TAGS  = ['gas:getListings','gas:getListingAgents','gas:getProjects','gas:getAgents','gas:getNews','gas:getAssets']
const ALL_PATHS = ['/', '/listings', '/projects', '/agents', '/news', '/asset-bank']

function flushCache() {
  clearCache()
  ALL_TAGS.forEach(t  => revalidateTag(t))
  ALL_PATHS.forEach(p => revalidatePath(p, 'layout'))
}

// POST /api/gas-trigger — { secret, action: 'status' | 'revalidate' | 'reinit' }
export async function POST(req: Request) {
  let body: { secret?: string; action?: string }
  try { body = await req.json() } catch { body = {} }

  const { secret, action = 'status' } = body

  if (!secret || secret !== GAS_SECRET) {
    return NextResponse.json({ success: false, error: 'Token salah' }, { status: 401 })
  }

  // === STATUS ===
  if (action === 'status') {
    if (!GAS_URL) return NextResponse.json({ success: false, error: 'GAS URL belum dikonfigurasi' })
    try {
      const res = await fetch(`${GAS_URL}?secret=${GAS_SECRET}&action=getTriggerStatus`, { cache: 'no-store' })
      const txt = await res.text()
      if (txt.trimStart().startsWith('<')) {
        return NextResponse.json({ success: false, error: 'GAS mengembalikan HTML — periksa deployment settings GAS (Execute as: Me, Who has access: Anyone)' })
      }
      return NextResponse.json(JSON.parse(txt))
    } catch (e) {
      return NextResponse.json({ success: false, error: String(e) })
    }
  }

  // === REVALIDATE ===
  if (action === 'revalidate') {
    flushCache()
    return NextResponse.json({ success: true, action: 'revalidate', timestamp: new Date().toISOString() })
  }

  // === REINIT ===
  if (action === 'reinit') {
    let gasResult: Record<string, unknown> = {}
    if (!GAS_URL) {
      gasResult = { success: false, error: 'GAS URL belum dikonfigurasi' }
    } else {
      try {
        const gasRes = await fetch(`${GAS_URL}?secret=${GAS_SECRET}&action=reinitTriggers`, { cache: 'no-store' })
        const txt = await gasRes.text()
        gasResult = txt.trimStart().startsWith('<')
          ? { success: false, error: 'GAS mengembalikan HTML — periksa deployment settings GAS' }
          : JSON.parse(txt)
      } catch (e) {
        gasResult = { success: false, error: String(e) }
      }
    }
    flushCache()
    return NextResponse.json({ success: true, action: 'reinit', gas: gasResult, timestamp: new Date().toISOString() })
  }

  return NextResponse.json({ error: 'Action tidak dikenal' }, { status: 400 })
}
