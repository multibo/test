/** A labelled input row inside a `.list`, matching the pOS form style. */
export function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  placeholder,
  inputMode,
  suffix,
  required,
  autoComplete,
  maxLength,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  placeholder?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  suffix?: string
  required?: boolean
  autoComplete?: string
  maxLength?: number
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        inputMode={inputMode}
        required={required}
        autoComplete={autoComplete}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
      {suffix && <span className="c2 field-suffix">{suffix}</span>}
    </div>
  )
}

/** Whole rupees / counts from a text field ("28,000" → 28000). Empty → fallback. */
export function toInt(v: string, fallback = 0) {
  const n = Number(v.replace(/[,\s₹]/g, ''))
  return Number.isFinite(n) && v.trim() !== '' ? Math.round(n) : fallback
}
