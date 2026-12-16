import { Minus, Plus } from 'lucide-react'

/** A number with − and + buttons (parent settings). */
export function Stepper({ label, value, min, max, step = 1, unit, onChange }: { label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (n: number) => void }) {
  return (
    <div className="stepper-row">
      <span>{label}</span>
      <div className="stepper">
        <button className="secondary" onClick={() => onChange(Math.max(min, value - step))} disabled={value <= min} aria-label={`${label} −`}>
          <Minus />
        </button>
        <strong>
          {value}
          {unit && <small> {unit}</small>}
        </strong>
        <button className="secondary" onClick={() => onChange(Math.min(max, value + step))} disabled={value >= max} aria-label={`${label} +`}>
          <Plus />
        </button>
      </div>
    </div>
  )
}
