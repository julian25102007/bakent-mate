import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { createReport, getReport, downloadReport } from '@/api/reports'
import { getJob } from '@/api/jobs'
import { errorMessage } from '@/utils/errors'
import ParcelShell from '@/components/ui/ParcelShell'
import ReportPreview from '@/components/reports/ReportPreview'
import useAsync from '@/hooks/useAsync'
import useParcel from '@/hooks/useParcel'
import { listSimulations, compareScenarios } from '@/api/simulations'

const SCENARIOS = [
  { label: 'Baja', intensityMmH: 20 },
  { label: 'Media', intensityMmH: 50 },
  { label: 'Alta', intensityMmH: 90 },
]

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

export default function Reports() {
  const { id } = useParams()
  const [busy, setBusy] = useState(null)
  const [reportError, setReportError] = useState(null)
  const [status, setStatus] = useState(null)
  const { data, loading, error } = useParcel(id)
  const sims = useAsync(() => listSimulations(id), [id])
  const scenarios = useAsync(
    () => (data ? compareScenarios(id, SCENARIOS.map((s) => ({ ...s, durationMin: data.inputs.rainfall.durationMin }))) : null),
    [id, data]
  )

  // Genera el reporte en el servidor, espera a que termine y lo descarga.
  const handleServerReport = async (format) => {
    setBusy(format)
    setReportError(null)
    setStatus('Generando reporte en el servidor…')
    try {
      const created = await createReport({ parcelId: id, simulationId: sims.data?.[0]?.id, format })
      let report = created
      const jobId = created.job?.id
      for (let i = 0; i < 60 && jobId; i++) {
        const job = await getJob(jobId)
        if (job.status === 'succeeded' || job.status === 'failed') break
        await wait(2000)
      }
      report = await getReport(created.id)
      if (report.status === 'failed') throw new Error('El servidor no pudo generar el reporte.')
      await downloadReport(created.id, `reporte-${id}.${format}`)
      setStatus('Reporte descargado.')
    } catch (err) {
      setReportError(err.message && !err.response ? err.message : errorMessage(err))
      setStatus(null)
    } finally {
      setBusy(null)
    }
  }

  return (
    <ParcelShell
      parcelId={id}
      loading={loading}
      error={error}
      title="Reporte"
      subtitle={data?.parcel.name}
      panel={
        <>
          <button type="button" className="primary" disabled={!!busy} onClick={() => handleServerReport('pdf')}>
            {busy === 'pdf' ? 'Generando PDF…' : 'Descargar PDF oficial'}
          </button>
          <button type="button" className="outline" disabled={!!busy} onClick={() => handleServerReport('xlsx')}>
            {busy === 'xlsx' ? 'Generando Excel…' : 'Descargar Excel'}
          </button>
          <button type="button" className="outline" onClick={() => window.print()}>
            Imprimir vista previa
          </button>
          {status && <small className="muted">{status}</small>}
          {reportError && <p className="error">{reportError}</p>}
        </>
      }
    >
      <div className="page">
        {data && <ReportPreview parcel={data.parcel} inputs={data.inputs} simulation={sims.data?.[0] ?? null} scenarios={scenarios.data} />}
      </div>
    </ParcelShell>
  )
}
