'use client'

import { useEffect, useRef, useState, useMemo, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import * as d3 from 'd3'
import * as topojson from 'topojson-client'

interface CountryFeature {
  type: 'Feature'
  id?: string
  properties: { name: string }
  geometry: any
}

interface EUMapProps {
  selectedCountry?: string | null
}

const mapNameMapping: Record<string, string> = {
  'Turkey': 'Türkiye',
  'Czech Rep.': 'Czechia',
  'Macedonia': 'North Macedonia',
  'Kosovo': 'Kosovo*',
  'United Kingdom': 'United Kingdom',
  'Russia': 'Russia',
}

export default function EUMap({ selectedCountry }: EUMapProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const router = useRouter()
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [countries, setCountries] = useState<Array<{ country_code: string, country_name: string }>>([])
  const [loading, setLoading] = useState(true)

  // Fetch countries
  useEffect(() => {
    fetch('/api/countries')
      .then(res => res.json())
      .then(data => {
        setCountries(data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching countries:', err)
        setError('Failed to load countries')
        setLoading(false)
      })
  }, [])

  // Memoized mappings to avoid recalculation and make available everywhere
  const { countryNamesSet, nameToCodeMap } = useMemo(() => {
    const namesSet = new Set(countries.map(c => c.country_name))
    const codeMap: Record<string, string> = {}
    countries.forEach(c => {
      codeMap[c.country_name] = c.country_code
    })
    return { countryNamesSet: namesSet, nameToCodeMap: codeMap }
  }, [countries])

  // Helper to resolve map name to DB name
  const resolveCountryName = useCallback((mapName: string) => {
    if (countryNamesSet.has(mapName)) return mapName
    const mapped = mapNameMapping[mapName]
    if (mapped && countryNamesSet.has(mapped)) return mapped
    return null
  }, [countryNamesSet]);

  // Draw map (runs once after countries loaded)
  useEffect(() => {
    if (!svgRef.current || loading || countries.length === 0) return

    const width = 800
    const height = 500
    const controller = new AbortController()

    const svg = d3.select(svgRef.current)
    svg.selectAll('*').remove()
    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('preserveAspectRatio', 'xMidYMid meet')

    // Ocean background
    svg.append('rect')
      .attr('width', width)
      .attr('height', height)
      .attr('fill', '#dce8f0')

    d3.json('https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json', {
      signal: controller.signal,
    })
      .then((world: any) => {
        const allFeatures = (
          topojson.feature(world, world.objects.countries) as any
        ).features as CountryFeature[]

        const projection = d3.geoMercator()
          .center([15, 54])
          .scale(200)
          .translate([width / 2, height / 2])

        const pathGenerator = d3.geoPath().projection(projection)

        // Background all countries
        svg
          .selectAll('path.background')
          .data(allFeatures)
          .join('path')
          .attr('class', 'background')
          .attr('d', pathGenerator as any)
          .attr('fill', '#e8eef2')
          .attr('stroke', '#fff')
          .attr('stroke-width', 0.5)

        // Filter to DB countries
        const dbFeatures = allFeatures.filter(f => {
          const mapName = f.properties?.name
          if (!mapName) return false
          return resolveCountryName(mapName) !== null
        })

        svg
          .selectAll('path.db')
          .data(dbFeatures)
          .join('path')
          .attr('class', 'db')
          .attr('d', pathGenerator as any)
          .attr('fill', d => {
            const resolved = resolveCountryName(d.properties?.name)
            return resolved === selectedCountry ? '#54ddff' : '#c8d0d8'
          })
          .attr('stroke', '#ffffff')
          .attr('stroke-width', 0.8)
          .style('cursor', 'pointer')
          .style('transition', 'fill 0.15s ease')
          .on('mouseenter', function (event: any, d: CountryFeature) {
            d3.select(event.currentTarget).attr('fill', '#54ddff')
            const resolved = resolveCountryName(d.properties?.name)
            setHoveredCountry(resolved)
          })
          .on('mouseleave', function (event: any) {
            d3.select(event.currentTarget).attr('fill', '#c8d0d8')
            setHoveredCountry(null)
          })
          .on('click', function (event: any, d: CountryFeature) {
            const resolved = resolveCountryName(d.properties?.name)
            const code = resolved ? nameToCodeMap[resolved] : null
            if (code) router.push(`/country/${code}`)
          })

        // French Guiana label
        const guianaCoords = projection([-53.1, 3.9])
        if (guianaCoords) {
          svg.append('text')
            .attr('x', guianaCoords[0])
            .attr('y', guianaCoords[1])
            .attr('text-anchor', 'middle')
            .attr('font-size', 7)
            .attr('fill', '#888')
            .attr('font-family', 'DM Sans, sans-serif')
            .text('French Guiana (FR)')
        }
      })
      .catch((err: any) => {
        if (err.name !== 'AbortError') {
          console.error('Failed to load map:', err)
          setError('Unable to load map data. Please try again later.')
        }
      })

    return () => controller.abort()
  }, [countries, loading, router, selectedCountry, resolveCountryName, nameToCodeMap])

  // Update fill when selectedCountry changes
  useEffect(() => {
    if (!svgRef.current) return
    d3.select(svgRef.current)
      .selectAll<SVGPathElement, CountryFeature>('path.db')
      .attr('fill', d => {
        const resolved = resolveCountryName(d.properties?.name)
        return resolved === selectedCountry ? '#54ddff' : '#c8d0d8'
      })
  }, [selectedCountry, resolveCountryName])

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#666' }}>Loading countries...</div>
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#dc2626' }}>{error}</div>
  }

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        height: 28,
        marginBottom: '0.75rem',
        textAlign: 'center',
        fontSize: 25,
        color: hoveredCountry ? '#08071b' : '#aaa',
        fontWeight: hoveredCountry ? 500 : 400,
        letterSpacing: '0.03em',
        transition: 'color 0.15s ease',
      }}>
        {hoveredCountry ? `${hoveredCountry} — click to explore` : 'Hover over a country'}
      </div>

      <svg
        ref={svgRef}
        aria-label="Interactive map of European Union member states"
        style={{
          border: '1px solid #ebebeb',
          borderRadius: 12,
          width: '100%',
          height: 'auto',
        }}
      />

      <p style={{
        marginTop: '0.75rem',
        fontSize: 12,
        color: '#bbb',
        textAlign: 'center',
        letterSpacing: '0.05em',
      }}>
        Database countries · Click any country for detailed statistics
      </p>
    </div>
  )
}