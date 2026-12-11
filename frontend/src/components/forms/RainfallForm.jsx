import { useState } from 'react'
import FormCard, { Field, SourceSelect } from '@/components/ui/FormCard'

export default function RainfallForm({ value, onSave, disabled }) {
  const [form, setForm] = useState(value)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <FormCard
      title="Precipitación"
      disabled={disabled}
      onSubmit={() =>
        onSave({
          ...form,
          totalMm: Number(form.totalMm),
          durationMin: Number(form.durationMin),
          returnPeriodYears: Number(form.returnPeriodYears),
        })
      }
    >
      <Field label="Lámina total (mm)">
        <input type="number" min="1" max="500" step="0.1" required value={form.totalMm} onChange={set('totalMm')} />
      </Field>
      <Field label="Duración (min)">
        <input type="number" min="5" max="1440" step="1" required value={form.durationMin} onChange={set('durationMin')} />
      </Field>
      <Field label="Periodo de retorno (años)">
        <input type="number" min="1" max="500" step="1" required value={form.returnPeriodYears} onChange={set('returnPeriodYears')} />
      </Field>
      <SourceSelect value={form.source} onChange={(source) => setForm({ ...form, source })} />
    </FormCard>
  )
}
