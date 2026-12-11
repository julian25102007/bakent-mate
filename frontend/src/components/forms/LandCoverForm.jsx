import { useState } from 'react'
import FormCard, { Field, SourceSelect } from '@/components/ui/FormCard'
import { COVER_TYPES, suggestCN } from '@/utils/hydrology'

export default function LandCoverForm({ value, soilGroup, onSave, disabled }) {
  const [form, setForm] = useState(value)

  const changeType = (type) => setForm({ ...form, type, cn: suggestCN(type, soilGroup) })

  return (
    <FormCard title="Cobertura" disabled={disabled} onSubmit={() => onSave({ ...form, cn: Number(form.cn) })}>
      <Field label="Tipo de cobertura">
        <select value={form.type} onChange={(e) => changeType(e.target.value)}>
          {COVER_TYPES.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </Field>
      <Field label="Número de curva (CN)">
        <input type="number" min="30" max="100" step="1" required value={form.cn} onChange={(e) => setForm({ ...form, cn: e.target.value })} />
      </Field>
      <small className="muted">Al cambiar el tipo se sugiere el CN según el grupo hidrológico {soilGroup}; puedes ajustarlo.</small>
      <SourceSelect value={form.source} onChange={(source) => setForm({ ...form, source })} />
    </FormCard>
  )
}
