import { useState, useCallback } from 'react'
import { HealthBar } from './components/HealthBar'
import { TradeBlotter } from './components/TradeBlotter'
import { TradeEntryForm } from './components/TradeEntryForm'

export default function App() {
  const [lastSubmittedId, setLastSubmittedId] = useState<string | null>(null)

  const handleSubmitSuccess = useCallback((id: string) => {
    setLastSubmittedId(id)
  }, [])

  return (
    <>
    <div className="flex flex-col h-screen overflow-hidden" style={{ backgroundColor: '#03080F' }}>

      {/* ── TOP BAR ─────────────────────────────────────────────── */}
      <div style={{ backgroundColor: '#071629', borderBottom: '1px solid #112240' }}>

        <div className="flex items-center justify-between px-5 py-3">
          <div className="flex items-center gap-3">

            {/* Point72 wordmark */}
            <div className="flex items-center">
              <span className="text-[17px] font-black tracking-tighter" style={{ color: '#C8973F' }}>Point</span>
              <span className="text-[17px] font-black tracking-tighter" style={{ color: '#E8EDF5' }}>72</span>
            </div>

            <div className="w-px h-5 mx-1" style={{ backgroundColor: '#1A3456' }} />

            {/* Treasury Tech badge — bumped from 9px, was unreadable */}
            <span
              className="text-[11px] font-bold tracking-[0.15em] uppercase px-2.5 py-1 rounded-sm"
              style={{
                backgroundColor: 'rgba(200,151,63,0.12)',
                color: '#C8973F',
                border: '1px solid rgba(200,151,63,0.25)',
              }}
            >
              Treasury Tech
            </span>

            <span className="text-[13px] font-semibold" style={{ color: '#9AAFC4' }}>
              Repo Trading Screen
            </span>

            <span
              className="text-[11px] px-2.5 py-0.5 rounded-sm font-mono"
              style={{ backgroundColor: '#0D1B2E', color: '#6A8AAA', border: '1px solid #1A3456' }}
            >
              NEW TRADE ENTRY
            </span>
          </div>

          {/* Right — last submitted + region */}
          <div className="flex items-center gap-5 text-[11px]" style={{ color: '#6A8AAA' }}>
            {lastSubmittedId && (
              <span className="flex items-center gap-1.5 font-mono" style={{ color: '#2DD4A0' }}>
                <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4A0]" />
                Last: {lastSubmittedId}
              </span>
            )}
            <span>Fixed Income Financing</span>
            <span className="font-semibold" style={{ color: '#5A7898' }}>US · EMEA · APAC</span>
          </div>
        </div>

        <HealthBar />
      </div>

      {/* ── MAIN AREA ───────────────────────────────────────────── */}
      <div className="flex flex-1 overflow-hidden">

        <TradeBlotter />

        {/* Right panel — form fills 100% of remaining width */}
        <div className="flex flex-col flex-1 overflow-hidden min-w-0">

          {/* Sub-header — bumped text sizes, was 10px */}
          <div
            className="flex items-center justify-between px-5 py-2"
            style={{ backgroundColor: '#071629', borderBottom: '1px solid #0D1B2E' }}
          >
            <div className="flex items-center gap-3 text-[11px]" style={{ color: '#6A8AAA' }}>
              <span>Fixed Income Financing</span>
              <span style={{ color: '#2A4060' }}>·</span>
              <span>Repo / Securities Lending / Margin</span>
            </div>
            <span className="text-[11px]" style={{ color: '#5A7898' }}>
              Tab to navigate · <span style={{ color: '#C8973F' }}>*</span> required
            </span>
          </div>

          <TradeEntryForm onSubmitSuccess={handleSubmitSuccess} />
        </div>
      </div>
    </div>

    <div
      className="fixed bottom-3 right-4 text-[10px] font-mono opacity-25 hover:opacity-80 transition-opacity duration-300 select-none pointer-events-none"
      style={{ color: '#C8973F', letterSpacing: '0.05em' }}
    >
      Built by Kartik Chaudhary · Point72 Treasury Tech MVP
    </div>
    </>
  )
}
