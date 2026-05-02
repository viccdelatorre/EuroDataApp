import { NextRequest, NextResponse } from 'next/server'
import pool from '@/lib/db'

const categoryConfig: Record<string, { table: string; columns: string[]; populationQuery?: boolean }> = {
  economics: {
    table: 'economic_statistic',
    columns: ['year_value', 'gdp_growth_rate', 'gdp', 'consumer_price_index', 'unemployment'],
  },
  healthcare: {
    table: 'healthcare_statistic',
    columns: ['year_value', 'life_expectancy_avg', 'life_expectancy_f', 'life_expectancy_m', 'healthcare_expenditure_eur_per_habitant'],
  },
  education: {
    table: 'education_statistic',
    columns: ['year_value', 'adult_literacy_rate', 'higheredu_rate'],
  },
  population: {
    table: 'population_statistic',
    columns: ['year_value', 'population_total'],
    populationQuery: true,
  },
}

function parseCountryCodes(countriesParam: string | null) {
  if (!countriesParam) return []
  return countriesParam
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean)
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const { searchParams } = new URL(request.url)
  const countryCodes = parseCountryCodes(searchParams.get('countries'))
  const year = searchParams.get('year')
  const config = categoryConfig[slug]

  if (!config) {
    return NextResponse.json({ error: 'Invalid category' }, { status: 404 })
  }

  if (countryCodes.length < 2) {
    return NextResponse.json(
      { error: 'At least two country codes are required' },
      { status: 400 }
    )
  }

  try {
    const selectedColumns = config.columns.map((column) => `s.${column}`).join(', ')
    const values: Array<string | string[]> = [countryCodes]
    let yearFilter = ''
    if (year) {
      values.push(year)
      yearFilter = 'AND s.year_value = $2'
    }

    const populationFilter = config.populationQuery ? "AND s.sex = 'T'" : ''

    const query = `
      SELECT
        c.country_code,
        c.country_name,
        ${selectedColumns}
      FROM ${config.table} s
      JOIN country c ON c.country_code = s.country_code
      WHERE s.country_code = ANY($1)
        ${populationFilter}
        ${yearFilter}
      ORDER BY s.year_value ASC, c.country_name ASC
    `

    const result = await pool.query(query, values)
    return NextResponse.json(result.rows)
  } catch (error) {
    console.error('Database error:', error)
    return NextResponse.json({ error: 'Database error' }, { status: 500 })
  }
}
