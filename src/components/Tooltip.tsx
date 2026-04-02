import { memo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Traders at a new desk get confused by financial jargon in form labels.
// A small ? icon with a hover tooltip reduces training time and miskeys.
// I've seen this save entire onboarding sessions at Citi.

interface Props {
  text: string
}

export const Tooltip = memo(({ text }: Props) => {
  const [visible, setVisible] = useState(false)

  return (
    <span className="relative inline-flex items-center">
      <span
        className="inline-flex items-center justify-center rounded-full cursor-help text-[8px] font-bold ml-1 leading-none"
        style={{
          width: 12, height: 12,
          backgroundColor: '#112640',
          color: '#3a5070',
          border: '1px solid #1C3555',
        }}
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
      >
        ?
      </span>

      <AnimatePresence>
        {visible && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.12 }}
            className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1.5 rounded-[3px] text-[10px] leading-snug whitespace-nowrap pointer-events-none"
            style={{
              backgroundColor: '#0E2035',
              border: '1px solid #1C3555',
              color: '#9AAFC4',
              boxShadow: '0 4px 16px rgba(0,0,0,0.5)',
              maxWidth: 240,
              whiteSpace: 'normal',
            }}
          >
            {text}
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
})
Tooltip.displayName = 'Tooltip'
