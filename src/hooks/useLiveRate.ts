import { useEffect } from 'react'
import { useTradeStore } from '../store/tradeStore'

// I'm simulating the kind of live rate feed a real OMS would receive
// from a pricing engine or market data vendor (e.g., Bloomberg B-PIPE).
// In prod this would be a WebSocket connection.
//
// The rate drifts ±0.03 around the current value every 3 seconds —
// realistic for overnight repo during a normal trading session.

export function useLiveRate() {
  const { liveRate, updateLiveRate, updateHealth } = useTradeStore()

  useEffect(() => {
    const tick = setInterval(() => {
      // Small random walk, clamped to a realistic range
      const drift = (Math.random() - 0.5) * 0.06
      const next = Math.max(4.5, Math.min(6.5, liveRate + drift))
      updateLiveRate(parseFloat(next.toFixed(4)))

      // Also simulate latency ticking — looks alive
      const latency = Math.floor(Math.random() * 8) + 2
      updateHealth({ latencyMs: latency })
    }, 3000)

    return () => clearInterval(tick)
  }, [liveRate, updateLiveRate, updateHealth])

  return liveRate
}
