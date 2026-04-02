import { memo } from 'react'
import type { ReactNode } from 'react'

// I pulled this into its own component so label spacing is pixel-perfect
// across every field in all three sections — the original form had
// inconsistent label heights that made the grid feel messy.

interface FormFieldProps {
  label: string
  required?: boolean
  readOnly?: boolean
  error?: string
  touched?: boolean
  hint?: string
  hintColor?: string
  children: ReactNode
}

export const FormField = memo(({
  label, required, readOnly, error, touched, hint, hintColor, children
}: FormFieldProps) => {
  const showError = error && touched

  return (
    <div className="flex flex-col gap-[3px]">
      <label className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide leading-none"
        style={{ color: readOnly ? '#3a5070' : '#6B8BAA' }}
      >
        {label}
        {required && <span style={{ color: '#C8973F' }}>*</span>}
        {readOnly && (
          <span
            className="ml-1 text-[8px] normal-case tracking-normal font-normal px-1 rounded"
            style={{ backgroundColor: '#0B1F3A', color: '#3a5070', border: '1px solid #112240' }}
          >
            calc
          </span>
        )}
      </label>

      {children}

      {/* Error sits below, only shows after blur */}
      {showError && (
        <span className="text-[10px] flex items-center gap-1" style={{ color: '#F05252' }}>
          <span>✕</span> {error}
        </span>
      )}

      {/* Rate warning or other hints */}
      {hint && !showError && (
        <span className="text-[10px]" style={{ color: hintColor ?? '#7A8FA8' }}>
          {hint}
        </span>
      )}
    </div>
  )
})
FormField.displayName = 'FormField'


// Gold-labeled section divider — used between Trade / Economics / Settlement
export const SectionHeader = memo(({ title, subtitle }: { title: string; subtitle?: string }) => {
  return (
    <div
      className="flex items-center gap-3 mt-4 mb-0 pb-1.5"
      style={{ borderBottom: '1px solid #112240' }}
    >
      <span
        className="text-[9px] font-black tracking-[0.15em] uppercase px-2 py-[3px] rounded-sm"
        style={{ backgroundColor: '#C8973F', color: '#071629' }}
      >
        {title}
      </span>
      {subtitle && (
        <span className="text-[10px]" style={{ color: '#3a5070' }}>
          {subtitle}
        </span>
      )}
    </div>
  )
})
SectionHeader.displayName = 'SectionHeader'
