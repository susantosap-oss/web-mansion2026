'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'

function CityFilterInner({ cities, currentCity }: { cities: string[]; currentCity: string }) {
  const router = useRouter()
  const params = useSearchParams()

  function handleChange(city: string) {
    const p = new URLSearchParams(params.toString())
    if (city) p.set('city', city)
    else p.delete('city')
    const q = p.toString()
    router.push(q ? `/listings?${q}` : '/listings')
  }

  return (
    <div className="flex items-center gap-2">
      <span className="text-sm font-semibold text-gray-500 whitespace-nowrap">Kota</span>
      <select
        value={currentCity}
        onChange={e => handleChange(e.target.value)}
        className="px-4 py-2 rounded-full text-sm font-semibold border border-gray-200 text-gray-700 bg-white hover:border-primary-300 focus:outline-none focus:ring-1 focus:ring-primary-400 focus:border-primary-400 cursor-pointer appearance-none pr-8"
        style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%236b7280' d='M6 8L1 3h10z'/%3E%3C/svg%3E")`, backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}
      >
        <option value="">Semua Kota</option>
        {cities.map(c => (
          <option key={c} value={c}>{c}</option>
        ))}
      </select>
    </div>
  )
}

export default function CityFilter({ cities, currentCity }: { cities: string[]; currentCity: string }) {
  return (
    <Suspense fallback={
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-gray-500">Kota</span>
        <div className="px-4 py-2 rounded-full text-sm border border-gray-200 bg-white text-gray-400">Semua Kota</div>
      </div>
    }>
      <CityFilterInner cities={cities} currentCity={currentCity} />
    </Suspense>
  )
}
