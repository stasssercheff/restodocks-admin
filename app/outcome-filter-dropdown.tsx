'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { VISIT_OUTCOMES, type VisitOutcome } from '@/lib/visit-outcome'

type Labels = Record<VisitOutcome, string>

type Props = {
  label: string
  title?: string
  allLabel?: string
  selected: Set<VisitOutcome>
  onChange: (next: Set<VisitOutcome>) => void
  labels: Labels
}

export default function OutcomeFilterDropdown({
  label,
  title,
  allLabel = 'все',
  selected,
  onChange,
  labels,
}: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const summary =
    selected.size === 0 || selected.size >= VISIT_OUTCOMES.length
      ? allLabel
      : VISIT_OUTCOMES.filter(o => selected.has(o))
          .map(o => labels[o])
          .join(', ')

  const toggle = (outcome: VisitOutcome) => {
    const next = new Set(selected)
    if (next.has(outcome)) next.delete(outcome)
    else next.add(outcome)
    onChange(next)
  }

  return (
    <div className="flex flex-col gap-1 relative" ref={rootRef}>
      <label className="text-xs text-gray-500">{label}</label>
      <button
        type="button"
        title={title}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen(v => !v)}
        className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm min-w-[12rem] text-left truncate"
      >
        {summary}
      </button>
      {open ? (
        <div
          id={listId}
          className="absolute left-0 top-full z-20 mt-1 w-full min-w-[14rem] rounded-lg border border-gray-700 bg-gray-900 p-2 shadow-lg space-y-1"
        >
          {VISIT_OUTCOMES.map(outcome => (
            <label
              key={outcome}
              className="flex items-center gap-2 px-2 py-1.5 rounded text-sm text-gray-200 hover:bg-gray-800 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={selected.has(outcome)}
                onChange={() => toggle(outcome)}
                className="rounded border-gray-600 h-4 w-4"
              />
              {labels[outcome]}
            </label>
          ))}
        </div>
      ) : null}
    </div>
  )
}
