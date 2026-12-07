'use client'
import { useState, useMemo } from 'react'
import { Project } from '@/types'
import { ProjectCard } from '@/components/property/PropertyCard'
import Pagination from '@/components/ui/Pagination'

const PER_PAGE = 15
type PriceRange = 'semua' | 'below' | 'above'

const HARGA_RANGES: { value: PriceRange; label: string }[] = [
  { value: 'semua', label: 'Semua Harga' },
  { value: 'below', label: '< 1 Milyar' },
  { value: 'above', label: '> 1 Milyar' },
]

const SELECT_CLS = 'w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-primary-300 focus:border-primary-400'
const LABEL_CLS  = 'block text-xs text-gray-500 font-medium mb-1'

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  const [activeCity,       setActiveCity]       = useState('')
  const [activePriceRange, setActivePriceRange] = useState<PriceRange>('semua')
  const [page, setPage] = useState(1)
  const resetPage = () => setPage(1)

  const cities = useMemo(() => {
    const set = new Set<string>()
    projects.forEach(p => { if (p.city) set.add(p.city) })
    return Array.from(set).sort()
  }, [projects])

  const cityFiltered = useMemo(() =>
    activeCity ? projects.filter(p => p.city === activeCity) : projects,
    [projects, activeCity]
  )

  const filtered = useMemo(() => {
    if (activePriceRange === 'below') return cityFiltered.filter(p => p.priceMin < 1_000_000_000)
    if (activePriceRange === 'above') return cityFiltered.filter(p => p.priceMin >= 1_000_000_000)
    return cityFiltered
  }, [cityFiltered, activePriceRange])

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const paginated  = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  const hasFilter  = activeCity || activePriceRange !== 'semua'

  function reset() { setActiveCity(''); setActivePriceRange('semua'); resetPage() }

  return (
    <>
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 mb-6">
        <div className="flex flex-wrap gap-3 items-end">
          {cities.length > 0 && (
            <div className="flex-1 min-w-[150px]">
              <label className={LABEL_CLS}>Kota</label>
              <select value={activeCity} onChange={e => { setActiveCity(e.target.value); resetPage() }} className={SELECT_CLS}>
                <option value="">Semua Kota</option>
                {cities.map(c => (
                  <option key={c} value={c}>{c} ({projects.filter(p => p.city === c).length})</option>
                ))}
              </select>
            </div>
          )}

          <div className="flex-1 min-w-[150px]">
            <label className={LABEL_CLS}>Harga</label>
            <select value={activePriceRange} onChange={e => { setActivePriceRange(e.target.value as PriceRange); resetPage() }} className={SELECT_CLS}>
              {HARGA_RANGES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>

          {hasFilter && (
            <button onClick={reset}
              className="px-4 py-2 text-sm font-semibold text-red-600 border border-red-200 rounded-lg hover:bg-red-50 transition-colors whitespace-nowrap self-end">
              ✕ Reset
            </button>
          )}
        </div>
      </div>

      {/* Count */}
      <div className="mb-6">
        <p className="text-sm text-gray-500">
          {filtered.length} proyek ditemukan
          {hasFilter && ` (dari ${projects.length} total)`}
          {totalPages > 1 && ` — halaman ${page} dari ${totalPages}`}
        </p>
      </div>

      {/* Grid */}
      {filtered.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {paginated.map((p, i) => <ProjectCard key={p.id} project={p} priority={i === 0 && page === 1}/>)}
          </div>
          <Pagination page={page} totalPages={totalPages} onPageChange={p => setPage(p)}/>
        </>
      ) : (
        <div className="text-center py-20 text-gray-400">
          <div className="text-6xl mb-4">🏗</div>
          <p className="mb-4">Tidak ada proyek yang sesuai filter</p>
          {hasFilter && (
            <button onClick={reset} className="btn-primary mt-2">Lihat Semua Proyek</button>
          )}
        </div>
      )}
    </>
  )
}
