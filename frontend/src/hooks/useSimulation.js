import { useCallback, useEffect, useState } from 'react'
import { listSimulations, runSimulation } from '@/api/simulations'

// Historial de simulaciones de una parcela y simulación seleccionada
export default function useSimulation(parcelId) {
  const [simulations, setSimulations] = useState([])
  const [selectedId, setSelectedId] = useState(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    listSimulations(parcelId).then((list) => {
      setSimulations(list)
      setSelectedId(list[0]?.id ?? null)
    })
  }, [parcelId])

  const run = useCallback(
    async (params) => {
      setRunning(true)
      setError('')
      try {
        const sim = await runSimulation(parcelId, params)
        setSimulations((prev) => [sim, ...prev])
        setSelectedId(sim.id)
      } catch {
        setError('No se pudo ejecutar la simulación.')
      } finally {
        setRunning(false)
      }
    },
    [parcelId]
  )

  const selected = simulations.find((s) => s.id === selectedId) ?? null
  return { simulations, selected, setSelectedId, run, running, error }
}
