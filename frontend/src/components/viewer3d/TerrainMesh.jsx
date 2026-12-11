import { useMemo } from 'react'
import * as THREE from 'three'
import { useTexture } from '@react-three/drei'
import { colorAt } from '@/utils/colorScales'

function TexturedMaterial({ url }) {
  const map = useTexture(url)
  map.colorSpace = THREE.SRGBColorSpace
  return <meshStandardMaterial map={map} roughness={0.9} side={THREE.DoubleSide} />
}

// Superficie del terreno a partir de la malla de elevación
export default function TerrainMesh({ mesh, dims, exaggeration, textureUrl }) {
  const geometry = useMemo(() => {
    const { width: w, height: h, values, min, max } = mesh
    const range = max - min || 1
    const positions = new Float32Array(w * h * 3)
    const uvs = new Float32Array(w * h * 2)
    const colors = new Float32Array(w * h * 3)
    for (let r = 0; r < h; r++) {
      for (let c = 0; c < w; c++) {
        const i = r * w + c
        positions.set([(c / (w - 1) - 0.5) * dims.sizeX, (values[i] - min) * dims.scale * exaggeration, (r / (h - 1) - 0.5) * dims.sizeZ], i * 3)
        uvs.set([c / (w - 1), 1 - r / (h - 1)], i * 2)
        const [cr, cg, cb] = colorAt('elevation', (values[i] - min) / range)
        colors.set([cr / 255, cg / 255, cb / 255], i * 3)
      }
    }
    const indices = []
    for (let r = 0; r < h - 1; r++) {
      for (let c = 0; c < w - 1; c++) {
        const a = r * w + c
        const b = a + 1
        const d = a + w
        const e = d + 1
        indices.push(a, d, b, b, d, e)
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    g.setIndex(indices)
    g.computeVertexNormals()
    return g
  }, [mesh, dims, exaggeration])

  return (
    <mesh geometry={geometry}>
      {textureUrl ? <TexturedMaterial url={textureUrl} /> : <meshStandardMaterial vertexColors roughness={0.9} side={THREE.DoubleSide} />}
    </mesh>
  )
}
