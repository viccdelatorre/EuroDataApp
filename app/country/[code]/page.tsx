import Link from 'next/link'
import { notFound } from 'next/navigation'
import pool from '@/lib/db'

interface CountryPageParams {
  params: Promise<{ code: string }>
}

//sections array with only slugs - labels are generated from slugs automatically
const sections = [
    { slug: 'economics'},
    { slug: 'healthcare'},
    { slug: 'education'},
    { slug: 'population'},
] 

// Helper to format slug to readable label (capitalize first letter)
function formatLabel(slug: string): string {
    return slug.charAt(0).toUpperCase() + slug.slice(1)
}




export default async function CountryPage({ params }: CountryPageParams) {
  const { code: rawCode } = await params
  if (!rawCode) notFound()

  const code = rawCode.toUpperCase()

  // Fetch the country name from the database
  const result = await pool.query(
    'SELECT country_name FROM country WHERE country_code = $1 LIMIT 1',
    [code]
  )

  if (!result.rows.length) notFound()

  const countryName = result.rows[0].country_name as string

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl bg-white p-8 shadow-2xl border border-slate-200">
          
          {/* Header Section */}
          <div className="mb-10">
            <p className="text-sm uppercase tracking-[0.2em] text-slate-500">Country Overview</p>
            <h1 className="mt-3 text-4xl font-bold text-slate-900">{countryName}</h1>
            <p className="mt-3 text-slate-600 max-w-2xl">
              Select a category below to explore detailed statistics for {countryName}.
            </p>
          </div>

{/* Category Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
            {sections.map((section) => (
<Link
                key={section.slug}
                // FIXED: Use absolute path to match your new route structure
                href={`/country/${code.toLowerCase()}/${section.slug}`}
                className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-5 transition-all hover:border-blue-200 hover:bg-blue-50 hover:shadow-md"
              >
                <span className="text-2xl font-bold text-blue-600"></span>
                <div>
                  <h3 className="font-semibold text-slate-800 group-hover:text-blue-700">
                    {formatLabel(section.slug)}
                  </h3>
                  <p className="text-xs text-slate-500 group-hover:text-blue-500">
                    View data →
                  </p>
                </div>
              </Link>
            ))}
          </div>

          {/* Back Link */}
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