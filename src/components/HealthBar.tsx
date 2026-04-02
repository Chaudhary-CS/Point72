import { memo, useState, useEffect } from 'react'
import { useTradeStore } from '../store/tradeStore'
import { useLiveRate } from '../hooks/useLiveRate'

export const HealthBar = memo(() => {
  const { health } = useTradeStore()
  const liveRate = useLiveRate()
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const tick = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(tick)
  }, [])

  const latencyColor = health.latencyMs > 20 ? '#F05252' : health.latencyMs > 10 ? '#F59E0B' : '#2DD4A0'

  return (
    <div
      className="flex items-center justify-between px-5 py-1.5"
      style={{
        backgroundColor: '#040E1C',
        borderBottom: '1px solid #0D1B2E',
        fontSize: 11,          // was 10px — physically unreadable on most monitors
        fontFamily: 'monospace',
        color: '#6A8AAA',
      }}
    >
      <div className="flex items-center gap-6">
        <span className="flex items-center gap-1.5">
          <span
            className="inline-block w-1.5 h-1.5 rounded-full animate-pulse"
            style={{ backgroundColor: health.venueStatus === 'LIVE' ? '#2DD4A0' : '#F05252' }}
          />
          <span style={{ color: health.venueStatus === 'LIVE' ? '#2DD4A0' : '#F05252', fontWeight: 700 }}>
            {health.venueStatus}
          </span>
        </span>

        <span>
          LAT: <span style={{ color: latencyColor, fontWeight: 600 }}>{health.latencyMs}ms</span>
        </span>

        <span>
          BUILD: <span style={{ color: '#8AAAC4' }}>{health.buildVersion}</span>
        </span>

        <span>DEPLOY: <span style={{ color: '#8AAAC4' }}>{health.lastDeployAgo}</span></span>
      </div>

      <div className="flex items-center gap-6">
        <span className="flex items-center gap-1.5">
          <span className="inline-block w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#C8973F' }} />
          <span style={{ color: '#8AAAC4' }}>SOFR REF</span>
          <span style={{ color: '#C8973F', fontWeight: 700, fontSize: 12 }}>{liveRate.toFixed(4)}%</span>
        </span>

        <span style={{ color: '#5A7898' }}>
          {time.toLocaleTimeString('en-US', { hour12: false })} ET
        </span>
      </div>
    </div>
  )
})
HealthBar.displayName = 'HealthBar'
