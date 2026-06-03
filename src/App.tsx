import { useEffect, useState } from 'react'
import './App.css'

type ExoplanetRecord = {
  pl_hostname?: string
  pl_discmethod?: string
  pl_facility?: string
  rowupdate?: string
  [key: string]: unknown
}

type QueryState = {
  discoveryYear: string
  discoveryMethod: string
  hostName: string
  discoveryFacility: string
}

type QueryFieldConfig = {
  key: keyof QueryState
  label: string
  helper: string
  options: string[]
  placeholder: string
}

function traceConnection(stage: string, details?: string) {
  const message = details ? `[frontend] ${stage}: ${details}` : `[frontend] ${stage}`
  console.info(message)
}

function buildApiUrl(path: string) {
  return path
}

const queryFieldConfigs: QueryFieldConfig[] = [
  {
    key: 'hostName',
    label: 'Host name',
    helper: 'Type to narrow the list, then pick the exact host name.',
    options: [],
    placeholder: 'Search host names',
  },
  {
    key: 'discoveryYear',
    label: 'Year of discovery',
    helper: 'Filter by the year the planet was discovered.',
    options: [],
    placeholder: 'Search years',
  },
  {
    key: 'discoveryMethod',
    label: 'Discovery method',
    helper: 'Filter by discovery technique.',
    options: [],
    placeholder: 'Search methods',
  },
  {
    key: 'discoveryFacility',
    label: 'Discovery facility',
    helper: 'Filter by the observing facility.',
    options: [],
    placeholder: 'Search facilities',
  },
]

const initialQueryState: QueryState = {
  discoveryYear: '',
  discoveryMethod: '',
  hostName: '',
  discoveryFacility: '',
}

const resultColumns = [
  { key: 'discoveryYear', label: 'Year of discovery' },
  { key: 'discoveryMethod', label: 'Discovery method' },
  { key: 'hostName', label: 'Host name' },
  { key: 'discoveryFacility', label: 'Discovery facility' },
] as const

const fallbackResults: ExoplanetRecord[] = [
  {
    pl_hostname: '11 Com',
    pl_discmethod: 'Radial Velocity',
    pl_facility: 'Xinglong Station',
    rowupdate: '2014-05-14',
  },
  {
    pl_hostname: 'Kepler-10',
    pl_discmethod: 'Transit',
    pl_facility: 'Kepler',
    rowupdate: '2011-02-01',
  },
  {
    pl_hostname: 'TRAPPIST-1',
    pl_discmethod: 'Transit',
    pl_facility: 'La Silla Observatory',
    rowupdate: '2016-05-02',
  },
]

function getYear(value?: string) {
  return value ? value.slice(0, 4) : ''
}

function normalizeValue(value: string) {
  return value.trim().toLowerCase()
}

function matchesQuery(record: ExoplanetRecord, query: QueryState) {
  const recordYear = getYear(typeof record.rowupdate === 'string' ? record.rowupdate : undefined)
  const recordMethod = typeof record.pl_discmethod === 'string' ? record.pl_discmethod : ''
  const recordHost = typeof record.pl_hostname === 'string' ? record.pl_hostname : ''
  const recordFacility = typeof record.pl_facility === 'string' ? record.pl_facility : ''

  return (
    (!query.discoveryYear || normalizeValue(recordYear) === normalizeValue(query.discoveryYear)) &&
    (!query.discoveryMethod || normalizeValue(recordMethod) === normalizeValue(query.discoveryMethod)) &&
    (!query.hostName || normalizeValue(recordHost) === normalizeValue(query.hostName)) &&
    (!query.discoveryFacility || normalizeValue(recordFacility) === normalizeValue(query.discoveryFacility))
  )
}

function createOptionSets(records: ExoplanetRecord[]) {
  const years = new Set<string>()
  const methods = new Set<string>()
  const hosts = new Set<string>()
  const facilities = new Set<string>()

  records.forEach((record) => {
    const rowupdate = typeof record.rowupdate === 'string' ? record.rowupdate : ''
    const method = typeof record.pl_discmethod === 'string' ? record.pl_discmethod : ''
    const host = typeof record.pl_hostname === 'string' ? record.pl_hostname : ''
    const facility = typeof record.pl_facility === 'string' ? record.pl_facility : ''

    if (rowupdate) {
      years.add(getYear(rowupdate))
    }

    if (method) {
      methods.add(method)
    }

    if (host) {
      hosts.add(host)
    }

    if (facility) {
      facilities.add(facility)
    }
  })

  return {
    discoveryYear: [...years].filter(Boolean).sort((left, right) => Number(right) - Number(left)),
    discoveryMethod: [...methods].sort((left, right) => left.localeCompare(right)),
    hostName: [...hosts].sort((left, right) => left.localeCompare(right)),
    discoveryFacility: [...facilities].sort((left, right) => left.localeCompare(right)),
  }
}

type FilterOptionsResponse = {
  pl_facility?: string[]
  pl_discmethod?: string[]
  pl_hostname?: string[]
  rowupdate?: string[]
}

function createOptionSetsFromFilterOptions(response: FilterOptionsResponse) {
  const years = (response.rowupdate ?? [])
    .map((value) => getYear(value))
    .filter(Boolean)
    .sort((left, right) => Number(right) - Number(left))

  return {
    discoveryYear: [...new Set(years)],
    discoveryMethod: [...new Set(response.pl_discmethod ?? [])].sort((left, right) =>
      left.localeCompare(right),
    ),
    hostName: [...new Set(response.pl_hostname ?? [])].sort((left, right) =>
      left.localeCompare(right),
    ),
    discoveryFacility: [...new Set(response.pl_facility ?? [])].sort((left, right) =>
      left.localeCompare(right),
    ),
  }
}

function App() {
  const [query, setQuery] = useState<QueryState>(initialQueryState)
  const [drafts, setDrafts] = useState<QueryState>(initialQueryState)
  const [results, setResults] = useState<ExoplanetRecord[]>([])
  const [optionSets, setOptionSets] = useState({
    discoveryYear: [] as string[],
    discoveryMethod: [] as string[],
    hostName: [] as string[],
    discoveryFacility: [] as string[],
  })
  const [hasSearched, setHasSearched] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [apiNotice, setApiNotice] = useState('')

  useEffect(() => {
    traceConnection('boot', 'bundle loaded with same-origin API routing')
  }, [])

  const filteredOptions = (field: keyof QueryState) => {
    const searchTerm = drafts[field].trim().toLowerCase()
    const options = optionSets[field]

    if (!searchTerm) {
      return options.slice(0, 12)
    }

    return options.filter((option) => option.toLowerCase().includes(searchTerm)).slice(0, 12)
  }

  const commitFieldValue = (field: keyof QueryState) => {
    const searchTerm = drafts[field].trim()

    if (!searchTerm) {
      setQuery((current) => ({ ...current, [field]: '' }))
      setDrafts((current) => ({ ...current, [field]: '' }))
      return
    }

    const match = optionSets[field].find((option) => option.toLowerCase() === searchTerm.toLowerCase())

    setQuery((current) => ({ ...current, [field]: match ?? '' }))
    setDrafts((current) => ({ ...current, [field]: match ?? searchTerm }))
  }

  const selectFieldValue = (field: keyof QueryState, value: string) => {
    setQuery((current) => ({ ...current, [field]: value }))
    setDrafts((current) => ({ ...current, [field]: value }))
    if (error) {
      setError('')
    }
  }

  const buildFilterUrl = (nextQuery: QueryState) => {
    const searchParams = new URLSearchParams()

    if (nextQuery.discoveryYear) {
      searchParams.set('rowupdate', nextQuery.discoveryYear)
    }

    if (nextQuery.discoveryMethod) {
      searchParams.set('pl_discmethod', nextQuery.discoveryMethod)
    }

    if (nextQuery.hostName) {
      searchParams.set('pl_hostname', nextQuery.hostName)
    }

    if (nextQuery.discoveryFacility) {
      searchParams.set('pl_facility', nextQuery.discoveryFacility)
    }

    const queryString = searchParams.toString()

    return `${buildApiUrl('/exoplanets/filter')}${queryString ? `?${queryString}` : ''}`
  }

  useEffect(() => {
    let cancelled = false

    const loadOptions = async () => {
      traceConnection('filter options request', buildApiUrl('/exoplanets/filter-options'))
      try {
        const response = await fetch(buildApiUrl('/exoplanets/filter-options'), {
          headers: {
            Accept: 'application/json',
          },
        })

        traceConnection('filter options response', `status ${response.status}`)

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`)
        }

        const data = (await response.json()) as FilterOptionsResponse
        if (!cancelled && data && typeof data === 'object') {
          const nextOptions = createOptionSetsFromFilterOptions(data)
          setOptionSets(nextOptions)
          traceConnection('filter options ready', 'dropdown values populated')
        }
      } catch {
        if (!cancelled) {
          setOptionSets(createOptionSets(fallbackResults))
          traceConnection('filter options fallback', 'sample options loaded after request failure')
        }
      }
    }

    void loadOptions()

    return () => {
      cancelled = true
    }
  }, [])

  const handleSearch = async () => {
    const committedQuery = { ...query }

    ;(Object.keys(committedQuery) as Array<keyof QueryState>).forEach((field) => {
      const searchTerm = drafts[field].trim()
      if (!searchTerm) {
        committedQuery[field] = ''
        return
      }

      const match = optionSets[field].find(
        (option) => option.toLowerCase() === searchTerm.toLowerCase(),
      )

      committedQuery[field] = match ?? ''
    })

    setQuery(committedQuery)
    setDrafts(committedQuery)
    setHasSearched(true)

    if (!Object.values(committedQuery).some((value) => value.trim() !== '')) {
      setResults([])
      setError('Select at least one query value before searching.')
      return
    }

    setLoading(true)
    setError('')
    setApiNotice('')

    traceConnection('search request', buildFilterUrl(committedQuery))

    try {
      const response = await fetch(buildFilterUrl(committedQuery), {
        headers: {
          Accept: 'application/json',
        },
      })

      traceConnection('search response', `status ${response.status}`)

      if (!response.ok) {
        throw new Error(`Request failed with status ${response.status}`)
      }

      const data = (await response.json()) as ExoplanetRecord[]
      const nextResults = Array.isArray(data)
        ? data.filter((record) => matchesQuery(record, committedQuery))
        : []
      setResults(nextResults)
      traceConnection('search complete', `rendered ${nextResults.length} record(s)`)
    } catch (searchError) {
      const fallbackMatches = fallbackResults.filter((record) => matchesQuery(record, committedQuery))
      setResults(fallbackMatches)
      const fallbackMessage = searchError instanceof Error ? searchError.message : 'unknown error'
      setApiNotice(
        `The API request failed (${fallbackMessage}), so sample exoplanet data was used for this search.`,
      )
      traceConnection('search fallback', fallbackMessage)
    } finally {
      setLoading(false)
    }
  }

  const handleClear = () => {
    setQuery(initialQueryState)
    setDrafts(initialQueryState)
    setResults([])
    setHasSearched(false)
    setLoading(false)
    setError('')
    setApiNotice('')
    traceConnection('clear', 'query state reset')
  }

  const tableRows = results.map((record) => ({
    discoveryYear: getYear(typeof record.rowupdate === 'string' ? record.rowupdate : undefined),
    discoveryMethod: typeof record.pl_discmethod === 'string' ? record.pl_discmethod : '—',
    hostName: typeof record.pl_hostname === 'string' ? record.pl_hostname : '—',
    discoveryFacility: typeof record.pl_facility === 'string' ? record.pl_facility : '—',
  }))

  return (
    <main className="page-shell">
      <section className="hero-panel">
        <div className="hero-copy">
          <p className="eyebrow">Exoplanet explorer</p>
          <h1>Search the catalog by discovery details</h1>
          <p className="lead">
            Filter exoplanets by discovery year, discovery method, host name, and discovery
            facility, then review the matching records in a compact results table.
          </p>
          <div className="hero-badges" aria-hidden="true">
            <span>4 filters</span>
            <span>1-click clear</span>
            <span>Query match only</span>
          </div>
        </div>

        <form
          className="query-panel"
          onSubmit={(event) => {
            event.preventDefault()
            void handleSearch()
          }}
        >
          <div className="panel-header">
            <h2>Query input</h2>
            <p>Select one or more fields, then search for matching exoplanets.</p>
          </div>

          <div className="field-stack">
            {(() => {
              const hostField = queryFieldConfigs[0]

              return (
                <label className="field combo-field combo-field--top" key={hostField.key}>
                  <span>{hostField.label}</span>
                  <p className="field-helper">{hostField.helper}</p>
                  <input
                    className="combo-input"
                    type="text"
                    value={drafts[hostField.key]}
                    placeholder={hostField.placeholder}
                    autoComplete="off"
                    onChange={(event) => {
                      const nextValue = event.target.value
                      setDrafts((current) => ({ ...current, [hostField.key]: nextValue }))
                      if (nextValue === '') {
                        setQuery((current) => ({ ...current, [hostField.key]: '' }))
                      }
                    }}
                    onBlur={() => commitFieldValue(hostField.key)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        commitFieldValue(hostField.key)
                      }
                    }}
                  />

                  {drafts[hostField.key].trim() && filteredOptions(hostField.key).length > 0 ? (
                    <div className="suggestions" role="listbox" aria-label={`${hostField.label} suggestions`}>
                      {filteredOptions(hostField.key).map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={`suggestion ${query[hostField.key] === option ? 'suggestion--selected' : ''}`}
                          onMouseDown={(event) => {
                            event.preventDefault()
                            selectFieldValue(hostField.key, option)
                          }}
                        >
                          {option}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </label>
              )
            })()}

            <div className="filters-row">
              {queryFieldConfigs.slice(1).map((field) => {
                const options = filteredOptions(field.key)

                return (
                  <label className="field combo-field" key={field.key}>
                    <span>{field.label}</span>
                    <p className="field-helper">{field.helper}</p>
                    <input
                      className="combo-input"
                      type="text"
                      value={drafts[field.key]}
                      placeholder={field.placeholder}
                      autoComplete="off"
                      onChange={(event) => {
                        const nextValue = event.target.value
                        setDrafts((current) => ({ ...current, [field.key]: nextValue }))
                        if (nextValue === '') {
                          setQuery((current) => ({ ...current, [field.key]: '' }))
                        }
                      }}
                      onBlur={() => commitFieldValue(field.key)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          commitFieldValue(field.key)
                        }
                      }}
                    />

                    {drafts[field.key].trim() && options.length > 0 ? (
                      <div className="suggestions" role="listbox" aria-label={`${field.label} suggestions`}>
                        {options.map((option) => (
                          <button
                            key={option}
                            type="button"
                            className={`suggestion ${query[field.key] === option ? 'suggestion--selected' : ''}`}
                            onMouseDown={(event) => {
                              event.preventDefault()
                              selectFieldValue(field.key, option)
                            }}
                          >
                            {option}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </label>
                )
              })}
            </div>
          </div>

          <div className="panel-actions">
            <button type="button" className="secondary-button" onClick={handleClear}>
              Clear
            </button>
            <button type="submit" className="primary-button" disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>

          {error ? <p className="status-message error">{error}</p> : null}
          {apiNotice ? <p className="status-message notice">{apiNotice}</p> : null}
        </form>
      </section>

      <section className="results-panel" aria-live="polite">
        <div className="panel-header results-header">
          <div>
            <h2>Results</h2>
            <p>
              {hasSearched
                ? `${tableRows.length} matching record${tableRows.length === 1 ? '' : 's'}`
                : 'Run a search to see matching exoplanets.'}
            </p>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {resultColumns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.length > 0 ? (
                tableRows.map((row, index) => (
                  <tr key={`${row.hostName}-${row.discoveryMethod}-${index}`}>
                    <td>{row.discoveryYear || '—'}</td>
                    <td>{row.discoveryMethod}</td>
                    <td>{row.hostName}</td>
                    <td>{row.discoveryFacility}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="empty-state">
                    {hasSearched
                      ? 'No exoplanets matched the selected query values.'
                      : 'No results yet. Use the query panel above to search the catalog.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}

export default App
