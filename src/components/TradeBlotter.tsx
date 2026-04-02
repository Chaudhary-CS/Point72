import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTradeStore } from '../store/tradeStore'
import type { TradeStatus } from '../types/trade'

// Traders always display notional abbreviated — 50M not 50,000,000
function fmtNotional(raw: string): string {
  const n = parseFloat(raw.replace(/,/g, ''))
  if (isNaN(n)) return raw
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`
  if (n >= 1_000_000)     return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`
  if (n >= 1_000)         return `${(n / 1_000).toFixed(0)}K`
  return raw
}

const statusConfig: Record<TradeStatus, { label: string; bg: string; text: string }> = {
  NEW:             { label: 'NEW',  bg: 'rgba(59,130,246,0.15)',  text: '#60A5FA' },
  PENDING_CONFIRM: { label: 'PEND', bg: 'rgba(245,158,11,0.15)',  text: '#FBBF24' },
  CONFIRMED:       { label: 'CONF', bg: 'rgba(45,212,160,0.15)',  text: '#2DD4A0' },
  SETTLED:         { label: 'SETT', bg: 'rgba(122,143,168,0.10)', text: '#4A6070' },
  CANCELLED:       { label: 'CNCL', bg: 'rgba(240,82,82,0.12)',   text: '#F05252' },
}

export const TradeBlotter = memo(() => {
  const { blotter, selectedTradeId, setSelectedTrade, copyTradeCallback } = useTradeStore()

  const activeCount = blotter.filter(r => r.status !== 'CANCELLED' && r.status !== 'SETTLED').length

  return (
    <div
      className="flex flex-col h-full select-none"
      style={{ width: 248, minWidth: 248, borderRight: '1px solid #112240', backgroundColor: '#071629' }}
    >
      {/* Header */}
      <div
        className="px-3 pt-3 pb-2"
        style={{ borderBottom: '1px solid #112240' }}
      >
        <div className="flex items-baseline justify-between">
          <span className="text-[11px] font-black tracking-widest uppercase" style={{ color: '#C8973F' }}>
            Blotter
          </span>
          <span className="text-[10px] font-mono" style={{ color: '#5A7898' }}>
            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
          </span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-[11px] font-semibold" style={{ color: '#E8EDF5' }}>
            {blotter.length}
          </span>
          <span className="text-[10px]" style={{ color: '#3a5070' }}>trades</span>
          <span className="text-[10px] ml-auto" style={{ color: '#2DD4A0' }}>
            {activeCount} active
          </span>
        </div>
      </div>

      {/* Column headers */}
      <div
          className="grid px-3 py-1.5 text-[10px] font-bold tracking-widest uppercase"
        style={{
          gridTemplateColumns: '1fr 44px 40px',
          borderBottom: '1px solid #0D1B2E',
          color: '#6A8AAA',
          backgroundColor: '#071629',
        }}
      >
        <span>Entry</span>
        <span className="text-right">Rate</span>
        <span className="text-right">St.</span>
      </div>

      {/* Rows */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence initial={false}>
          {blotter.map((row, i) => {
            const isSelected = row.id === selectedTradeId
            const cfg = statusConfig[row.status]

            return (
              <motion.div
                key={row.id}
                initial={i === 0 ? { opacity: 0, x: -10 } : false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.2 }}
                onClick={() => setSelectedTrade(isSelected ? null : row.id)}
                className="grid px-3 py-2.5 cursor-pointer transition-colors duration-100 group"
                style={{
                  gridTemplateColumns: '1fr 44px 40px',
                  borderBottom: '1px solid rgba(17,34,64,0.6)',
                  backgroundColor: isSelected ? '#0D1B2E' : 'transparent',
                  borderLeft: isSelected ? '2px solid #C8973F' : '2px solid transparent',
                }}
              >
                <div>
                  <div
                    className="text-[12px] font-mono font-semibold"
                    style={{ color: isSelected ? '#E8EDF5' : '#9AAFC4' }}
                  >
                    {row.entry}
                  </div>
                  <div className="text-[10px] mt-0.5 flex items-center gap-1.5" style={{ color: '#5A7898' }}>
                    <span>{row.repoType}</span>
                    <span style={{ color: '#2A4060' }}>·</span>
                    <span style={{ color: '#7A9AB8' }}>{fmtNotional(row.notional)}</span>
                  </div>
                </div>

                <div
                  className="text-[12px] font-mono text-right self-center"
                  style={{ color: '#C8973F' }}
                >
                  {row.rate}
                </div>

                <div className="flex flex-col items-end gap-1">
                  <span
                    className="text-[8px] font-bold px-1.5 py-[2px] rounded-sm"
                    style={{ backgroundColor: cfg.bg, color: cfg.text }}
                  >
                    {cfg.label}
                  </span>
                  {/* Copy last trade — one of the most-requested features in OMS UX research */}
                  {copyTradeCallback && (
                    <button
                      onClick={e => {
                        e.stopPropagation()
                        copyTradeCallback(row.rate, row.notional, row.repoType, '')
                      }}
                      className="text-[9px] opacity-0 group-hover:opacity-100 transition-all duration-150 font-bold px-1.5 py-[1px] rounded-[2px]"
                      style={{ color: '#D4A84A', backgroundColor: 'rgba(212,168,74,0.12)', border: '1px solid rgba(212,168,74,0.2)' }}
                      title="Copy this trade into the form"
                    >
                      COPY
                    </button>
                  )}
                </div>
              </motion.div>
            )
          })}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <div
        className="px-3 py-2 text-[9px] font-mono"
        style={{ borderTop: '1px solid #112240', color: '#4A6888' }}
      >
        <div className="flex justify-between">
          <span>US / EMEA / APAC</span>
          <span style={{ color: '#1A3456' }}>FIF</span>
        </div>
      </div>
    </div>
  )
})
TradeBlotter.displayName = 'TradeBlotter'
