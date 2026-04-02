// These are the actual fields from a repo OMS entry form.
// I modeled this closely from the Point72 "New Trade Entry" screen
// that was shown during the interview — keeping the same fields,
// just organizing them into logical groups.

// Keeping all enum types as plain strings in the form data so Zod + RHF don't fight
// over assignability. The narrower union types are still useful in store/blotter.
export type RepoType = 'Overnight' | 'Open' | 'Term' | 'Flex'
export type TradeSource = 'Bloomberg' | 'Voice' | 'E-RFQ' | 'edit1'
export type SettlementType = 'Default' | 'DVP' | 'FOP' | 'Bilateral'
export type RepoPATType = 'Repo' | 'Reverse Repo' | 'Buy-Sell Back' | 'Sell-Buy Back'
export type CurrencyType = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CHF'

export interface TradeFormData {
  portfolio:      string
  entry:          string
  securityCode:   string
  instrument:     string
  ccy:            string
  repoType:       string
  repoPAT:        string
  rate:           string
  notional:       string
  net:            string
  amount:         string
  product:        string
  issueParFactor: string
  fbDate:         string
  maturityDate:   string
  settledDate:    string
  offDate:        string
  settlement:     string
  onBehalfOf:     string
  tradeSource:    string
  execution:      string
  scanAmount:     string
  dailyInterest:  string
  interest:       string
  endAmount:      string
  comment:        string
}

// Trade lifecycle — this matters to Rodrigo because he owns the full lifecycle,
// not just the entry screen
export type TradeStatus =
  | 'NEW'
  | 'PENDING_CONFIRM'
  | 'CONFIRMED'
  | 'SETTLED'
  | 'CANCELLED'

export interface TradeEntry extends TradeFormData {
  id: string
  status: TradeStatus
  submittedAt: string
}

// For the blotter table on the left — mirrors what the screenshot showed
export interface BlotterRow {
  id: string
  entry: string
  status: TradeStatus
  repoType: string
  rate: string
  notional: string
  settledDate: string
}
