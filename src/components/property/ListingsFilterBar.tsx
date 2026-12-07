'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

const PROPERTY_TYPES = ['Rumah', 'Apartemen', 'Ruko', 'Kavling', 'Gudang']
const HARGA_RANGES = [
  { value: '',      label: 'Semua Harga' },
  { value: 'below', label: '< 1 Milyar' },
  { value: 'above', label: '> 1 Milyar' },
]

const SELECT_CLS = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400'
const LABEL_CLS  = 'block text-xs text-gray-500 font-medium mb-1'

function ListingsFilterBarInner({ cities, current }: {
  cities: string[]
  current: { type?: string; propertyType?: string; city?: string; priceRange?: string }
}) {
  const router = useRouter()
  const params = useSearchParams()

  function update(key: string, value: string) {
    const p = new URLSearchParams(params.toString())
    if (value) p.set(key, value)
    else p.delete(key)
    const q = p.toString()
    router.push(q ? `/listings?${q}` : '/listings')
  }

  const hasFilter = current.type || current.propertyType || current.city || current.priceRange

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6">
      <div className="flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[130px]">
          <label className={LABEL_CLS}>Tipe</label>
          <select value={current.type || ''} onChange={e => update('type', e.target.value)} className={SELECT_CLS}>
            <option value="">Semua</option>
            <option value="Sale">Dijual</option>
            <option value="Rent">Disewa</option>
          </select>
        </div>

        <div className="flex-1 min-w-[130px]">
          <label className={LABEL_CLS}>Tipe Properti</label>
          <select value={current.propertyType || ''} onChange={e => update('propertyType', e.target.value)} className={SELECT_CLS}>
            <option value="">Semua Tipe</option>
            {PROPERTY_TYPES.map(pt => <option key={pt} value={pt}>{pt}</option>)}
          </select>
        </div>

        <div className="flex-1 min-w-[130px]">
          <label className={LABEL_CLS}>Kota</label>
          <select value={current.city || ''} onChange={e => update('city', e.target.value)} className={SELECT_CLS}>
            <option value="">Semua Kota</option>
            {cities.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="flex-1 min-w-[130px]">
          <label className={LABEL_CLS}>Harga</label>
          <select value={current.priceRange || ''} onChange={e => update('priceRange', e.target.value)} className={SELECT_CLS}>
            {HARGA_RANGES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
          </select>
        </div>

        {hasFilter && (
          <button onClick={() => router.push('/listings')}
            className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap self-end">
            ✕ Reset
          </button>
        )}
      </div>
    </div>
  )
}

export default function ListingsFilterBar({ cities, current }: {
  cities: string[]
  current: { type?: string; propertyType?: string; city?: string; priceRange?: string }
}) {
  return (
    <Suspense fallback={<div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6 h-[72px]" />}>
      <ListingsFilterBarInner cities={cities} current={current} />
    </Suspense>
  )
}
