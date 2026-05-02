'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface CountryData {
  country_code: string
  country_name: string
}

interface CountriesTabProps {
  selectedCountries: CountryData[]
  onToggleCountry: (country: CountryData) => void
  onRemoveCountry: (countryCode: string) => void
  onClearSelectedCountries: () => void
}

export default function CountriesTab({
  selectedCountries,
  onToggleCountry,
  onRemoveCountry,
  onClearSelectedCountries,
}: CountriesTabProps) {
  const [countries, setCountries] = useState<CountryData[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    async function loadCountries() {
      try {
        const res = await fetch('/api/countries')
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data?.error || 'Failed to load countries')
        }

        if (!Array.isArray(data)) {
          throw new Error('The countries API did not return a country list.')
        }

        setCountries(data)
      } catch (err) {
        console.error('Error fetching countries:', err)
        setCountries([])
        setError(err instanceof Error ? err.message : 'Failed to load countries')
      } finally {
        setLoading(false)
      }
    }

    loadCountries()
  }, [])

  const filteredCountries = countries.filter((country) =>
    country.country_name.toLowerCase().includes(search.toLowerCase())
  )

  const selectedCountryCodes = new Set(
    selectedCountries.map((country) => country.country_code)
  )

  function goToComparison() {
    const countryCodes = selectedCountries
      .map((country) => country.country_code)
      .join(',')

    router.push(`/compare?countries=${countryCodes}`)
  }

  return (
    <div className="space-y-4">
      {selectedCountries.length > 0 && (
        <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-blue-600 uppercase tracking-wide font-medium">
                Selected for comparison
              </p>
              <h3 className="text-base font-semibold text-slate-800">
                {selectedCountries.length} {selectedCountries.length === 1 ? 'country' : 'countries'} selected
              </h3>
            </div>
            <button
              type="button"
              onClick={onClearSelectedCountries}
              className="rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Clear All
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {selectedCountries.map((country) => (
              <button
                key={country.country_code}
                type="button"
                onClick={() => onRemoveCountry(country.country_code)}
                className="rounded-full bg-white border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
                title="Click to remove"
              >
                {country.country_name} ×
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-2">
            {selectedCountries.length === 1 && (
              <button
                type="button"
                onClick={() => router.push(`/country/${selectedCountries[0].country_code}`)}
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
              >
                Explore {selectedCountries[0].country_name}
              </button>
            )}

            <button
              type="button"
              onClick={goToComparison}
              disabled={selectedCountries.length < 2}
              className="rounded-xl bg-purple-600 px-4 py-2 text-sm font-semibold text-white hover:bg-purple-700 transition disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              Compare Countries
            </button>

            {selectedCountries.length < 2 && (
              <p className="text-xs text-slate-500">
                Select at least two countries to compare statistics.
              </p>
            )}
          </div>
        </div>
      )}

      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-800 mb-1">Country Browser</h2>
          <p className="text-xs text-slate-500 mb-3">
            Select one country to explore, or select multiple countries to compare.
          </p>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search countries..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          />
          <p className="text-xs text-slate-500 mt-2">{filteredCountries.length} results</p>
        </div>

        <div className="overflow-y-auto" style={{ height: 340 }}>
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading countries…</p>
          ) : error ? (
            <p className="p-5 text-sm text-red-500">{error}</p>
          ) : filteredCountries.length === 0 ? (
            <p className="p-5 text-sm text-slate-400">No matches found.</p>
          ) : (
            <ul className="p-3 space-y-1">
              {filteredCountries.map((country) => {
                const isSelected = selectedCountryCodes.has(country.country_code)
                return (
                  <li key={country.country_code}>
                    <button
                      type="button"
                      onClick={() => onToggleCountry(country)}
                      className={`flex w-full items-center justify-between rounded-xl px-4 py-2.5 text-left text-sm transition ${
                        isSelected
                          ? 'bg-blue-600 text-white font-medium'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{country.country_name}</span>
                      {isSelected && (
                        <span className="text-xs text-blue-200">✓</span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
