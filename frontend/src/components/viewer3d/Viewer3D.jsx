import { Suspense, useMemo } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import TerrainMesh from './TerrainMesh'
import FlowPaths3D from './FlowPaths3D'
import { getSceneDims } from '@/utils/meshGeometry'

// Visor 3D: rotación, zoom e inclinación con el mouse (OrbitControls)
export default function Viewer3D({ mesh, textureUrl, flowPaths, exaggeration = 2 }) {
  const dims = useMemo(() => getSceneDims(mesh), [mesh])

  return (
    <div className="viewer3d">
      <Canvas camera={{ position: [0, 70, 110], fov: 45 }} gl={{ preserveDrawingBuffer: true }}>
        <color attach="background" args={['#e5edf5']} />
        <ambientLight intensity={1.1} />
        <directionalLight position={[60, 100, 40]} intensity={1.4} />
        <Suspense fallback={null}>
          <TerrainMesh mesh={mesh} dims={dims} exaggeration={exaggeration} textureUrl={textureUrl} />
        </Suspense>
        {flowPaths && <FlowPaths3D mesh={mesh} dims={dims} exaggeration={exaggeration} flowPaths={flowPaths} />}
        <OrbitControls makeDefault maxPolarAngle={Math.PI / 2.05} />
      </Canvas>
    </div>
  )
}
