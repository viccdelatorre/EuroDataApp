'use client'
import { useState } from 'react'
import CountriesTab from './components/countries_tab'
import EUMap from './components/EUmap'

export default function HomePage() {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null)
  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <h1 className="text-5xl font-bold text-gray-900 mb-4">
            EuroDataApp
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-8">
            Explore comprehensive data about European countries with our interactive map.
            Click on any country to discover detailed statistics and insights.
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
              Country Insights
            </span>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
          <div className="sticky top-6 self-start max-h-[calc(100vh-3rem)] overflow-y-auto">
            <CountriesTab
              selectedCountry={selectedCountry}
              onSelectCountry={setSelectedCountry}
            />
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6">
            <EUMap selectedCountry={selectedCountry} />
          </div>
        </div>

        {/* Footer */}
        <footer className="text-center mt-12 text-gray-500 text-sm">
          <p>© 2026 EuroDataApp. Discover Europe through data.</p>
        </footer>
      </div>
    </main>
  )
}