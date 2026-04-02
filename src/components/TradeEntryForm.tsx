import { memo, useCallback, useMemo, useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { motion, AnimatePresence } from 'framer-motion'
import { SecuritySearch } from './SecuritySearch'
import { ConfirmDialog } from './ConfirmDialog'
import { Tooltip } from './Tooltip'
import { useTradeStore } from '../store/tradeStore'
import type { TradeFormData } from '../types/trade'

const tradeSchema = z.object({
  portfolio: z.string().min(1, 'Required'), entry: z.string().min(1, 'Required'),
  securityCode: z.string().min(1, 'Required'), instrument: z.string(),
  ccy: z.string().min(1, 'Required'), repoType: z.string().min(1, 'Required'),
  repoPAT: z.string().min(1, 'Required'), rate: z.string().min(1, 'Required'),
  notional: z.string().min(1, 'Required'), net: z.string(), amount: z.string(),
  product: z.string().min(1, 'Required'), issueParFactor: z.string(),
  fbDate: z.string().min(1, 'Required'), maturityDate: z.string().min(1, 'Required'),
  settledDate: z.string().min(1, 'Required'), offDate: z.string(),
  settlement: z.string().min(1, 'Required'), onBehalfOf: z.string().min(1, 'Required'),
  tradeSource: z.string().min(1, 'Required'), execution: z.string().min(1, 'Required'),
  scanAmount: z.string(), dailyInterest: z.string(), interest: z.string(),
  endAmount: z.string(), comment: z.string(),
})
type FormValues = z.infer<typeof tradeSchema>

const securityMaster: Record<string, string> = {
  SGXGMNN1: 'AA: 5.5 04/26',   USMGOV23: 'US GOVT 4.75 11/25',
  JPMBND01: 'JPM 5.00 03/27',  GSACBND2: 'GS 4.875 07/26',
  BAMLFI09: 'BAML 5.125 09/28', CITI0031: 'C 5.25 01/27',
  DBBND007: 'DB 4.5 06/26',    BARCAP12: 'BCS 5.0 08/27',
}

const executionOptions = [
  'JP Morgan Fixed Income - NG0001', 'Goldman Sachs Repo Desk - GS0042',
  'Bank of America - BA0017',        'Citi Fixed Income - CF0031',
  'Deutsche Bank - DB0009',          'Barclays Capital - BC0055',
]

interface Props { onSubmitSuccess: (id: string) => void }

export const TradeEntryForm = memo(({ onSubmitSuccess }: Props) => {
  const { addTradeToBlotter, liveRate, setCopyTradeCallback } = useTradeStore()
  const [submitState, setSubmitState] = useState<'idle' | 'submitting' | 'success'>('idle')
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const today    = new Date().toISOString().slice(0, 10)
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10)

  const defaultValues: FormValues = useMemo(() => ({
    portfolio: '', entry: '', securityCode: '', instrument: '',
    ccy: 'USD', repoType: 'Overnight', repoPAT: 'Repo',
    rate: liveRate.toFixed(4), notional: '', net: '0.00', amount: '',
    product: '1', issueParFactor: '1',
    fbDate: today, maturityDate: tomorrow, settledDate: tomorrow, offDate: '',
    settlement: 'Default', onBehalfOf: '', tradeSource: 'Bloomberg', execution: '',
    scanAmount: '0.00', dailyInterest: '0.00', interest: '0.00', endAmount: '0.00', comment: '',
  }), []) // eslint-disable-line react-hooks/exhaustive-deps

  const {
    register, handleSubmit, watch, setValue,
    formState: { errors, isValid, touchedFields },
  } = useForm<FormValues>({ resolver: zodResolver(tradeSchema), defaultValues, mode: 'onBlur' })

  const securityCode = watch('securityCode')
  const notionalVal  = watch('notional')
  const rateVal      = watch('rate')
  const fbDateVal    = watch('fbDate')
  const matDateVal   = watch('maturityDate')

  useEffect(() => {
    setValue('instrument', securityMaster[securityCode] ?? '')
  }, [securityCode, setValue])

  useEffect(() => {
    setCopyTradeCallback((rate, notional, repoType) => {
      setValue('rate', rate)
      setValue('notional', notional)
      setValue('repoType', repoType)
    })
    return () => setCopyTradeCallback(null)
  }, [setCopyTradeCallback, setValue])

  // Days between FB Date and Maturity Date — drives Interest and End Amount
  const maturityDays = useMemo(() => {
    if (!fbDateVal || !matDateVal) return 1
    const diff = Math.round(
      (new Date(matDateVal).getTime() - new Date(fbDateVal).getTime()) / 86_400_000
    )
    return Math.max(diff, 1)
  }, [fbDateVal, matDateVal])

  const dailyInterest = useMemo(() => {
    const n = parseFloat((notionalVal ?? '').replace(/,/g, ''))
    const r = parseFloat(rateVal ?? '')
    if (!n || !r || isNaN(n) || isNaN(r)) return '0.00'
    return ((n * r) / 360 / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }, [notionalVal, rateVal])

  // Total interest over the full term (daily × days)
  const totalInterest = useMemo(() => {
    const daily = parseFloat(dailyInterest.replace(/,/g, ''))
    if (!daily || isNaN(daily)) return '0.00'
    return (daily * maturityDays).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }, [dailyInterest, maturityDays])

  // End Amount = Notional + total interest (what you receive back at maturity)
  const endAmountComputed = useMemo(() => {
    const n = parseFloat((notionalVal ?? '').replace(/,/g, ''))
    const interest = parseFloat(totalInterest.replace(/,/g, ''))
    if (!n || isNaN(n)) return '0.00'
    return (n + (isNaN(interest) ? 0 : interest)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }, [notionalVal, totalInterest])

  const rateWarning = useMemo(() => {
    const r = parseFloat(rateVal ?? '')
    if (!r || isNaN(r)) return null
    const diff = Math.abs(r - liveRate)
    return diff > 0.5 ? `${diff.toFixed(2)}% from SOFR ref` : null
  }, [rateVal, liveRate])

  // handleSubmit fires the confirm dialog first — actual submission happens in confirmTrade
  const [pendingFormData, setPendingFormData] = useState<FormValues | null>(null)

  const onSubmit = useCallback((data: FormValues) => {
    setPendingFormData(data)
    setConfirmOpen(true)
  }, [])

  const confirmTrade = useCallback(async () => {
    if (!pendingFormData) return
    setConfirmOpen(false)
    setSubmitState('submitting')
    await new Promise(r => setTimeout(r, 700))
    const newId = `T${String(Date.now()).slice(-6)}`
    addTradeToBlotter({ ...(pendingFormData as TradeFormData), dailyInterest, id: newId, status: 'NEW', submittedAt: new Date().toISOString() })
    setPendingFormData(null)
    setSubmitState('success')
    onSubmitSuccess(newId)
    setTimeout(() => setSubmitState('idle'), 3000)
  }, [pendingFormData, dailyInterest, addTradeToBlotter, onSubmitSuccess])

  const confirmData = pendingFormData ? {
    portfolio:     pendingFormData.portfolio,
    security:      pendingFormData.securityCode,
    instrument:    pendingFormData.instrument,
    repoType:      pendingFormData.repoType,
    repoPAT:       pendingFormData.repoPAT,
    rate:          pendingFormData.rate,
    notional:      pendingFormData.notional,
    dailyInterest,
    settledDate:   pendingFormData.settledDate,
    execution:     pendingFormData.execution,
    onBehalfOf:    pendingFormData.onBehalfOf,
  } : null

  return (
    <>
    <ConfirmDialog
      open={confirmOpen}
      data={confirmData}
      onConfirm={confirmTrade}
      onCancel={() => { setConfirmOpen(false); setPendingFormData(null) }}
    />
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex-1 overflow-y-auto overflow-x-hidden"
      style={{ backgroundColor: '#03080F' }}
    >
      {/* 4-column grid system — every field snaps to the same columns across all sections.
          This is what makes a form feel "designed" vs "assembled". */}
      <div style={{ padding: '20px 24px 28px', width: '100%' }}>

        {/* ─── SECTION 1: TRADE ─────────────────────────────── */}
        <Section title="Trade" subtitle="Portfolio & Security" accent="#C8973F"
          hasError={!!(errors.securityCode || errors.portfolio || errors.entry || errors.ccy || errors.execution)}>
          {/* Row 1: Security (1 col, max 300px) | Instrument (3 cols) */}
          <Grid4>
            <div style={{ gridColumn: 'span 1' }}>
              <Field label="Security Code" required error={errors.securityCode?.message} touched={!!touchedFields.securityCode}>
                <SecuritySearch
                  value={watch('securityCode')}
                  onChange={code => setValue('securityCode', code, { shouldValidate: true })}
                  hasError={!!errors.securityCode && !!touchedFields.securityCode}
                />
              </Field>
            </div>
            <div style={{ gridColumn: 'span 3' }}>
              <Field label="Instrument" readOnly>
                <ReadOnly value={watch('instrument') || '—'} gold />
              </Field>
            </div>
          </Grid4>

          {/* Row 2: Portfolio | Entry | Currency | Execution — all 4 align perfectly */}
          <Grid4 mt={24}>
            <Field label="Portfolio" required error={errors.portfolio?.message} touched={!!touchedFields.portfolio}>
              <Sel register={register('portfolio')} err={!!errors.portfolio}>
                <option value="">Select...</option>
                {['PRIME INFO','MACRO-US','MACRO-EMEA','TREASURY'].map(p => <option key={p}>{p}</option>)}
              </Sel>
            </Field>
            <Field label="Entry" required error={errors.entry?.message} touched={!!touchedFields.entry}>
              <Inp register={register('entry')} err={!!errors.entry} placeholder="SGXGMNN1" mono />
            </Field>
            <Field label="Currency" required error={errors.ccy?.message} touched={!!touchedFields.ccy}>
              <Sel register={register('ccy')} err={!!errors.ccy}>
                {['USD','EUR','GBP','JPY','CHF'].map(c => <option key={c}>{c}</option>)}
              </Sel>
            </Field>
            <Field label="Execution" required error={errors.execution?.message} touched={!!touchedFields.execution}>
              <Sel register={register('execution')} err={!!errors.execution}>
                <option value="">Select counterparty...</option>
                {executionOptions.map(o => <option key={o} value={o}>{o}</option>)}
              </Sel>
            </Field>
          </Grid4>
        </Section>

        {/* ─── SECTION 2: ECONOMICS ─────────────────────────── */}
        <Section title="Economics" subtitle="Rate, Type & Notional" accent="#3B82F6"
          hasError={!!(errors.repoType || errors.repoPAT || errors.rate || errors.notional)}>
          {/* Row 1: Repo Type | Repo/PAT | Rate | Notional — all same column width */}
          <Grid4>
            <Field label="Repo Type" required error={errors.repoType?.message} touched={!!touchedFields.repoType}>
              <Sel register={register('repoType')} err={!!errors.repoType}>
                {['Overnight','Open','Term','Flex'].map(t => <option key={t}>{t}</option>)}
              </Sel>
            </Field>
            <Field label="Repo / PAT" required error={errors.repoPAT?.message} touched={!!touchedFields.repoPAT}
              tooltip="Repo = sell collateral & buy back. Reverse Repo = buy collateral & sell back.">
              <Sel register={register('repoPAT')} err={!!errors.repoPAT}>
                {['Repo','Reverse Repo','Buy-Sell Back','Sell-Buy Back'].map(t => <option key={t}>{t}</option>)}
              </Sel>
            </Field>
            <Field label="Rate %" required error={errors.rate?.message} touched={!!touchedFields.rate}
              hint={rateWarning ? `⚠ ${rateWarning}` : undefined} hintColor="#F59E0B"
              tooltip={`Annualised repo rate. Live SOFR ref: ${liveRate.toFixed(4)}%.`}>
              <div className="relative">
                <Inp register={register('rate')} err={!!errors.rate} placeholder={liveRate.toFixed(4)} mono right />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full animate-pulse bg-[#2DD4A0] pointer-events-none" />
              </div>
            </Field>
            {/* Notional is 1 column = same width as Rate, not stretched */}
            <Field label="Notional" required error={errors.notional?.message} touched={!!touchedFields.notional}>
              <Inp register={register('notional')} err={!!errors.notional} placeholder="0" mono right />
            </Field>
          </Grid4>

          {/* Row 2: all 4 numeric fields — editable on left, live-computed on right */}
          <Grid4 mt={24}>
            <Field label="Net">
              <Inp register={register('net')} err={false} placeholder="0.00" mono right />
            </Field>
            <Field label="Amount">
              <Inp register={register('amount')} err={false} placeholder="0.00" mono right />
            </Field>
            <Field label="Daily Interest" readOnly hint={maturityDays > 1 ? `${maturityDays}d term` : 'Overnight'} hintColor="#5A90B0">
              <ReadOnly value={dailyInterest} gold />
            </Field>
            <Field label="End Amount" readOnly hint="Principal + interest">
              <ReadOnly value={endAmountComputed} gold />
            </Field>
          </Grid4>

          {/* Row 3: Interest + Scan Amount in cols 3–4, aligned with computed column */}
          <Grid4 mt={24}>
            <div />
            <div />
            <Field label="Interest" readOnly hint={`${maturityDays}d accrual`} hintColor="#5A90B0">
              <ReadOnly value={totalInterest} gold />
            </Field>
            <Field label="Scan Amount" readOnly>
              <ReadOnly value="0.00" />
            </Field>
          </Grid4>
        </Section>

        {/* ─── SECTION 3: SETTLEMENT ────────────────────────── */}
        <Section title="Settlement" subtitle="Dates & Instructions" accent="#2DD4A0"
          hasError={!!(errors.fbDate || errors.maturityDate || errors.settledDate || errors.settlement || errors.onBehalfOf || errors.product || errors.tradeSource)}>
          {/* Row 1: FB Date | Maturity Date | Settled Date | Settlement */}
          <Grid4>
            <Field label="FB Date" required error={errors.fbDate?.message} touched={!!touchedFields.fbDate}>
              <Inp register={register('fbDate')} err={!!errors.fbDate} type="date" />
            </Field>
            <Field label="Maturity Date" required error={errors.maturityDate?.message} touched={!!touchedFields.maturityDate}>
              <Inp register={register('maturityDate')} err={!!errors.maturityDate} type="date" />
            </Field>
            <Field label="Settled Date" required error={errors.settledDate?.message} touched={!!touchedFields.settledDate}>
              <Inp register={register('settledDate')} err={!!errors.settledDate} type="date" />
            </Field>
            <Field label="Settlement" required error={errors.settlement?.message} touched={!!touchedFields.settlement}>
              <Sel register={register('settlement')} err={!!errors.settlement}>
                {['Default','DVP','FOP','Bilateral'].map(s => <option key={s}>{s}</option>)}
              </Sel>
            </Field>
          </Grid4>

          {/* Row 2: On Behalf Of | Product | Trade Source | (empty) */}
          <Grid4 mt={24}>
            <Field label="On Behalf Of" required error={errors.onBehalfOf?.message} touched={!!touchedFields.onBehalfOf}>
              <Inp register={register('onBehalfOf')} err={!!errors.onBehalfOf} placeholder="Trader ID" />
            </Field>
            <Field label="Product" required error={errors.product?.message} touched={!!touchedFields.product}>
              <Inp register={register('product')} err={!!errors.product} placeholder="1" mono />
            </Field>
            <Field label="Trade Source" required error={errors.tradeSource?.message} touched={!!touchedFields.tradeSource}>
              <Sel register={register('tradeSource')} err={!!errors.tradeSource}>
                {['Bloomberg','Voice','E-RFQ','edit1'].map(s => <option key={s}>{s}</option>)}
              </Sel>
            </Field>
            <div /> {/* intentional empty — keeps the grid honest */}
          </Grid4>
        </Section>

        {/* ─── ADVANCED SETTINGS (Progressive Disclosure) ─────────── */}
        <div className="mt-4">
          <button
            type="button"
            onClick={() => setShowAdvanced(v => !v)}
            className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest transition-colors duration-150"
            style={{ color: showAdvanced ? '#C8973F' : '#5A7898' }}
          >
            <span
              className="flex items-center justify-center w-3.5 h-3.5 rounded-[2px] transition-all duration-200"
              style={{
                border: `1px solid ${showAdvanced ? '#C8973F' : '#1A3456'}`,
                backgroundColor: showAdvanced ? 'rgba(200,151,63,0.12)' : 'transparent',
              }}
            >
              <svg width="7" height="7" viewBox="0 0 7 7" fill="none">
                {showAdvanced
                  ? <path d="M1 3.5h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  : <path d="M3.5 1v5M1 3.5h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                }
              </svg>
            </span>
            Advanced Settings
            {!showAdvanced && (
              <span className="text-[9px] normal-case tracking-normal font-normal" style={{ color: '#4A6070' }}>
                Off Date · Issue Par Factor · Comment
              </span>
            )}
          </button>

          <AnimatePresence initial={false}>
            {showAdvanced && (
              <motion.div
                key="adv"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.18, ease: 'easeInOut' }}
                style={{ overflow: 'hidden' }}
              >
                <div className="mt-3 rounded-[3px] px-4 pt-4 pb-4" style={{ backgroundColor: '#071629', border: '1px solid #0F2035' }}>
                  <Grid4>
                    <Field label="Off Date">
                      <Inp register={register('offDate')} err={false} type="date" />
                    </Field>
                    <Field label="Issue Par Factor">
                      <Inp register={register('issueParFactor')} err={false} placeholder="1" mono />
                    </Field>
                    <div style={{ gridColumn: 'span 2' }}>
                      <Field label="Comment">
                        <Inp register={register('comment')} err={false} placeholder="Optional trade notes..." />
                      </Field>
                    </div>
                  </Grid4>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── ACTIONS ──────────────────────────────────────────────── */}
        <div
          className="flex items-center justify-between mt-6 px-6 py-4 rounded-[4px]"
          style={{ backgroundColor: '#060D1C', border: '1px solid #122040' }}
        >
          {/* Left: validation state with coloured dot */}
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: isValid ? '#2DD4A0' : '#1E3E62', boxShadow: isValid ? '0 0 6px #2DD4A0' : 'none' }}
            />
            <span className="text-[11px]" style={{ color: isValid ? '#2DD4A0' : '#5A7898' }}>
              {isValid ? 'All required fields complete — ready to submit' : 'Fill required fields to submit'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              className="px-5 py-2 text-[11px] font-semibold rounded-[2px] transition-all duration-150"
              style={{ border: '1px solid #1E3456', color: '#5A7898', backgroundColor: 'transparent' }}
              onMouseOver={e => { e.currentTarget.style.color = '#8AAAC4'; e.currentTarget.style.borderColor = '#2E4A68' }}
              onMouseOut={e => { e.currentTarget.style.color = '#5A7898'; e.currentTarget.style.borderColor = '#1E3456' }}
            >
              CANCEL
            </button>
            <motion.button
              type="submit"
              disabled={submitState === 'submitting'}
              whileTap={{ scale: 0.97 }}
              className="px-10 py-2 text-[12px] font-black rounded-[2px] flex items-center justify-center gap-2 transition-all duration-200"
              style={{
                backgroundColor: submitState === 'success' ? '#2DD4A0' : submitState === 'submitting' ? '#7a5c24' : '#C8973F',
                color: '#071629',
                minWidth: 130,
                letterSpacing: '0.08em',
                cursor: submitState === 'submitting' ? 'not-allowed' : 'pointer',
                boxShadow: submitState === 'idle' ? '0 0 16px rgba(200,151,63,0.25)' : 'none',
              }}
            >
              {submitState === 'submitting'
                ? <><span className="w-3 h-3 rounded-full border-2 border-[#071629] border-t-transparent animate-spin" />SENDING</>
                : submitState === 'success' ? '✓ SUBMITTED' : 'SUBMIT TRADE'
              }
            </motion.button>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {submitState === 'success' && (
          <motion.div
            initial={{ opacity: 0, y: 16, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: 16, x: '-50%' }}
            className="fixed bottom-5 left-1/2 px-5 py-2.5 rounded-[3px] text-[12px] font-semibold flex items-center gap-2.5"
            style={{ backgroundColor: '#071F12', border: '1px solid #2DD4A0', color: '#2DD4A0', boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}
          >
            <span>✓</span> Trade submitted — added to blotter
          </motion.div>
        )}
      </AnimatePresence>
    </form>
    </>
  )
})
TradeEntryForm.displayName = 'TradeEntryForm'

// ─── LOCAL LAYOUT PRIMITIVES ─────────────────────────────────────────
// I pulled these out as tiny local components so the form JSX reads like
// a spec sheet, not a wall of className strings.

// All three sections use the same blue-navy family so inputs, labels, and text are
// always calibrated for one surface. Section identity comes from the left accent
// border + header badge colour, not a full background hue shift (which caused the
// warm amber vs blue-input clash).
const SECTION_PALETTE: Record<string, { body: string; header: string; border: string }> = {
  '#C8973F': { body: '#13110A', header: '#0C0A06', border: '#2A2010' }, // TRADE — dark amber-warm
  '#3B82F6': { body: '#080E22', header: '#050918', border: '#0E1C40' }, // ECONOMICS — deep pure blue
  '#2DD4A0': { body: '#071512', header: '#04100D', border: '#0C2822' }, // SETTLEMENT — deep teal-green
}

function Section({ title, subtitle, accent = '#C8973F', hasError = false, children }: {
  title: string; subtitle?: string; accent?: string; hasError?: boolean; children: React.ReactNode
}) {
  const [open, setOpen] = useState(true)
  const isOpen = open || hasError

  const palette = SECTION_PALETTE[accent] ?? { body: '#0D1F35', header: '#0A1828', border: '#1A3456' }
  const bodyBg   = hasError ? '#1A0808' : palette.body
  const headerBg = hasError ? '#130606' : palette.header
  const borderColor = hasError ? '#F0525240' : palette.border

  return (
    <div
      className="rounded-[4px] mb-10"
      style={{
        backgroundColor: bodyBg,
        border: `1px solid ${borderColor}`,
        borderLeft: `3px solid ${hasError ? '#F05252' : accent}`,
        overflow: 'hidden',
      }}
    >
      {/* Clickable header strip */}
      <button
        type="button"
        onClick={() => !hasError && setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-6 py-3.5 transition-colors duration-150"
        style={{
          backgroundColor: headerBg,
          borderBottom: isOpen ? `1px solid ${borderColor}` : 'none',
          cursor: hasError ? 'default' : 'pointer',
          userSelect: 'none',
        }}
        onMouseOver={e => { if (!hasError) (e.currentTarget as HTMLButtonElement).style.filter = 'brightness(1.15)' }}
        onMouseOut={e => { (e.currentTarget as HTMLButtonElement).style.filter = 'none' }}
      >
        <span
          className="text-[11px] font-black tracking-[0.14em] uppercase px-3 py-[4px] rounded-[2px]"
          style={{ backgroundColor: hasError ? '#F05252' : accent, color: '#071629' }}
        >
          {title}
        </span>
        {subtitle && !hasError && isOpen && (
          <span className="text-[12px]" style={{ color: '#8AB4CC' }}>{subtitle}</span>
        )}
        {hasError && (
          <span className="text-[11px]" style={{ color: '#F05252' }}>Fix errors to continue</span>
        )}

        <div className="ml-auto flex items-center gap-3">
          {!isOpen && (
            <span className="text-[10px] font-mono" style={{ color: '#4A6888' }}>
              {subtitle}
            </span>
          )}
          <svg
            width="10" height="6" viewBox="0 0 10 6" fill="none"
            style={{
              transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
              color: hasError ? '#F05252' : accent,
              opacity: 0.7,
            }}
          >
            <path d="M1 1l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
      </button>

      {/* Animated body */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            <div className="px-8 pt-6 pb-8">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Grid4 — consistent 4-col grid. 24px column gap, 0 row gap (rows are separate Grid4 instances
// spaced with mt). This keeps the rhythm predictable.
function Grid4({ children, mt = 0 }: { children: React.ReactNode; mt?: number }) {
  return (
    <div
      className="grid"
      style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', columnGap: 24, rowGap: 0, marginTop: mt }}
    >
      {children}
    </div>
  )
}

interface FieldProps {
  label: string
  required?: boolean
  readOnly?: boolean
  error?: string
  touched?: boolean
  hint?: string
  hintColor?: string
  tooltip?: string
  children: React.ReactNode
}
function Field({ label, required, readOnly, error, touched, hint, hintColor, tooltip, children }: FieldProps) {
  const showErr = error && touched
  return (
    <div className="flex flex-col gap-[9px]">
      <label
        className="text-[11px] font-semibold uppercase tracking-widest flex items-center"
        style={{ color: readOnly ? '#5A7A98' : '#A8C4DC' }}
      >
        {label}
        {required && <span className="ml-0.5" style={{ color: '#D4A84A' }}>*</span>}
        {tooltip && <Tooltip text={tooltip} />}
      </label>
      {children}
      {showErr && <span className="text-[11px]" style={{ color: '#F47070' }}>✕ {error}</span>}
      {hint && !showErr && <span className="text-[11px]" style={{ color: hintColor ?? '#88AABF' }}>{hint}</span>}
    </div>
  )
}

// H = 36px — enough height that inputs feel comfortable, not cramped
const H = 36

function Inp({ register, err, placeholder, mono, right, type }: {
  register: object; err: boolean; placeholder?: string; mono?: boolean; right?: boolean; type?: string
}) {
  return (
    <input
      type={type ?? 'text'}
      {...register}
      placeholder={placeholder}
      autoComplete="off"
      spellCheck={false}
      className="w-full outline-none transition-all duration-150 rounded-[2px]"
      style={{
        height: H,
        padding: '0 11px',
        fontSize: 13,
        fontFamily: mono ? 'monospace' : 'inherit',
        textAlign: right ? 'right' : 'left',
        backgroundColor: err ? '#1C0A0A' : '#050C1E',
        border: `1px solid ${err ? '#F47070' : '#1E3E62'}`,
        color: err ? '#F47070' : '#D8EAF8',
      }}
      onFocus={e => { if (!err) { e.currentTarget.style.borderColor = '#D4A84A'; e.currentTarget.style.boxShadow = '0 0 0 2px rgba(212,168,74,0.14)' } }}
      onBlur={e => { e.currentTarget.style.borderColor = err ? '#F47070' : '#1E3E62'; e.currentTarget.style.boxShadow = 'none' }}
    />
  )
}

function Sel({ register, err, children }: { register: object; err: boolean; children: React.ReactNode }) {
  return (
    <select
      {...register}
      className="w-full outline-none rounded-[2px] appearance-none cursor-pointer transition-all duration-150"
      style={{
        height: H,
        padding: '0 28px 0 11px',
        fontSize: 13,
        backgroundColor: err ? '#1C0A0A' : '#050C1E',
        border: `1px solid ${err ? '#F47070' : '#1E3E62'}`,
        color: err ? '#F47070' : '#D8EAF8',
        backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%23607898' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 9px center',
      }}
      onFocus={e => { if (!err) { e.currentTarget.style.borderColor = '#D4A84A'; e.currentTarget.style.boxShadow = '0 0 0 2px rgba(212,168,74,0.14)' } }}
      onBlur={e => { e.currentTarget.style.borderColor = err ? '#F47070' : '#1E3E62'; e.currentTarget.style.boxShadow = 'none' }}
    >
      {children}
    </select>
  )
}

function ReadOnly({ value, gold }: { value: string; gold?: boolean }) {
  return (
    <div
      className="flex items-center rounded-[2px] font-mono"
      style={{
        height: H,
        padding: '0 11px',
        fontSize: 13,
        backgroundColor: '#03091A',
        border: '1px solid #122040',
        color: gold ? '#D4A84A' : '#6A90B0',
      }}
    >
      {value}
    </div>
  )
}
