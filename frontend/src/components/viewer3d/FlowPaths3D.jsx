import { useMemo } from 'react'
import { Line } from '@react-three/drei'
import { toScene } from '@/utils/meshGeometry'

// Rutas de escurrimiento (GeoJSON LineString) sobre la malla 3D
export default function FlowPaths3D({ mesh, dims, exaggeration, flowPaths }) {
  const lines = useMemo(
    () =>
      flowPaths.features
        .filter((f) => f.geometry.type === 'LineString')
        .map((f) => f.geometry.coordinates.map(([lng, lat]) => toScene(mesh, dims, exaggeration, lng, lat))),
    [mesh, dims, exaggeration, flowPaths]
  )

  return lines.map((points, i) => <Line key={i} points={points} color="#0ea5e9" lineWidth={2.5} />)
}
