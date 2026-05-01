'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface CountryData {
  country_code: string
  country_name: string
}

interface CountriesTabProps {
  selectedCountry?: string | null
  onSelectCountry: (countryName: string | null) => void
}

export default function CountriesTab({ selectedCountry, onSelectCountry }: CountriesTabProps) {
  const [countries, setCountries] = useState<CountryData[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    fetch('/api/countries')
      .then((res) => res.json())
      .then((data) => {
        setCountries(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error('Error fetching countries:', err)
        setError('Failed to load countries')
        setLoading(false)
      })
  }, [])

  const filteredCountries = countries.filter((country) =>
    country.country_name.toLowerCase().includes(search.toLowerCase())
  )

  const selectedCountryData = countries.find(
    (country) => country.country_name === selectedCountry
  )

  return (
    <div className="space-y-4">

      {/* Selected country banner — light theme */}
      {selectedCountryData && (
        <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-blue-600 uppercase tracking-wide font-medium">Selected</p>
            <h3 className="text-base font-semibold text-slate-800">{selectedCountryData.country_name}</h3>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => router.push(`/country/${selectedCountryData.country_code}`)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition"
            >
              Explore
            </button>
            <button
              type="button"
              onClick={() => onSelectCountry(null)}
              className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Main box – now white with light borders */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-sm overflow-hidden">

        {/* Header + search */}
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-semibold text-slate-800 mb-1">Country Browser</h2>
          <p className="text-xs text-slate-500 mb-3">Select a country to highlight it on the map.</p>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search countries..."
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition"
          />
          <p className="text-xs text-slate-500 mt-2">{filteredCountries.length} results</p>
        </div>

        {/* Scrollable list – light background */}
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
                const isSelected = country.country_name === selectedCountry
                return (
                  <li key={country.country_code}>
                    <button
                      type="button"
                      onClick={() => onSelectCountry(isSelected ? null : country.country_name)}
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