'use client'
import { useState, useEffect, useCallback } from 'react'

const STORAGE_KEY = 'gas_trigger_token'

interface StatusData {
  success: boolean
  count?: number
  healthy?: boolean
  triggers?: { handler: string; source: string }[]
  error?: string
}

type ActionResult = { type: 'ok' | 'warn' | 'err'; text: string; gasEditorLink?: boolean }

function StatusBadge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold ${
      ok ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
    }`}>
      <span className={`w-2 h-2 rounded-full flex-shrink-0 ${ok ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}/>
      {label}
    </span>
  )
}

export default function GasControlMobilePage() {
  const [token,     setToken]     = useState('')
  const [saved,     setSaved]     = useState(false)
  const [status,    setStatus]    = useState<StatusData | null>(null)
  const [loading,   setLoading]   = useState(false)
  const [result,    setResult]    = useState<ActionResult | null>(null)
  const [lastCheck, setLastCheck] = useState<string | null>(null)

  useEffect(() => {
    // Unregister SW agar Chrome tampilkan "Add to Home Screen" (SW scope "/" menutupi halaman ini)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()))
    }
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) { setToken(stored); setSaved(true) }
  }, [])

  function saveToken() {
    if (!token.trim()) return
    localStorage.setItem(STORAGE_KEY, token.trim())
    setSaved(true)
  }

  function clearToken() {
    localStorage.removeItem(STORAGE_KEY)
    setToken('')
    setSaved(false)
    setStatus(null)
    setResult(null)
  }

  async function call(action: 'status' | 'revalidate' | 'reinit') {
    setLoading(true)
    if (action !== 'status') setResult(null)
    try {
      const res  = await fetch('/api/gas-trigger', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify({ secret: token, action }),
      })
      const data = await res.json()

      if (action === 'status') {
        setStatus(data)
        setLastCheck(new Date().toLocaleTimeString('id-ID'))
      } else if (action === 'revalidate') {
        setResult({
          type: data.success ? 'ok' : 'err',
          text: data.success
            ? `Cache berhasil di-flush — ${new Date().toLocaleTimeString('id-ID')}`
            : (data.error || 'Gagal revalidate'),
        })
        if (data.success) await call('status')
      } else if (action === 'reinit') {
        const gasOk          = data.gas?.success === true
        const needsManualFix = data.gas?.needsManualFix === true
        const revalidated    = data.gas?.revalidated === true

        if (!gasOk) {
          setResult({ type: 'err', text: `GAS error: ${data.gas?.error || 'Reinit gagal'}` })
        } else if (needsManualFix) {
          setResult({
            type: 'warn',
            text: revalidated
              ? 'Data web sudah di-sync ✓ — tapi triggers tidak aktif, perubahan sheet tidak akan auto-update. Jalankan createAllTriggers dari GAS editor.'
              : 'Triggers tidak aktif — jalankan createAllTriggers dari GAS editor.',
            gasEditorLink: true,
          })
        } else {
          setResult({
            type: 'ok',
            text: `Triggers aktif & web sudah di-sync — ${new Date().toLocaleTimeString('id-ID')}`,
          })
        }
        if (data.success) await call('status')
      }

      if (!res.ok && action !== 'status') {
        setResult({ type: 'err', text: data.error || `HTTP ${res.status}` })
      }
    } catch (e) {
      if (action === 'status') setStatus({ success: false, error: String(e) })
      else setResult({ type: 'err', text: String(e) })
    } finally {
      setLoading(false)
    }
  }

  const checkStatus = useCallback(() => call('status'), [token]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (saved && token) checkStatus()
  }, [saved]) // eslint-disable-line react-hooks/exhaustive-deps

  const isHealthy    = status?.success && status.healthy
  const triggerCount = status?.count ?? 0

  return (
    <div className="fixed inset-0 z-50 bg-gray-50 overflow-y-auto flex flex-col items-center px-4 py-8 font-sans">
      <div className="w-full max-w-sm space-y-5">

        {/* Header */}
        <div className="text-center space-y-1 pt-4">
          <div className="text-3xl">⚡</div>
          <h1 className="text-xl font-bold text-gray-900">GAS Control</h1>
          <p className="text-sm text-gray-500">Mansion Realty — trigger dari HP</p>
        </div>

        {/* Token Setup */}
        {!saved ? (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
            <p className="text-sm font-semibold text-gray-700">Masukkan Token GAS</p>
            <p className="text-xs text-gray-400">Token sama dengan <code className="bg-gray-100 px-1 rounded">GAS_API_SECRET</code> di env vars.</p>
            <input
              type="password"
              value={token}
              onChange={e => setToken(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && saveToken()}
              placeholder="Paste token di sini..."
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              onClick={saveToken}
              disabled={!token.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-semibold py-3 rounded-xl text-sm transition-colors"
            >
              Simpan & Lanjut
            </button>
          </div>
        ) : (
          <>
            {/* Status Card */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-gray-700">Status GAS Triggers</span>
                <button
                  onClick={checkStatus}
                  disabled={loading}
                  className="text-xs text-blue-600 font-semibold disabled:opacity-40"
                >
                  {loading ? 'Memuat...' : `↻${lastCheck ? ` ${lastCheck}` : ' Cek'}`}
                </button>
              </div>

              {status === null ? (
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <span className="w-4 h-4 border-2 border-gray-200 border-t-gray-400 rounded-full animate-spin"/>
                  Memeriksa...
                </div>
              ) : !status.success ? (
                <div className="space-y-1">
                  <StatusBadge ok={false} label="GAS tidak bisa diakses"/>
                  <p className="text-xs text-gray-400 mt-1 leading-relaxed">{status.error}</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge ok={!!isHealthy} label={isHealthy ? 'Triggers aktif' : 'Triggers bermasalah'}/>
                    <StatusBadge ok={triggerCount >= 1} label={`${triggerCount} trigger`}/>
                  </div>
                  {status.triggers && status.triggers.length > 0 && (
                    <div className="space-y-1 mt-1">
                      {status.triggers.map((t, i) => (
                        <div key={i} className="flex items-center gap-2 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-400 flex-shrink-0"/>
                          <span className="font-mono font-semibold text-gray-700">{t.handler}</span>
                          <span className="text-gray-400">· {t.source}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {status.triggers?.length === 0 && (
                    <p className="text-xs text-red-500">Tidak ada trigger aktif — data tidak akan auto-update.</p>
                  )}
                </div>
              )}
            </div>

            {/* Action: Revalidate */}
            <button
              onClick={() => call('revalidate')}
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 text-white font-bold py-5 rounded-2xl text-base shadow-sm transition-colors flex items-center justify-center gap-3"
            >
              {loading ? (
                <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Memproses...</>
              ) : (
                <><span className="text-xl">🔄</span> Revalidate Data</>
              )}
            </button>

            {/* Action: Re-init */}
            <button
              onClick={() => call('reinit')}
              disabled={loading}
              className="w-full bg-orange-500 hover:bg-orange-600 active:bg-orange-700 disabled:opacity-50 text-white font-bold py-5 rounded-2xl text-base shadow-sm transition-colors flex items-center justify-center gap-3"
            >
              {loading ? (
                <><span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Memproses...</>
              ) : (
                <><span className="text-xl">⚙️</span> Re-init GAS Triggers</>
              )}
            </button>

            {/* Result */}
            {result && (
              <div className={`rounded-2xl px-4 py-4 text-sm font-medium leading-relaxed space-y-2 ${
                result.type === 'ok'   ? 'bg-green-50 text-green-700 border border-green-200'
                : result.type === 'warn' ? 'bg-amber-50 text-amber-800 border border-amber-200'
                : 'bg-red-50 text-red-700 border border-red-200'
              }`}>
                <p>
                  <span className="text-base mr-1">
                    {result.type === 'ok' ? '✅' : result.type === 'warn' ? '⚠️' : '❌'}
                  </span>
                  {result.text}
                </p>
                {result.gasEditorLink && (
                  <a
                    href="https://script.google.com/home/projects/141ijh2ccqTFaTmSJUjcg6UhFkz0duDOQcDCqiD2uA9AfE9rHbxEyi3TJ/edit"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 mt-1 px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold rounded-xl text-xs transition-colors"
                  >
                    🔗 Buka GAS Editor → Run → createAllTriggers
                  </a>
                )}
              </div>
            )}

            {/* Info */}
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs text-amber-700 space-y-1.5">
              <p className="font-semibold text-amber-800 text-sm">Kapan pakai?</p>
              <p>• <strong>Revalidate</strong> — data SSoT sudah diubah tapi belum muncul di web</p>
              <p>• <strong>Re-init Triggers</strong> — trigger GAS expired, perubahan spreadsheet tidak auto-sync</p>
            </div>

            {/* Shortcut Guide */}
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-xs text-blue-700 space-y-1.5">
              <p className="font-semibold text-blue-800 text-sm">Simpan ke Home Screen</p>
              <p>• <strong>Android Chrome:</strong> menu ⋮ → <em>Add to Home screen</em></p>
              <p>• <strong>iOS Safari:</strong> tombol Share ⬆️ → <em>Add to Home Screen</em></p>
              <p className="text-blue-500 pt-0.5">Shortcut langsung buka halaman ini — tanpa login ke dashboard.</p>
            </div>

            {/* Ganti Token */}
            <button
              onClick={clearToken}
              className="w-full text-xs text-gray-400 py-2 hover:text-gray-600 transition-colors"
            >
              Ganti token
            </button>
          </>
        )}
      </div>
    </div>
  )
}
