import Link from 'next/link'
import pool from '@/lib/db'

interface ComparePageProps {
  searchParams: Promise<{ countries?: string }>
}

const sections = [
  { slug: 'economics', description: 'GDP, growth, inflation, unemployment' },
  { slug: 'healthcare', description: 'Life expectancy and healthcare expenditure' },
  { slug: 'education', description: 'Literacy and higher education rates' },
  { slug: 'population', description: 'Total population over time' },
]

function formatLabel(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1)
}

function parseCountryCodes(countriesParam?: string) {
  if (!countriesParam) return []

  return countriesParam
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean)
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const resolvedSearchParams = await searchParams
  const countryCodes = parseCountryCodes(resolvedSearchParams.countries)

  let selectedCountries: Array<{ country_code: string; country_name: string }> = []

  if (countryCodes.length > 0) {
    const result = await pool.query(
      `SELECT country_code, country_name
       FROM country
       WHERE country_code = ANY($1)
       ORDER BY country_name`,
      [countryCodes]
    )
    selectedCountries = result.rows
  }

  const countriesQuery = selectedCountries.map((country) => country.country_code).join(',')

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl bg-white p-8 shadow-2xl border border-slate-200">
          <div className="mb-10">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Country Comparison</p>
            <h1 className="mt-3 text-4xl font-bold text-slate-900">Compare Countries</h1>
            <p className="mt-3 text-slate-600 max-w-2xl">
              Select a category below to compare the selected countries on one graph and table.
            </p>
          </div>

          {selectedCountries.length < 2 ? (
            <div className="rounded-2xl border border-yellow-200 bg-yellow-50 p-5 mb-10">
              <h2 className="font-semibold text-yellow-900">Select at least two countries first</h2>
              <p className="mt-2 text-sm text-yellow-800">
                Go back to the map and choose two or more countries before starting a comparison.
              </p>
            </div>
          ) : (
            <>
              <div className="mb-8 rounded-2xl border border-blue-200 bg-blue-50 p-5">
                <p className="text-xs text-blue-600 uppercase tracking-wide font-medium mb-3">
                  Selected Countries
                </p>
                <div className="flex flex-wrap gap-2">
                  {selectedCountries.map((country) => (
                    <span
                      key={country.country_code}
                      className="rounded-full bg-white border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700"
                    >
                      {country.country_name}
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
                {sections.map((section) => (
                  <Link
                    key={section.slug}
                    href={`/compare/${section.slug}?countries=${countriesQuery}`}
                    className="group flex items-start gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-all hover:border-purple-200 hover:bg-purple-50 hover:shadow-md"
                  >
                    <div>
                      <h3 className="font-semibold text-slate-800 group-hover:text-purple-700">
                        {formatLabel(section.slug)}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 group-hover:text-purple-500">
                        {section.description}
                      </p>
                      <p className="mt-2 text-xs text-slate-500 group-hover:text-purple-500">
                        Compare data →
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}

          <div className="border-t border-slate-100 pt-6">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700 transition"
            >
              ← Back to map
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
