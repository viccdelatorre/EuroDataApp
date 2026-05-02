'use client'

import { useEffect, useState, use } from 'react'
import Link from 'next/link'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts'

interface PageProps {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ countries?: string }>
}

interface CompareRow {
  country_code: string
  country_name: string
  year_value: number
  [key: string]: string | number | null
}

function formatTitle(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1)
}

const columnDefinitions: Record<string, Record<string, string>> = {
  economics: {
    gdp_growth_rate: 'Annual percentage change in GDP, measuring economic growth',
    gdp: 'Gross Domestic Product in millions of euros',
    consumer_price_index: 'Consumer price index with 2015 as base year (100)',
    unemployment: 'Percentage of labor force without employment',
  },
  healthcare: {
    life_expectancy_avg: 'Average life expectancy at birth in years',
    life_expectancy_f: 'Average life expectancy for females at birth',
    life_expectancy_m: 'Average life expectancy for males at birth',
    healthcare_expenditure_eur_per_habitant: 'Healthcare spending per person in euros',
  },
  education: {
    adult_literacy_rate: 'Percentage of adults (15+) who can read and write',
    higheredu_rate: 'Percentage of population with higher education degree',
  },
  population: {},
}

function InfoIcon({ definition }: { definition: string }) {
  return (
    <span className="group relative inline-block ml-1 align-middle">
      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-slate-400 text-[10px] text-white cursor-help">
        i
      </span>
      <span className="absolute bottom-full left-1/2 mb-1 w-48 -translate-x-1/2 translate-y-full rounded bg-slate-800 px-2 py-1 text-xs text-white opacity-0 invisible transition-all group-hover:opacity-100 group-hover:visible z-50 whitespace-normal">
        {definition}
      </span>
    </span>
  )
}

function YearSelector({
  availableYears,
  selectedYear,
  onChange,
}: {
  availableYears: number[]
  selectedYear: string
  onChange: (year: string) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <label htmlFor="year-select" className="text-sm font-medium text-slate-600">
        Select Year:
      </label>
      <select
        id="year-select"
        value={selectedYear}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        <option value="">All Years</option>
        {availableYears.map((year) => (
          <option key={year} value={year}>
            {year}
          </option>
        ))}
      </select>
    </div>
  )
}

function ChartKeySelector({
  columns,
  selectedKey,
  onChange,
}: {
  columns: Array<{ key: string; label: string }>
  selectedKey: string
  onChange: (key: string) => void
}) {
  const chartableColumns = columns.filter(
    (col) => col.key !== 'year_value' && col.key !== 'country_name'
  )

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="chart-key-select" className="text-sm font-medium text-slate-600">
        Chart Field:
      </label>
      <select
        id="chart-key-select"
        value={selectedKey}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        {chartableColumns.map((col) => (
          <option key={col.key} value={col.key}>
            {col.label}
          </option>
        ))}
      </select>
    </div>
  )
}

const categoryConfig: Record<string, {
  description: string
  chartKey: string
  columns: Array<{ key: string; label: string }>
}> = {
  economics: {
    description: 'GDP, growth, inflation, unemployment',
    chartKey: 'gdp_growth_rate',
    columns: [
      { key: 'country_name', label: 'Country' },
      { key: 'year_value', label: 'Year' },
      { key: 'gdp_growth_rate', label: 'GDP Growth (%)' },
      { key: 'gdp', label: 'GDP (million EUR)' },
      { key: 'consumer_price_index', label: 'CPI (2015=100)' },
      { key: 'unemployment', label: 'Unemployment (%)' },
    ],
  },
  healthcare: {
    description: 'Life expectancy, healthcare expenditure',
    chartKey: 'life_expectancy_avg',
    columns: [
      { key: 'country_name', label: 'Country' },
      { key: 'year_value', label: 'Year' },
      { key: 'life_expectancy_avg', label: 'Life Expectancy (avg)' },
      { key: 'life_expectancy_f', label: 'Life Expectancy (female)' },
      { key: 'life_expectancy_m', label: 'Life Expectancy (male)' },
      { key: 'healthcare_expenditure_eur_per_habitant', label: 'Healthcare Exp. (EUR per capita)' },
    ],
  },
  education: {
    description: 'Literacy and higher education rates',
    chartKey: 'higheredu_rate',
    columns: [
      { key: 'country_name', label: 'Country' },
      { key: 'year_value', label: 'Year' },
      { key: 'adult_literacy_rate', label: 'Adult Literacy (%)' },
      { key: 'higheredu_rate', label: 'Higher Education Rate (%)' },
    ],
  },
  population: {
    description: 'Total population over time',
    chartKey: 'population_total',
    columns: [
      { key: 'country_name', label: 'Country' },
      { key: 'year_value', label: 'Year' },
      { key: 'population_total', label: 'Population' },
    ],
  },
}

const lineColors = [
  '#2563eb',
  '#dc2626',
  '#16a34a',
  '#9333ea',
  '#ea580c',
  '#0891b2',
  '#be123c',
  '#4f46e5',
]

function parseCountryCodes(countriesParam?: string) {
  if (!countriesParam) return []

  return countriesParam
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean)
}

function prepareComparisonChartData(data: CompareRow[], chartKey: string) {
  const yearMap = new Map<number, Record<string, string | number | null>>()

  data.forEach((row) => {
    const value = row[chartKey]

    if (value === null || value === undefined) return

    const year = Number(row.year_value)

    if (!yearMap.has(year)) {
      yearMap.set(year, { year })
    }

    const yearRow = yearMap.get(year)
    if (yearRow) {
      yearRow[row.country_name] = Number(value)
    }
  })

  return Array.from(yearMap.values()).sort((a, b) => Number(a.year) - Number(b.year))
}

function formatCellValue(value: string | number | null | undefined, columnKey: string) {
  if (value === null || value === undefined) return '—'

  if (typeof value === 'number') {
    if (columnKey === 'year_value') return value

    return value.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  }

  const numericValue = Number(value)
  if (!Number.isNaN(numericValue) && columnKey !== 'country_name') {
    if (columnKey === 'year_value') return numericValue

    return numericValue.toLocaleString(undefined, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    })
  }

  return value
}

export default function CompareCategoryPage({ params, searchParams }: PageProps) {
  const resolvedParams = use(params)
  const resolvedSearchParams = use(searchParams)
  const { slug } = resolvedParams
  const countryCodes = parseCountryCodes(resolvedSearchParams.countries)
  const [data, setData] = useState<CompareRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedYear, setSelectedYear] = useState<string>('')
  const [selectedChartKey, setSelectedChartKey] = useState<string>('')
  const config = categoryConfig[slug]

  useEffect(() => {
    async function fetchData() {
      if (!config || countryCodes.length < 2) {
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)

      try {
        const countryQuery = countryCodes.join(',')
        const res = await fetch(`/api/compare/${slug}?countries=${countryQuery}`)

        if (!res.ok) {
          setData([])
          setError('Failed to load comparison data')
          return
        }
        const result = await res.json()
        setData(result)
      } catch (err) {
        console.error('Error fetching comparison data:', err)
        setError('Failed to load comparison data')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [slug, resolvedSearchParams.countries, config])

  if (!config) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
        <div className="container mx-auto px-4">
          <div className="rounded-3xl bg-white p-8 shadow-2xl">
            <h1 className="text-3xl font-bold text-slate-900">Invalid comparison category</h1>
            <Link href="/" className="mt-6 inline-block text-blue-600 hover:underline">
              ← Back to map
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (countryCodes.length < 2) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
        <div className="container mx-auto px-4">
          <div className="rounded-3xl bg-white p-8 shadow-2xl">
            <h1 className="text-3xl font-bold text-slate-900">Select at least two countries</h1>
            <p className="mt-3 text-slate-600">
              Go back to the map and select two or more countries before comparing statistics.
            </p>
            <Link href="/" className="mt-6 inline-block text-blue-600 hover:underline">
              ← Back to map
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
        <div className="container mx-auto px-4">
          <div className="rounded-3xl bg-white p-8 shadow-2xl">
            <p className="text-slate-500">Loading comparison data...</p>
          </div>
        </div>
      </main>
    )
  }

  const activeChartKey = selectedChartKey || config.chartKey
  const activeChartLabel = config.columns.find((column) => column.key === activeChartKey)?.label ?? activeChartKey
  const availableYears = [...new Set(data.map((row) => Number(row.year_value)).filter(Boolean))].sort((a, b) => a - b)
  const filteredData = selectedYear
    ? data.filter((row) => String(row.year_value) === selectedYear)
    : data
  const countryNames = [...new Set(data.map((row) => row.country_name))].sort()
  const chartData = prepareComparisonChartData(filteredData, activeChartKey)
  const countriesQuery = countryCodes.join(',')

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl bg-white p-8 shadow-2xl">
          <div className="mb-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <Link href={`/compare?countries=${countriesQuery}`} className="text-blue-600 hover:underline">
              ← Back to comparison categories
            </Link>
            <Link href="/" className="text-sm text-slate-500 hover:text-slate-700">
              Back to map
            </Link>
          </div>

          <h1 className="text-3xl font-bold text-slate-900">
            Country Comparison – {formatTitle(slug)}
          </h1>
          <p className="text-slate-600 mt-2">{config.description}</p>

          {countryNames.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {countryNames.map((countryName) => (
                <span
                  key={countryName}
                  className="rounded-full bg-purple-50 border border-purple-200 px-3 py-1.5 text-xs font-semibold text-purple-700"
                >
                  {countryName}
                </span>
              ))}
            </div>
          )}

          {data.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <YearSelector
                availableYears={availableYears}
                selectedYear={selectedYear}
                onChange={setSelectedYear}
              />
              <ChartKeySelector
                columns={config.columns}
                selectedKey={activeChartKey}
                onChange={setSelectedChartKey}
              />
            </div>
          )}

          {error ? (
            <p className="text-red-500 mt-8">{error}</p>
          ) : data.length === 0 ? (
            <p className="text-slate-500 mt-8">No data available for this comparison.</p>
          ) : (
            <>
              <div className="mt-8 h-80 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={chartData}
                    key={`${activeChartKey}-${selectedYear}`}
                    margin={{ top: 5, right: 20, left: 10, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis
                      width={80}
                      tickFormatter={(value) =>
                        Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 })
                      }
                    />
                    <Tooltip
                      formatter={(value, name) => [
                        Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 }),
                        `${name} - ${activeChartLabel}`,
                      ]}
                    />
                    <Legend />
                    {countryNames.map((countryName, index) => (
                      <Line
                        key={countryName}
                        type="monotone"
                        dataKey={countryName}
                        stroke={lineColors[index % lineColors.length]}
                        strokeWidth={2}
                        dot={false}
                        connectNulls
                        isAnimationActive={true}
                        animationDuration={600}
                        animationEasing="ease-in-out"
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="overflow-x-auto mt-8">
                <table className="min-w-full border-collapse border border-slate-200 text-sm">
                  <thead className="bg-slate-200">
                    <tr>
                      {config.columns.map((column) => {
                        const definition = columnDefinitions[slug]?.[column.key]
                        return (
                          <th key={column.key} className="border p-2 text-left text-slate-900 font-bold">
                            {column.label}
                            {definition && <InfoIcon definition={definition} />}
                          </th>
                        )
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredData.map((row, index) => (
                      <tr key={`${row.country_code}-${row.year_value}-${index}`} className="border-b hover:bg-slate-50">
                        {config.columns.map((column) => (
                          <td key={column.key} className="p-2 text-slate-900 font-medium">
                            {formatCellValue(row[column.key], column.key)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
