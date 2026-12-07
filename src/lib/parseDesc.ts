type ParsedSpecs = {
  lantai: number
  sertifikat: 'SHM' | 'HGB' | 'AJB' | 'SHRS' | 'Lainnya'
  kondisi: 'Baru' | 'Bagus' | 'Perlu Renovasi'
}

export function parseSpecsFromDesc(desc: string): Partial<ParsedSpecs> {
  if (!desc) return {}
  const result: Partial<ParsedSpecs> = {}

  // "2 Lantai" atau "Lantai: 2" atau "Lantai 2"
  const lantaiMatch = desc.match(/(\d+)\s*lantai|lantai\s*[:\-]?\s*(\d+)/i)
  if (lantaiMatch) {
    result.lantai = parseInt(lantaiMatch[1] ?? lantaiMatch[2])
  }

  // SHM / HGB / AJB / SHRS
  const sertMatch = desc.match(/\b(SHM|SHRS|HGB|AJB)\b/i)
  if (sertMatch) {
    result.sertifikat = sertMatch[1].toUpperCase() as ParsedSpecs['sertifikat']
  }

  // Baru / Bagus / Perlu Renovasi
  const kondisiMatch = desc.match(/\b(Baru|Bagus|Perlu\s+Renovasi)\b/i)
  if (kondisiMatch) {
    result.kondisi = kondisiMatch[1] as ParsedSpecs['kondisi']
  }

  return result
}
