import { memo, useState, useRef, useEffect, useCallback } from 'react'

// Rodrigo specifically called out that security code dropdowns should be
// "searchable and highly performant" — a plain <select> doesn't cut it
// when there are thousands of CUSIPs on a real security master.
// This is a lightweight combobox — no extra library, just refs and state.

interface Security {
  code: string
  instrument: string
  issuer: string
  coupon: string
  maturity: string
}

// Mock security master — in prod this would be a debounced API call
// to a security master service (Bloomberg, DTCC, or internal)
const SECURITIES: Security[] = [
  { code: 'SGXGMNN1', instrument: 'AA: 5.5 04/26',      issuer: 'US TREASURY',     coupon: '5.500', maturity: '04/2026' },
  { code: 'USMGOV23', instrument: 'US GOVT 4.75 11/25', issuer: 'US TREASURY',     coupon: '4.750', maturity: '11/2025' },
  { code: 'JPMBND01', instrument: 'JPM 5.00 03/27',     issuer: 'JP MORGAN',       coupon: '5.000', maturity: '03/2027' },
  { code: 'GSACBND2', instrument: 'GS 4.875 07/26',     issuer: 'GOLDMAN SACHS',   coupon: '4.875', maturity: '07/2026' },
  { code: 'BAMLFI09', instrument: 'BAML 5.125 09/28',   issuer: 'BANK OF AMERICA', coupon: '5.125', maturity: '09/2028' },
  { code: 'CITI0031', instrument: 'C 5.25 01/27',       issuer: 'CITIGROUP',       coupon: '5.250', maturity: '01/2027' },
  { code: 'DBBND007', instrument: 'DB 4.5 06/26',       issuer: 'DEUTSCHE BANK',   coupon: '4.500', maturity: '06/2026' },
  { code: 'BARCAP12', instrument: 'BCS 5.0 08/27',      issuer: 'BARCLAYS',        coupon: '5.000', maturity: '08/2027' },
]

interface Props {
  value: string
  onChange: (code: string) => void
  hasError: boolean
}

export const SecuritySearch = memo(({ value, onChange, hasError }: Props) => {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const [highlighted, setHighlighted] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef  = useRef<HTMLDivElement>(null)

  // Filter on both code and issuer name so traders can search either way
  const filtered = SECURITIES.filter(s =>
    !query ||
    s.code.toUpperCase().includes(query.toUpperCase()) ||
    s.issuer.toUpperCase().includes(query.toUpperCase()) ||
    s.instrument.toUpperCase().includes(query.toUpperCase())
  )

  const select = useCallback((sec: Security) => {
    setQuery(sec.code)
    onChange(sec.code)
    setOpen(false)
  }, [onChange])

  // Keyboard nav — traders keep their hands on the keyboard
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter')) {
      setOpen(true)
      return
    }
    if (e.key === 'ArrowDown') {
      setHighlighted(h => Math.min(h + 1, filtered.length - 1))
    } else if (e.key === 'ArrowUp') {
      setHighlighted(h => Math.max(h - 1, 0))
    } else if (e.key === 'Enter' && filtered[highlighted]) {
      select(filtered[highlighted])
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }, [open, filtered, highlighted, select])

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!inputRef.current?.closest('[data-security-search]')?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Scroll highlighted item into view
  useEffect(() => {
    const item = listRef.current?.children[highlighted] as HTMLElement
    item?.scrollIntoView({ block: 'nearest' })
  }, [highlighted])

  const borderColor = hasError ? '#F05252' : open ? '#C8973F' : '#1C3555'
  const shadow = open ? '0 0 0 2px rgba(200,151,63,0.1)' : 'none'

  return (
    <div className="relative" data-security-search>
      <input
        ref={inputRef}
        value={query}
        onChange={e => {
          setQuery(e.target.value)
          setOpen(true)
          setHighlighted(0)
          if (!e.target.value) onChange('')
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder="Search code or issuer..."
        autoComplete="off"
        spellCheck={false}
        className="w-full h-[30px] px-2 pr-6 text-[12px] font-mono rounded-[2px] outline-none transition-all duration-150"
        style={{
          border: `1px solid ${borderColor}`,
          backgroundColor: '#081828',
          color: '#C8D8E8',
          boxShadow: shadow,
        }}
      />
      {/* Chevron */}
      <span
        className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none transition-transform duration-150"
        style={{ color: '#3a5070', transform: `translateY(-50%) rotate(${open ? '180deg' : '0deg'})` }}
      >
        <svg width="8" height="5" viewBox="0 0 8 5" fill="none">
          <path d="M1 1l3 3 3-3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      </span>

      {/* Dropdown */}
      {open && filtered.length > 0 && (
        <div
          ref={listRef}
          className="absolute z-50 left-0 right-0 top-full mt-0.5 overflow-y-auto rounded-[2px]"
          style={{
            backgroundColor: '#0B1F3A',
            border: '1px solid #1A3456',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6)',
            maxHeight: 220,
          }}
        >
          {filtered.map((sec, i) => (
            <div
              key={sec.code}
              onMouseDown={() => select(sec)}
              onMouseEnter={() => setHighlighted(i)}
              className="px-2 py-1.5 cursor-pointer flex items-center justify-between gap-3"
              style={{
                backgroundColor: i === highlighted ? '#1A3456' : 'transparent',
                borderBottom: '1px solid rgba(26,52,86,0.4)',
              }}
            >
              <div>
                <span className="text-[11px] font-mono font-semibold" style={{ color: '#E8EDF5' }}>
                  {sec.code}
                </span>
                <span className="text-[10px] ml-2" style={{ color: '#4A6070' }}>
                  {sec.instrument}
                </span>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] font-mono" style={{ color: '#C8973F' }}>
                  {sec.coupon}%
                </span>
                <span className="text-[9px] ml-1.5" style={{ color: '#283E56' }}>
                  {sec.maturity}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* No results */}
      {open && filtered.length === 0 && (
        <div
          className="absolute z-50 left-0 right-0 top-full mt-0.5 px-3 py-2 rounded-[2px] text-[11px]"
          style={{ backgroundColor: '#0B1F3A', border: '1px solid #1A3456', color: '#3a5070' }}
        >
          No securities match "{query}"
        </div>
      )}
    </div>
  )
})
SecuritySearch.displayName = 'SecuritySearch'
