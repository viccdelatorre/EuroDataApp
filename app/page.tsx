'use client'

import { useState } from 'react'
import CountriesTab from './components/countries_tab'
import EUMap from './components/EUmap'

export interface CountryData {
  country_code: string
  country_name: string
}

export default function HomePage() {
  const [selectedCountries, setSelectedCountries] = useState<CountryData[]>([])

  function toggleCountry(country: CountryData) {
    setSelectedCountries((currentCountries) => {
      const alreadySelected = currentCountries.some(
        (selectedCountry) => selectedCountry.country_code === country.country_code
      )

      if (alreadySelected) {
        return currentCountries.filter(
          (selectedCountry) => selectedCountry.country_code !== country.country_code
        )
      }

      return [...currentCountries, country]
    })
  }

  function removeCountry(countryCode: string) {
    setSelectedCountries((currentCountries) =>
      currentCountries.filter((country) => country.country_code !== countryCode)
    )
  }

  function clearSelectedCountries() {
    setSelectedCountries([])
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            EuroDataApp
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Explore comprehensive data about European countries with our interactive map.
            Select one country to explore it, or select multiple countries to compare statistics.
          </p>
          <div className="flex justify-center space-x-4 text-sm text-gray-500">
            <span className="flex items-center">
              <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
              Interactive Map
            </span>
            <span className="flex items-center">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
              Real-time Data
            </span>
            <span className="flex items-center">
              <span className="w-2 h-2 bg-purple-500 rounded-full mr-2"></span>
              Country Comparison
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="sticky top-6 self-start max-h-[calc(100vh-3rem)] overflow-y-auto">
            <CountriesTab
              selectedCountries={selectedCountries}
              onToggleCountry={toggleCountry}
              onRemoveCountry={removeCountry}
              onClearSelectedCountries={clearSelectedCountries}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6">
            <EUMap
              selectedCountries={selectedCountries}
              onToggleCountry={toggleCountry}
            />
          </div>
        </div>

        <footer className="text-center mt-12 text-gray-500 text-sm">
          <p>© 2026 EuroDataApp. Discover Europe through data.</p>
        </footer>
      </div>
    </main>
  )
}
