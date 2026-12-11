import { useState } from 'react'
import FormCard, { Field, SourceSelect } from '@/components/ui/FormCard'
import { SOIL_TEXTURES, HYDRO_GROUPS } from '@/utils/hydrology'

export default function SoilForm({ value, onSave, disabled }) {
  const [form, setForm] = useState(value)
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  return (
    <FormCard
      title="Suelo"
      disabled={disabled}
      onSubmit={() => onSave({ ...form, infiltrationMmH: Number(form.infiltrationMmH) })}
    >
      <Field label="Textura">
        <select value={form.texture} onChange={set('texture')}>
          {SOIL_TEXTURES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Grupo hidrológico">
        <select value={form.hydroGroup} onChange={set('hydroGroup')}>
          {HYDRO_GROUPS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
      </Field>
      <Field label="Infiltración (mm/h)">
        <input type="number" min="0.1" max="200" step="0.1" required value={form.infiltrationMmH} onChange={set('infiltrationMmH')} />
      </Field>
      <SourceSelect value={form.source} onChange={(source) => setForm({ ...form, source })} />
    </FormCard>
  )
}
