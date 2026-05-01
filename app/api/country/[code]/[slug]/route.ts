import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

const categoryConfig: Record<string, { table: string; populationQuery?: boolean }> = {
  economics: { table: 'economic_statistic' },
  healthcare: { table: 'healthcare_statistic' },
  education: { table: 'education_statistic' },
  population: { table: 'population_statistic', populationQuery: true },
};

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string; slug: string }> }
) {
  const { code, slug } = await params;
  const { searchParams } = new URL(request.url);
  const year = searchParams.get('year');
  
  if (!code) {
    return NextResponse.json({ error: 'Missing country code' }, { status: 400 });
  }

  const config = categoryConfig[slug];
  if (!config) {
    return NextResponse.json({ error: 'Invalid category' }, { status: 404 });
  }

  try {
    let query: string;
    let values: string[];

    if (slug === 'population') {
      if (year) {
        query = `SELECT year_value, population_total FROM population_statistic WHERE country_code = $1 AND sex = 'T' AND year_value = $2 ORDER BY year_value`;
        values = [code.toUpperCase(), year];
      } else {
        query = `SELECT year_value, population_total FROM population_statistic WHERE country_code = $1 AND sex = 'T' ORDER BY year_value`;
        values = [code.toUpperCase()];
      }
    } else {
      if (year) {
        query = `SELECT * FROM ${config.table} WHERE country_code = $1 AND year_value = $2 ORDER BY year_value ASC`;
        values = [code.toUpperCase(), year];
      } else {
        query = `SELECT * FROM ${config.table} WHERE country_code = $1 ORDER BY year_value ASC`;
        values = [code.toUpperCase()];
      }
    }

    const result = await pool.query(query, values);
    return NextResponse.json(result.rows);
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json({ error: 'Database error' }, { status: 500 });
  }
}
