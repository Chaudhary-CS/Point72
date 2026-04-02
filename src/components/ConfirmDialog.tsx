import { memo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

// This is the #1 feature traders cite when asked what makes an OMS feel safe to use.
// A misclick on a $50M overnight repo is a career-defining moment — not in a good way.
// Every loved OMS (Fidessa, Flextrade, Anvil) shows a summary before execution.
// I'm keeping it clean: show the numbers that matter, two clear buttons.

interface TradeConfirmData {
  portfolio:   string
  security:    string
  instrument:  string
  repoType:    string
  repoPAT:     string
  rate:        string
  notional:    string
  dailyInterest: string
  settledDate: string
  execution:   string
  onBehalfOf:  string
}

interface Props {
  open: boolean
  data: TradeConfirmData | null
  onConfirm: () => void
  onCancel: () => void
}

function fmt(n: string): string {
  const v = parseFloat(n.replace(/,/g, ''))
  if (isNaN(v)) return n
  return v.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
}

export const ConfirmDialog = memo(({ open, data, onConfirm, onCancel }: Props) => {
  return (
    <AnimatePresence>
      {open && data && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-40"
            style={{ backgroundColor: 'rgba(2, 6, 14, 0.85)' }}
            onClick={onCancel}
          />

          {/* Dialog */}
          <motion.div
            key="dialog"
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            className="fixed z-50 rounded-[4px] overflow-hidden"
            style={{
              top: '50%', left: '50%',
              transform: 'translate(-50%, -50%)',
              width: 460,
              backgroundColor: '#0B1D30',
              border: '1px solid #1C3555',
              boxShadow: '0 24px 64px rgba(0,0,0,0.7)',
            }}
          >
            {/* Header */}
            <div
              className="px-5 py-3 flex items-center justify-between"
              style={{ borderBottom: '1px solid #112640', backgroundColor: '#0E2035' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="text-[9px] font-black tracking-[0.16em] uppercase px-2 py-[3px] rounded-[2px]"
                  style={{ backgroundColor: '#C8973F', color: '#071629' }}
                >
                  Confirm Trade
                </span>
                <span className="text-[11px]" style={{ color: '#4A6070' }}>
                  Review before submission
                </span>
              </div>
              <button
                onClick={onCancel}
                className="text-[16px] leading-none transition-colors"
                style={{ color: '#283E56' }}
                onMouseOver={e => e.currentTarget.style.color = '#C8D8E8'}
                onMouseOut={e => e.currentTarget.style.color = '#283E56'}
              >
                ×
              </button>
            </div>

            {/* Trade summary — the numbers that matter */}
            <div className="px-5 py-4 space-y-3">

              {/* Primary economics — big and clear */}
              <div
                className="rounded-[3px] p-3 flex items-center justify-between"
                style={{ backgroundColor: '#071629', border: '1px solid #112640' }}
              >
                <div>
                  <div className="text-[11px] font-semibold" style={{ color: '#6B8BAA' }}>
                    {data.repoType} {data.repoPAT}
                  </div>
                  <div className="text-[15px] font-black font-mono mt-0.5" style={{ color: '#E8EDF5' }}>
                    {fmt(data.notional)}
                  </div>
                  <div className="text-[10px] mt-0.5" style={{ color: '#4A6070' }}>
                    {data.portfolio} · {data.onBehalfOf}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[11px]" style={{ color: '#6B8BAA' }}>Rate</div>
                  <div className="text-[22px] font-black font-mono" style={{ color: '#C8973F' }}>
                    {data.rate}%
                  </div>
                  <div className="text-[10px]" style={{ color: '#4A6070' }}>
                    Daily int: <span style={{ color: '#C8973F' }}>${data.dailyInterest}</span>
                  </div>
                </div>
              </div>

              {/* Secondary details */}
              <div className="grid gap-y-2" style={{ gridTemplateColumns: '1fr 1fr' }}>
                <SummaryRow label="Security"    value={data.security} />
                <SummaryRow label="Instrument"  value={data.instrument || '—'} />
                <SummaryRow label="Settlement"  value={data.settledDate} />
                <SummaryRow label="Counterparty" value={data.execution.split(' - ')[0]} />
              </div>

              {/* Risk flag if something looks off */}
              {parseFloat(data.notional.replace(/,/g, '')) > 90_000_000 && (
                <div
                  className="flex items-center gap-2 rounded-[3px] px-3 py-2 text-[11px]"
                  style={{ backgroundColor: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', color: '#F59E0B' }}
                >
                  <span>⚠</span>
                  Notional exceeds $90M — large transaction, please verify
                </div>
              )}
            </div>

            {/* Actions */}
            <div
              className="px-5 py-3 flex items-center justify-between"
              style={{ borderTop: '1px solid #112640', backgroundColor: '#0A1828' }}
            >
              <span className="text-[10px]" style={{ color: '#283E56' }}>
                This action cannot be undone after submission
              </span>
              <div className="flex gap-2">
                <button
                  onClick={onCancel}
                  className="px-4 py-1.5 text-[11px] font-semibold rounded-[2px] transition-all duration-150"
                  style={{ border: '1px solid #1C3555', color: '#4A6070', backgroundColor: 'transparent' }}
                  onMouseOver={e => { e.currentTarget.style.borderColor = '#3a5070'; e.currentTarget.style.color = '#6B8BAA' }}
                  onMouseOut={e => { e.currentTarget.style.borderColor = '#1C3555'; e.currentTarget.style.color = '#4A6070' }}
                >
                  GO BACK
                </button>
                <motion.button
                  onClick={onConfirm}
                  whileTap={{ scale: 0.97 }}
                  className="px-6 py-1.5 text-[11px] font-black rounded-[2px]"
                  style={{ backgroundColor: '#C8973F', color: '#071629' }}
                >
                  CONFIRM & SUBMIT
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
})
ConfirmDialog.displayName = 'ConfirmDialog'

// Small label-value pair used in the summary grid
const SummaryRow = memo(({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: '#283E56' }}>{label}</div>
    <div className="text-[11px] font-mono mt-0.5" style={{ color: '#9AAFC4' }}>{value}</div>
  </div>
))
SummaryRow.displayName = 'SummaryRow'
