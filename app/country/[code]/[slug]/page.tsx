'use client';

import { useEffect, useState, use } from 'react';
import { notFound } from 'next/navigation';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import Link from 'next/link';

interface PageProps {
  params: Promise<{ code: string; slug: string }>;
}

// Helper to capitalize first letter
function formatTitle(slug: string): string {
  return slug.charAt(0).toUpperCase() + slug.slice(1);
}

// Definitions for column headers (only for columns that need explanation)
const columnDefinitions: Record<string, Record<string, string>> = {
  economics: {
    'gdp_growth_rate': 'Annual percentage change in GDP, measuring economic growth',
    'gdp': 'Gross Domestic Product in millions of euros',
    'consumer_price_index': 'Consumer price index with 2015 as base year (100)',
    'unemployment': 'Percentage of labor force without employment',
  },
  healthcare: {
    'life_expectancy_avg': 'Average life expectancy at birth in years',
    'life_expectancy_f': 'Average life expectancy for females at birth',
    'life_expectancy_m': 'Average life expectancy for males at birth',
    'healthcare_expenditure_eur_per_habitant': 'Healthcare spending per person in euros',
  },
  education: {
    'adult_literacy_rate': 'Percentage of adults (15+) who can read and write',
    'higheredu_rate': 'Percentage of population with higher education degree',
  },
  population: {},
};

// InfoIcon component with CSS tooltip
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
  );
}

// Year selector component
function YearSelector({ 
  availableYears, 
  selectedYear, 
  onChange 
}: { 
  availableYears: number[]; 
  selectedYear: string; 
  onChange: (year: string) => void;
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
  );
}

// Chart Attribute Selector
function ChartKeySelector({
  columns,
  selectedKey,
  onChange,
}: {
  columns: Array<{ key: string; label: string }>;
  selectedKey: string;
  onChange: (key: string) => void;
}) {
  const chartableColumns = columns.filter((col) => col.key !== 'year_value');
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
  );
}

//categoryConfig without hardcoded titles - titles are generated from slugs
const categoryConfig: Record<string, {
  table: string;
  description: string;
  chartKey: string;
  columns: Array<{ key: string; label: string }>;
}> = {
  economics: {
    table: 'economic_statistic',
    description: 'GDP, growth, inflation, unemployment',
    chartKey: 'gdp_growth_rate',
    columns: [
      { key: 'year_value', label: 'Year' },
      { key: 'gdp_growth_rate', label: 'GDP Growth (%)' },
      { key: 'gdp', label: 'GDP (million EUR)' },
      { key: 'consumer_price_index', label: 'CPI (2015=100)' },
      { key: 'unemployment', label: 'Unemployment (%)' },
    ],
  },
  healthcare: {
    table: 'healthcare_statistic',
    description: 'Life expectancy, healthcare expenditure',
    chartKey: 'life_expectancy_avg',
    columns: [
      { key: 'year_value', label: 'Year' },
      { key: 'life_expectancy_avg', label: 'Life Expectancy (avg)' },
      { key: 'life_expectancy_f', label: 'Life Expectancy (female)' },
      { key: 'life_expectancy_m', label: 'Life Expectancy (male)' },
      { key: 'healthcare_expenditure_eur_per_habitant', label: 'Healthcare Exp. (EUR per capita)' },
    ],
  },
  education: {
    table: 'education_statistic',
    description: 'Literacy and higher education rates',
    chartKey: 'higheredu_rate',
    columns: [
      { key: 'year_value', label: 'Year' },
      { key: 'adult_literacy_rate', label: 'Adult Literacy (%)' },
      { key: 'higheredu_rate', label: 'Higher Education Rate (%)' },
    ],
  },
  population: {
    table: 'population_statistic',
    description: 'Total population over time',
    chartKey: 'population_total',
    columns: [
      { key: 'year_value', label: 'Year' },
      { key: 'population_total', label: 'Population' },
    ],
  },
};

// Helper to format chart data
function prepareChartData(data: any[], chartKey: string) {
  return data.map((row) => ({
    year: row.year_value,
    value: row[chartKey],
  }))
  .filter((row) => row.value !== null && row.value !== undefined);
}

export default function CountryCategoryPage({ params }: PageProps) {
  const resolvedParams = use(params);
  const { code, slug } = resolvedParams;
  
  const [countryName, setCountryName] = useState<string>('');
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedChartKey, setSelectedChartKey] = useState<string>('');

  const config = categoryConfig[slug];
  if (!config) {
    notFound();
    return null;
  }

  const activeChartKey = selectedChartKey || config.chartKey;
  const availableYears = [...new Set(data.map((d) => d.year_value).filter(Boolean))].sort(); // Extract available years from data
  const chartData = prepareChartData(data, activeChartKey);
  const activeChartLabel = config.columns.find((c) => c.key === activeChartKey)?.label ?? activeChartKey;

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        // Fetch country name
        const countryRes = await fetch(`/api/countries`);
        const countries = await countryRes.json();
        const country = countries.find((c: any) => c.country_code === code.toUpperCase());
        
        if (!country) {
          notFound();
          return;
        }
        setCountryName(country.country_name);

        // Build URL with year parameter if selected
        let url = `/api/country/${code.toUpperCase()}/${slug}`;
        if (selectedYear) {
          url += `?year=${selectedYear}`;
        }

        const res = await fetch(url);
        if (res.ok) {
          const result = await res.json();
          setData(result);
        } else {
          setData([]);
        }
      } catch (err) {
        console.error('Error fetching data:', err);
        setError('Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [code, slug, selectedYear, config.table]);

  if (loading) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
        <div className="container mx-auto px-4">
          <div className="rounded-3xl bg-white p-8 shadow-2xl">
            <p className="text-slate-500">Loading...</p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 py-12">
      <div className="container mx-auto px-4">
        <div className="rounded-3xl bg-white p-8 shadow-2xl">
          <div className="mb-6">
            <Link href={`/country/${code.toLowerCase()}`} className="text-blue-600 hover:underline">
              ← Back to {countryName} overview
            </Link>
          </div>
<h1 className="text-3xl font-bold text-slate-900">
            {countryName} – {formatTitle(slug)}
          </h1>
          <p className="text-slate-600 mt-2">{config.description}</p>

          {/* Selectors */}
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
            <p className="text-slate-500 mt-8">No data available for this category.</p>
          ) : (
            <>
              {/* Chart */}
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
                      width={70}
                      tickFormatter={(value) =>
                        Number(value).toLocaleString(undefined, { maximumFractionDigits: 1 })
                      }
                    />
                    <Tooltip 
                      formatter={(value) => [
                        Number(value).toLocaleString(undefined, { maximumFractionDigits: 2 }),
                        activeChartLabel,
                      ]} 
                    />
                    <Line type="monotone"
                      dataKey="value"
                      stroke="#2563eb"
                      strokeWidth={2}
                      dot={false}
                      isAnimationActive={true}
                      animationDuration={600}
                      animationEasing="ease-in-out"
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              {/* Data table */}
              <div className="overflow-x-auto mt-8">
                <table className="min-w-full border-collapse border border-slate-200 text-sm">
<thead className="bg-slate-200">
                    <tr>
                      {config.columns.map((col) => {
                        const def = columnDefinitions[slug]?.[col.key];
                        return (
                          <th key={col.key} className="border p-2 text-left text-slate-900 font-bold">
                            {col.label}
                            {def && <InfoIcon definition={def} />}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
<tbody>
                    {data.map((row, idx) => (
                      <tr key={idx} className="border-b hover:bg-slate-50">
                        {config.columns.map((col) => (
                          <td key={col.key} className="p-2 text-slate-900 font-medium">
                            {row[col.key] !== null && row[col.key] !== undefined
                              ? typeof row[col.key] === 'number'
                                ? col.key === 'year_value' 
                                  ? row[col.key]  // No formatting for year
                                  : Number(row[col.key]).toLocaleString(undefined, { 
                                      minimumFractionDigits: 0, 
                                      maximumFractionDigits: 2 
                                    })
                                : row[col.key]
                              : '—'}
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
  );
}
