import { create } from 'zustand'
import type { TradeEntry, BlotterRow, TradeStatus } from '../types/trade'

// I'm using Zustand here instead of Context because I want state updates
// to be surgical — only the components that care about a specific slice re-render.
// On a real desk with live data coming in, this matters a lot.

interface SystemHealth {
  latencyMs: number
  venueStatus: 'LIVE' | 'DEGRADED' | 'DOWN'
  lastDeployAgo: string
  buildVersion: string
}

interface TradeStore {
  // The currently selected trade (if editing an existing one)
  selectedTradeId: string | null

  // All trades in the blotter
  blotter: BlotterRow[]

  // System health info for the DORA strip at the top
  health: SystemHealth

  // Live rate simulation — ticks every few seconds
  liveRate: number

  // Actions
  setSelectedTrade: (id: string | null) => void
  addTradeToBlotter: (trade: TradeEntry) => void
  updateBlotterStatus: (id: string, status: TradeStatus) => void
  updateLiveRate: (rate: number) => void
  updateHealth: (partial: Partial<SystemHealth>) => void
  copyTradeCallback: ((rate: string, notional: string, repoType: string, execution: string) => void) | null
  setCopyTradeCallback: (fn: ((rate: string, notional: string, repoType: string, execution: string) => void) | null) => void
}

// Some seed data so the blotter isn't empty on first load
const seedBlotter: BlotterRow[] = [
  { id: 'T001', entry: 'SGXGMNN1', status: 'CONFIRMED',       repoType: 'Overnight', rate: '5.31', notional: '50,000,000', settledDate: '09/18/26' },
  { id: 'T002', entry: 'USMGOV23', status: 'SETTLED',         repoType: 'Term',      rate: '5.28', notional: '25,000,000', settledDate: '09/17/26' },
  { id: 'T003', entry: 'JPMBND01', status: 'PENDING_CONFIRM', repoType: 'Open',      rate: '5.35', notional: '75,000,000', settledDate: '09/19/26' },
  { id: 'T004', entry: 'GSACBND2', status: 'CONFIRMED',       repoType: 'Flex',      rate: '5.22', notional: '10,000,000', settledDate: '09/18/26' },
  { id: 'T005', entry: 'BAMLFI09', status: 'NEW',             repoType: 'Overnight', rate: '5.40', notional: '100,000,000', settledDate: '09/20/26' },
]

export const useTradeStore = create<TradeStore>((set) => ({
  selectedTradeId: null,
  blotter: seedBlotter,

  health: {
    latencyMs: 4,
    venueStatus: 'LIVE',
    lastDeployAgo: '2h ago',
    buildVersion: 'v2.4.1',
  },

  liveRate: 5.31,
  copyTradeCallback: null,

  setSelectedTrade: (id) => set({ selectedTradeId: id }),

  addTradeToBlotter: (trade) =>
    set((state) => ({
      blotter: [
        {
          id: trade.id,
          entry: trade.entry,
          status: trade.status,
          repoType: trade.repoType,
          rate: trade.rate,
          notional: trade.notional,
          settledDate: trade.settledDate,
        },
        ...state.blotter,
      ],
    })),

  updateBlotterStatus: (id, status) =>
    set((state) => ({
      blotter: state.blotter.map((row) =>
        row.id === id ? { ...row, status } : row
      ),
    })),

  updateLiveRate: (rate) => set({ liveRate: rate }),

  updateHealth: (partial) =>
    set((state) => ({ health: { ...state.health, ...partial } })),

  setCopyTradeCallback: (fn) => set({ copyTradeCallback: fn }),
}))
